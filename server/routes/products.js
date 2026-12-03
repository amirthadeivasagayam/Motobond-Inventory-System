/**
 * routes/products.js
 *   GET  /api/products/categories – active categories with counts
 *   GET  /api/products            – list with search, category, isActive, sort, pagination
 *   POST /api/products            – create
 *   PUT  /api/products/:id        – update (set isActive:false to deactivate; never delete)
 */
import { Router } from 'express';
import Product from '../models/Product.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
const SORTABLE_FIELDS = new Set([
  'name',
  'sku',
  'category',
  'width',
  'thickness',
  'standardRollLength',
  'purchasePrice',
  'sellingPrice',
  'minStock',
  'createdAt',
]);

/* ── GET /api/products/categories ───────────────────────────────── */
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const agg = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const categories = agg.map((row) => ({
      name: row._id,
      count: row.count,
    }));

    return res.json({ count: categories.length, categories });
  })
);

/* ── GET /api/products ──────────────────────────────────────────── */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const {
      search,
      category,
      isActive,
      sortBy = 'name',
      sortOrder = 'asc',
      page = '1',
      limit = '20',
    } = req.query;

    const filter = {};

    if (search && String(search).trim()) {
      const re = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: re }, { sku: re }];
    }
    if (category && String(category).trim()) {
      filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
    }
    if (isActive !== undefined && isActive !== '') {
      filter.isActive = isActive !== 'false';
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 500);
    const sortField = SORTABLE_FIELDS.has(sortBy) ? sortBy : 'name';
    const sortDir = sortOrder === 'desc' ? -1 : 1;

    const [total, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .sort({ [sortField]: sortDir, _id: 1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    return res.json({
      count: products.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      products,
    });
  })
);

function validateProductPayload(body, isUpdate = false) {
  const errors = {};
  const requiredFields = [
    'name',
    'sku',
    'category',
    'width',
    'thickness',
    'standardRollLength',
    'purchasePrice',
    'sellingPrice',
  ];

  if (!isUpdate) {
    for (const f of requiredFields) {
      if (body[f] === undefined || body[f] === null || body[f] === '') {
        errors[f] = `${f} is required.`;
      }
    }
  }

  const positiveNums = ['width', 'thickness', 'standardRollLength'];
  for (const f of positiveNums) {
    if (body[f] !== undefined && body[f] !== '') {
      const val = Number(body[f]);
      if (!Number.isFinite(val) || val <= 0) {
        errors[f] = `${f} must be a positive number.`;
      }
    }
  }

  const nonNegNums = ['purchasePrice', 'sellingPrice', 'minStock'];
  for (const f of nonNegNums) {
    if (body[f] !== undefined && body[f] !== '') {
      const val = Number(body[f]);
      if (!Number.isFinite(val) || val < 0) {
        errors[f] = `${f} must be a non-negative number.`;
      }
    }
  }

  return errors;
}

/* ── POST /api/products ─────────────────────────────────────────── */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const errors = validateProductPayload(req.body, false);
    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const {
      name,
      sku,
      category,
      width,
      thickness,
      brand,
      standardRollLength,
      purchasePrice,
      sellingPrice,
      minStock,
      isActive,
    } = req.body;

    const product = await Product.create({
      name: String(name).trim(),
      sku: String(sku).trim().toUpperCase(),
      category: String(category).trim(),
      width: Number(width),
      thickness: Number(thickness),
      brand: brand ? String(brand).trim() : 'Motobond Industries',
      standardRollLength: Number(standardRollLength),
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      minStock: minStock !== undefined && minStock !== '' ? Number(minStock) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return res.status(201).json({ product });
  })
);

/* ── PUT /api/products/:id ──────────────────────────────────────── */
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const errors = validateProductPayload(req.body, true);
    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const allowed = [
      'name',
      'sku',
      'category',
      'width',
      'thickness',
      'brand',
      'standardRollLength',
      'purchasePrice',
      'sellingPrice',
      'minStock',
      'isActive',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!product) throw new AppError(404, 'Product not found.');
    return res.json({ product });
  })
);

export default router;
