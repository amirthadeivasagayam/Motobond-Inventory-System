/**
 * routes/inventory.js
 *   GET /api/inventory
 *     – per active product: availableRollCount + totalRemainingMetres
 *     – excludes damaged/empty rolls
 *     – supports ?search= ?category= ?stockStatus=out|low|ok ?sortBy= ?sortOrder= ?page= ?limit=
 */
import { Router } from 'express';
import Product from '../models/Product.js';
import Roll from '../models/Roll.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      search,
      category,
      stockStatus,
      sortBy = 'name',
      sortOrder = 'asc',
      page,
      limit,
    } = req.query;

    const productFilter = { isActive: true };
    if (search && String(search).trim()) {
      const re = new RegExp(escapeRegex(String(search).trim()), 'i');
      productFilter.$or = [{ name: re }, { sku: re }];
    }
    if (category && String(category).trim()) {
      productFilter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
    }

    const [rollAgg, products] = await Promise.all([
      Roll.aggregate([
        { $match: { status: 'available' } },
        {
          $group: {
            _id: '$product',
            availableRollCount: { $sum: 1 },
            totalRemainingMetres: { $sum: '$remainingLength' },
          },
        },
      ]),
      Product.find(productFilter),
    ]);

    const rollMap = {};
    for (const row of rollAgg) {
      rollMap[row._id.toString()] = {
        availableRollCount: row.availableRollCount,
        totalRemainingMetres: row.totalRemainingMetres,
      };
    }

    let items = products.map((p) => {
      const stats = rollMap[p._id.toString()] ?? { availableRollCount: 0, totalRemainingMetres: 0 };
      const totalMetres = Math.round(stats.totalRemainingMetres * 100) / 100;
      const status =
        totalMetres <= 0 ? 'out' : totalMetres < p.minStock ? 'low' : 'ok';

      return {
        _id: p._id,
        name: p.name,
        sku: p.sku,
        category: p.category,
        width: p.width,
        thickness: p.thickness,
        brand: p.brand,
        standardRollLength: p.standardRollLength,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        minStock: p.minStock,
        availableRollCount: stats.availableRollCount,
        totalRemainingMetres: totalMetres,
        belowMinStock: totalMetres < p.minStock,
        stockStatus: status,
      };
    });

    if (stockStatus && ['out', 'low', 'ok'].includes(stockStatus)) {
      items = items.filter((item) => item.stockStatus === stockStatus);
    } else if (stockStatus === 'alert') {
      items = items.filter((item) => item.stockStatus === 'out' || item.stockStatus === 'low');
    }

    const dir = sortOrder === 'desc' ? -1 : 1;
    items.sort((a, b) => {
      if (sortBy === 'totalRemainingMetres' || sortBy === 'availableRollCount' || sortBy === 'minStock') {
        return (a[sortBy] - b[sortBy]) * dir;
      }
      const key = ['name', 'sku', 'category'].includes(sortBy) ? sortBy : 'name';
      return String(a[key]).localeCompare(String(b[key])) * dir;
    });

    const total = items.length;
    const hasPagination = page !== undefined || limit !== undefined;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = hasPagination
      ? Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500)
      : Math.max(total, 1);

    const paged = hasPagination
      ? items.slice((pageNum - 1) * limitNum, pageNum * limitNum)
      : items;

    return res.json({
      count: paged.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      inventory: paged,
    });
  })
);

export default router;
