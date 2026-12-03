/**
 * routes/transactions.js
 *   GET /api/transactions
 *     Filters: ?type= ?product= ?vendor= ?rollId= ?startDate= ?endDate=
 *     Pagination & sort: ?page= ?limit= ?sortBy= ?sortOrder=
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Roll from '../models/Roll.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
const VALID_TYPES = new Set(['receipt', 'cut', 'adjustment', 'damage']);
const SORTABLE_FIELDS = new Set(['createdAt', 'type', 'length', 'lengthAfter']);

/* ── GET /api/transactions ──────────────────────────────────────── */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      type,
      product,
      vendor,
      rollId,
      startDate,
      endDate,
      from,
      to,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = '1',
      limit = '25',
    } = req.query;

    const filter = {};
    const errors = {};

    if (type && String(type).trim()) {
      if (!VALID_TYPES.has(type)) {
        errors.type = 'type must be receipt, cut, adjustment, or damage.';
      } else {
        filter.type = type;
      }
    }

    if (product && String(product).trim()) {
      if (!mongoose.isValidObjectId(product)) {
        errors.product = 'Invalid product ID.';
      } else {
        filter.product = product;
      }
    }

    if (vendor && String(vendor).trim()) {
      if (!mongoose.isValidObjectId(vendor)) {
        errors.vendor = 'Invalid vendor ID.';
      } else {
        filter.vendor = vendor;
      }
    }

    const effectiveStart = startDate || from;
    const effectiveEnd = endDate || to;
    if (effectiveStart || effectiveEnd) {
      filter.createdAt = {};
      if (effectiveStart) {
        const d = new Date(effectiveStart);
        if (Number.isNaN(d.getTime())) {
          errors.startDate = 'Invalid startDate.';
        } else {
          filter.createdAt.$gte = d;
        }
      }
      if (effectiveEnd) {
        const d = new Date(effectiveEnd);
        if (Number.isNaN(d.getTime())) {
          errors.endDate = 'Invalid endDate.';
        } else {
          if (/^\d{4}-\d{2}-\d{2}$/.test(String(effectiveEnd).trim())) {
            d.setUTCHours(23, 59, 59, 999);
          }
          filter.createdAt.$lte = d;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    if (rollId && String(rollId).trim()) {
      const trimmedRollId = String(rollId).trim();
      if (mongoose.isValidObjectId(trimmedRollId)) {
        filter.roll = trimmedRollId;
      } else {
        const matchingRolls = await Roll.find(
          { rollId: new RegExp(escapeRegex(trimmedRollId), 'i') },
          '_id'
        );
        if (matchingRolls.length === 0) {
          const pageNum = Math.max(parseInt(page, 10) || 1, 1);
          const limitNum = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 500);
          return res.json({
            count: 0,
            meta: { page: pageNum, limit: limitNum, total: 0, totalPages: 1 },
            transactions: [],
          });
        }
        filter.roll = { $in: matchingRolls.map((r) => r._id) };
      }
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 500);
    const sortField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter)
        .populate('product', 'name sku category')
        .populate('roll', 'rollId status')
        .populate('vendor', 'name')
        .sort({ [sortField]: sortDir, _id: sortDir })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    return res.json({
      count: transactions.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      transactions,
    });
  })
);

export default router;
