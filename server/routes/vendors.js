/**
 * routes/vendors.js
 *   GET  /api/vendors                – list vendors (search, sort, pagination)
 *   POST /api/vendors                – create vendor
 *   PUT  /api/vendors/:id            – update vendor
 *   GET  /api/vendors/:id/purchases  – purchase history & totals
 */
import { Router } from 'express';
import Vendor from '../models/Vendor.js';
import Transaction from '../models/Transaction.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
const SORTABLE_FIELDS = new Set(['name', 'contactPerson', 'email', 'createdAt']);

/* ── GET /api/vendors ────────────────────────────────────────────── */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      search,
      sortBy = 'name',
      sortOrder = 'asc',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = {};
    if (search && String(search).trim()) {
      const re = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: re }, { contactPerson: re }, { email: re }, { phone: re }];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500);
    const sortField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'name';
    const sortDir = sortOrder === 'desc' ? -1 : 1;

    const [total, vendors] = await Promise.all([
      Vendor.countDocuments(filter),
      Vendor.find(filter)
        .sort({ [sortField]: sortDir, _id: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    return res.json({
      count: vendors.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      vendors,
    });
  })
);

function validateVendor(body, isUpdate = false) {
  const errors = {};
  if (!isUpdate && (!body.name || !String(body.name).trim())) {
    errors.name = 'Vendor name is required.';
  } else if (isUpdate && body.name !== undefined && !String(body.name).trim()) {
    errors.name = 'Vendor name cannot be empty.';
  }
  if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email).trim())) {
    errors.email = 'Invalid email address.';
  }
  return errors;
}

/* ── POST /api/vendors ───────────────────────────────────────────── */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const errors = validateVendor(req.body, false);
    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const { name, contactPerson, email, phone, address } = req.body;
    const vendor = await Vendor.create({ name, contactPerson, email, phone, address });
    return res.status(201).json({ vendor });
  })
);

/* ── PUT /api/vendors/:id ────────────────────────────────────────── */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const errors = validateVendor(req.body, true);
    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const allowed = ['name', 'contactPerson', 'email', 'phone', 'address'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!vendor) throw new AppError(404, 'Vendor not found.');
    return res.json({ vendor });
  })
);

/* ── GET /api/vendors/:id/purchases ─────────────────────────────── */
router.get(
  '/:id/purchases',
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) throw new AppError(404, 'Vendor not found.');

    const pageNum = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 500);

    const match = { vendor: vendor._id, type: 'receipt' };
    const [total, allForTotals, purchases] = await Promise.all([
      Transaction.countDocuments(match),
      Transaction.find(match)
        .populate('product', 'purchasePrice')
        .populate('roll', 'unitCost originalLength'),
      Transaction.find(match)
        .populate('product', 'name sku category purchasePrice')
        .populate('roll', 'rollId originalLength unitCost status')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    let totalMetres = 0;
    let totalSpend = 0;
    for (const tx of allForTotals) {
      const len = tx.length || tx.roll?.originalLength || 0;
      const cost = tx.roll?.unitCost ?? tx.product?.purchasePrice ?? 0;
      totalMetres += len;
      totalSpend += len * cost;
    }

    return res.json({
      vendor,
      count: purchases.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      totals: {
        totalReceipts: total,
        totalMetres: Math.round(totalMetres * 100) / 100,
        totalSpend: Math.round(totalSpend * 100) / 100,
      },
      purchases,
    });
  })
);

export default router;
