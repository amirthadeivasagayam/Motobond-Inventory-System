/**
 * routes/rolls.js
 *   GET  /api/rolls                  – rolls list (?productId= &status= &page= &limit=)
 *   GET  /api/rolls/lookup/:rollId   – single roll by rollId with its transaction history
 *   POST /api/rolls/:id/damage       – mark roll damaged (requires reason)
 *   POST /api/rolls/:id/adjust       – adjust roll remainingLength (requires newLength >= 0 and reason)
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import Roll from '../models/Roll.js';
import Transaction from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();

async function findRollByParam(idParam) {
  const trimmed = String(idParam || '').trim();
  if (!trimmed) return null;
  if (mongoose.isValidObjectId(trimmed)) {
    const byId = await Roll.findById(trimmed);
    if (byId) return byId;
  }
  return Roll.findOne({ rollId: trimmed.toUpperCase() });
}

/* ── GET /api/rolls/lookup/:rollId ───────────────────────────────── */
router.get(
  '/lookup/:rollId',
  asyncHandler(async (req, res) => {
    const rollId = String(req.params.rollId || '').trim().toUpperCase();
    const roll = await Roll.findOne({ rollId })
      .populate('product', 'name sku category width thickness standardRollLength purchasePrice sellingPrice')
      .populate('vendor', 'name contactPerson');

    if (!roll) {
      throw new AppError(404, `Roll "${rollId}" not found.`);
    }

    const transactions = await Transaction.find({ roll: roll._id })
      .populate('product', 'name sku')
      .populate('vendor', 'name')
      .sort({ createdAt: -1 });

    return res.json({ roll, transactions });
  })
);

/* ── GET /api/rolls ──────────────────────────────────────────────── */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { productId, status = 'available', page = '1', limit = '100' } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (productId) {
      if (!mongoose.isValidObjectId(productId)) {
        throw new AppError(400, 'Invalid productId.', { productId: 'Invalid productId.' });
      }
      filter.product = productId;
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);

    const [total, rolls] = await Promise.all([
      Roll.countDocuments(filter),
      Roll.find(filter)
        .populate('product', 'name sku category purchasePrice')
        .populate('vendor', 'name')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
    ]);

    return res.json({
      count: rolls.length,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      rolls,
    });
  })
);

/* ── POST /api/rolls/:id/damage ──────────────────────────────────── */
router.post(
  '/:id/damage',
  asyncHandler(async (req, res) => {
    const { reason, performedBy, referenceNumber, portal } = req.body;

    if (!reason || !String(reason).trim()) {
      throw new AppError(400, 'Reason is required to mark a roll damaged.', {
        reason: 'Reason is required.',
      });
    }

    const existing = await findRollByParam(req.params.id);
    if (!existing) {
      throw new AppError(404, 'Roll not found.');
    }
    if (existing.status === 'damaged') {
      throw new AppError(400, `Roll "${existing.rollId}" is already marked as damaged.`);
    }
    if (existing.status === 'empty') {
      throw new AppError(400, `Roll "${existing.rollId}" is already empty and cannot be marked damaged.`);
    }

    const updated = await Roll.findOneAndUpdate(
      { _id: existing._id, status: 'available' },
      { $set: { status: 'damaged' } },
      { new: true }
    )
      .populate('product', 'name sku')
      .populate('vendor', 'name');

    if (!updated) {
      throw new AppError(409, 'Roll status changed concurrently; please refresh and retry.');
    }

    const tx = await Transaction.create({
      type: 'damage',
      product: updated.product._id,
      roll: updated._id,
      vendor: updated.vendor?._id,
      length: updated.remainingLength,
      lengthBefore: updated.remainingLength,
      lengthAfter: updated.remainingLength,
      balanceAfter: updated.remainingLength,
      performedBy: performedBy?.trim() || undefined,
      referenceNumber: referenceNumber?.trim() || undefined,
      portal: portal || 'admin',
      note: String(reason).trim(),
    });

    return res.json({
      message: `Roll ${updated.rollId} marked as damaged.`,
      roll: updated,
      transaction: tx,
    });
  })
);

/* ── POST /api/rolls/:id/adjust ──────────────────────────────────── */
router.post(
  '/:id/adjust',
  asyncHandler(async (req, res) => {
    const { newLength, reason, performedBy, referenceNumber, portal } = req.body;
    const errors = {};

    const parsedLen = Number(newLength);
    if (newLength === undefined || newLength === null || newLength === '') {
      errors.newLength = 'newLength is required.';
    } else if (!Number.isFinite(parsedLen) || parsedLen < 0) {
      errors.newLength = 'newLength must be a non-negative number.';
    }

    if (!reason || !String(reason).trim()) {
      errors.reason = 'Reason is required.';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const existing = await findRollByParam(req.params.id);
    if (!existing) {
      throw new AppError(404, 'Roll not found.');
    }
    if (existing.status === 'damaged') {
      throw new AppError(400, `Roll "${existing.rollId}" is damaged and cannot be length-adjusted.`);
    }

    const lengthBefore = existing.remainingLength;
    const delta = Number((parsedLen - lengthBefore).toFixed(6));
    const nextStatus = parsedLen === 0 ? 'empty' : 'available';

    const updated = await Roll.findOneAndUpdate(
      { _id: existing._id, status: { $ne: 'damaged' }, remainingLength: lengthBefore },
      { $set: { remainingLength: parsedLen, status: nextStatus } },
      { new: true }
    )
      .populate('product', 'name sku')
      .populate('vendor', 'name');

    if (!updated) {
      throw new AppError(409, 'Roll changed concurrently; please refresh and retry.');
    }

    const tx = await Transaction.create({
      type: 'adjustment',
      product: updated.product._id,
      roll: updated._id,
      vendor: updated.vendor?._id,
      length: delta,
      lengthBefore,
      lengthAfter: parsedLen,
      balanceAfter: parsedLen,
      performedBy: performedBy?.trim() || undefined,
      referenceNumber: referenceNumber?.trim() || undefined,
      portal: portal || 'admin',
      note: String(reason).trim(),
    });

    return res.json({
      message: `Roll ${updated.rollId} adjusted from ${lengthBefore} m to ${parsedLen} m.`,
      roll: updated,
      transaction: tx,
    });
  })
);

export default router;
