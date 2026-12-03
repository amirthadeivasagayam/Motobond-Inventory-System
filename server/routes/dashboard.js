/**
 * routes/dashboard.js
 *   GET /api/dashboard
 *     – totalProducts (active)
 *     – totalAvailableRolls
 *     – totalMetres (available rolls only)
 *     – totalInventoryValue (remainingLength * (roll.unitCost ?? product.purchasePrice))
 *     – lowStockProducts (totalRemainingMetres < product.minStock)
 *     – recentMovements (10 newest transactions)
 *   GET /api/dashboard/trends
 *     – last 30 days of cut and receipt metres per day
 */
import { Router } from 'express';
import Product from '../models/Product.js';
import Roll from '../models/Roll.js';
import Transaction from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [totalProducts, totalAvailableRolls] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Roll.countDocuments({ status: 'available' }),
    ]);

    const rollAgg = await Roll.aggregate([
      { $match: { status: 'available' } },
      {
        $lookup: {
          from: 'products',
          localField: 'product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: '$productDoc' },
      {
        $group: {
          _id: null,
          totalMetres: { $sum: '$remainingLength' },
          totalValue: {
            $sum: {
              $multiply: [
                '$remainingLength',
                { $ifNull: ['$unitCost', '$productDoc.purchasePrice'] },
              ],
            },
          },
        },
      },
    ]);

    const totalMetres = rollAgg[0]?.totalMetres ?? 0;
    const totalInventoryValue = rollAgg[0]?.totalValue ?? 0;

    const perProductAgg = await Roll.aggregate([
      { $match: { status: 'available' } },
      {
        $group: {
          _id: '$product',
          totalRemainingMetres: { $sum: '$remainingLength' },
          availableRollCount: { $sum: 1 },
        },
      },
    ]);

    const perProductMap = {};
    for (const row of perProductAgg) {
      perProductMap[row._id.toString()] = {
        totalRemainingMetres: row.totalRemainingMetres,
        availableRollCount: row.availableRollCount,
      };
    }

    const activeProducts = await Product.find(
      { isActive: true },
      'name sku category minStock standardRollLength purchasePrice'
    );
    const lowStockProducts = activeProducts
      .filter((p) => {
        const metres = perProductMap[p._id.toString()]?.totalRemainingMetres ?? 0;
        return metres < p.minStock;
      })
      .map((p) => {
        const metres = Math.round((perProductMap[p._id.toString()]?.totalRemainingMetres ?? 0) * 100) / 100;
        const rolls = perProductMap[p._id.toString()]?.availableRollCount ?? 0;
        const severity =
          metres <= 0 ? 'out' : metres < p.minStock * 0.5 ? 'critical' : 'low';
        return {
          _id: p._id,
          name: p.name,
          sku: p.sku,
          category: p.category,
          minStock: p.minStock,
          standardRollLength: p.standardRollLength,
          availableRollCount: rolls,
          totalRemainingMetres: metres,
          severity,
        };
      });

    const recentMovements = await Transaction.find()
      .populate('product', 'name sku')
      .populate('roll', 'rollId')
      .populate('vendor', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    return res.json({
      totalProducts,
      totalAvailableRolls,
      totalMetres: Math.round(totalMetres * 100) / 100,
      totalInventoryValue: Math.round(totalInventoryValue * 100) / 100,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      recentMovements,
    });
  })
);

/* ── GET /api/dashboard/trends ───────────────────────────────────── */
router.get(
  '/trends',
  asyncHandler(async (req, res) => {
    const days = 30;
    const today = new Date();
    const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 23, 59, 59, 999));
    const startDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (days - 1), 0, 0, 0, 0));

    const agg = await Transaction.aggregate([
      {
        $match: {
          type: { $in: ['receipt', 'cut'] },
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            type: '$type',
          },
          totalMetres: { $sum: '$length' },
        },
      },
    ]);

    const byDate = {};
    for (const row of agg) {
      const { date, type } = row._id;
      if (!byDate[date]) byDate[date] = { receiptMetres: 0, cutMetres: 0 };
      if (type === 'receipt') byDate[date].receiptMetres = Math.round(row.totalMetres * 100) / 100;
      if (type === 'cut') byDate[date].cutMetres = Math.round(row.totalMetres * 100) / 100;
    }

    const trends = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate.getTime() + i * 86400000);
      const key = d.toISOString().slice(0, 10);
      trends.push({
        date: key,
        receiptMetres: byDate[key]?.receiptMetres ?? 0,
        cutMetres: byDate[key]?.cutMetres ?? 0,
      });
    }

    return res.json({ days, trends });
  })
);

export default router;
