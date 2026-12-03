/**
 * Stock routes
 *   POST /api/stock/receive  – receive rolls from a vendor
 *   POST /api/stock/cut      – cut a length from a roll (atomic, concurrency-safe)
 */
import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Vendor from '../models/Vendor.js';
import Roll from '../models/Roll.js';
import Transaction from '../models/Transaction.js';
import { nextSeq } from '../utils/counter.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
const VALID_PORTALS = new Set(['employee', 'admin', 'system']);

/* ------------------------------------------------------------------ */
/*  POST /api/stock/receive                                            */
/* ------------------------------------------------------------------ */
router.post(
  '/receive',
  asyncHandler(async (req, res) => {
    const {
      productId,
      vendorId,
      rollCount,
      lengthPerRoll,
      purchasePrice,
      performedBy,
      referenceNumber,
      portal,
      note,
    } = req.body;

    const errors = {};
    if (!productId) errors.productId = 'Product is required.';
    else if (!mongoose.isValidObjectId(productId)) errors.productId = 'Invalid product ID.';

    if (!vendorId) errors.vendorId = 'Vendor is required.';
    else if (!mongoose.isValidObjectId(vendorId)) errors.vendorId = 'Invalid vendor ID.';

    const rCount = Number(rollCount);
    if (rollCount == null || rollCount === '') errors.rollCount = 'Roll count is required.';
    else if (!Number.isInteger(rCount) || rCount < 1) errors.rollCount = 'rollCount must be a positive integer.';

    const rLen = Number(lengthPerRoll);
    if (lengthPerRoll == null || lengthPerRoll === '') errors.lengthPerRoll = 'Length per roll is required.';
    else if (!Number.isFinite(rLen) || rLen <= 0) errors.lengthPerRoll = 'lengthPerRoll must be a positive number.';

    const rPrice = Number(purchasePrice);
    if (purchasePrice == null || purchasePrice === '') errors.purchasePrice = 'Purchase price is required.';
    else if (!Number.isFinite(rPrice) || rPrice < 0) errors.purchasePrice = 'purchasePrice must be a non-negative number.';

    if (portal !== undefined && !VALID_PORTALS.has(portal)) {
      errors.portal = 'portal must be employee, admin, or system.';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const [product, vendor] = await Promise.all([
      Product.findById(productId),
      Vendor.findById(vendorId),
    ]);

    if (!product) throw new AppError(404, 'Product not found.', { productId: 'Product not found.' });
    if (!vendor) throw new AppError(404, 'Vendor not found.', { vendorId: 'Vendor not found.' });
    if (!product.isActive) throw new AppError(400, 'Product is inactive.', { productId: 'Product is inactive.' });

    const resolvedPortal = portal || 'employee';
    const createdRolls = [];

    for (let i = 0; i < rCount; i++) {
      const seq = await nextSeq('rollId');
      const rollId = `R-${String(seq).padStart(6, '0')}`;

      const roll = await Roll.create({
        rollId,
        product: product._id,
        vendor: vendor._id,
        originalLength: rLen,
        remainingLength: rLen,
        unitCost: rPrice,
        status: 'available',
      });

      await Transaction.create({
        type: 'receipt',
        product: product._id,
        roll: roll._id,
        vendor: vendor._id,
        length: rLen,
        lengthBefore: 0,
        lengthAfter: rLen,
        balanceAfter: rLen,
        performedBy: performedBy?.trim() || undefined,
        referenceNumber: referenceNumber?.trim() || undefined,
        portal: resolvedPortal,
        note: note?.trim() || `Received roll ${rollId} from ${vendor.name}`,
      });

      createdRolls.push(roll);
    }

    return res.status(201).json({
      message: `${rCount} roll(s) received successfully.`,
      rolls: createdRolls.map((r) => ({
        _id: r._id,
        rollId: r.rollId,
        originalLength: r.originalLength,
        remainingLength: r.remainingLength,
        unitCost: r.unitCost,
        status: r.status,
      })),
    });
  })
);

/* ------------------------------------------------------------------ */
/*  POST /api/stock/cut                                                */
/* ------------------------------------------------------------------ */
router.post(
  '/cut',
  asyncHandler(async (req, res) => {
    const { rollId, length, performedBy, referenceNumber, portal, note } = req.body;

    const errors = {};
    if (!rollId || !String(rollId).trim()) errors.rollId = 'rollId is required.';

    const cutLen = Number(length);
    if (length == null || length === '') errors.length = 'length is required.';
    else if (!Number.isFinite(cutLen) || cutLen <= 0) errors.length = 'length must be a positive number.';

    if (portal !== undefined && !VALID_PORTALS.has(portal)) {
      errors.portal = 'portal must be employee, admin, or system.';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError(400, Object.values(errors)[0], errors);
    }

    const normalizedRollId = String(rollId).trim();
    const existingRoll = await Roll.findOne({ rollId: normalizedRollId });
    if (!existingRoll) {
      throw new AppError(404, `Roll "${normalizedRollId}" not found.`, { rollId: 'Roll not found.' });
    }
    if (existingRoll.status === 'damaged') {
      throw new AppError(400, `Roll "${normalizedRollId}" is marked as damaged and cannot be cut.`, {
        rollId: 'Roll is damaged.',
      });
    }
    if (existingRoll.status === 'empty') {
      throw new AppError(400, `Roll "${normalizedRollId}" is already empty.`, {
        rollId: 'Roll is empty.',
      });
    }

    // Atomic conditional update: decrement only if enough length remains
    const updatedRoll = await Roll.findOneAndUpdate(
      {
        rollId: normalizedRollId,
        status: 'available',
        remainingLength: { $gte: cutLen },
      },
      {
        $inc: { remainingLength: -cutLen },
      },
      { new: true }
    );

    if (!updatedRoll) {
      const freshRoll = await Roll.findOne({ rollId: normalizedRollId });
      const available = freshRoll ? freshRoll.remainingLength : 0;
      throw new AppError(
        400,
        `Insufficient remaining length. Available: ${available} m, requested: ${cutLen} m.`,
        { length: `Exceeds remaining length (${available} m available).` }
      );
    }

    if (updatedRoll.remainingLength <= 0) {
      updatedRoll.remainingLength = 0;
      updatedRoll.status = 'empty';
      await updatedRoll.save();
    }

    const lengthBefore = Number((updatedRoll.remainingLength + cutLen).toFixed(6));

    await Transaction.create({
      type: 'cut',
      product: updatedRoll.product,
      roll: updatedRoll._id,
      vendor: updatedRoll.vendor,
      length: cutLen,
      lengthBefore,
      lengthAfter: updatedRoll.remainingLength,
      balanceAfter: updatedRoll.remainingLength,
      performedBy: performedBy?.trim() || undefined,
      referenceNumber: referenceNumber?.trim() || undefined,
      portal: portal || 'employee',
      note: note?.trim() || `Cut ${cutLen} m from roll ${normalizedRollId}`,
    });

    return res.status(200).json({
      message: `Cut ${cutLen} m from roll ${normalizedRollId}.`,
      roll: {
        _id: updatedRoll._id,
        rollId: updatedRoll.rollId,
        originalLength: updatedRoll.originalLength,
        remainingLength: updatedRoll.remainingLength,
        unitCost: updatedRoll.unitCost,
        status: updatedRoll.status,
      },
    });
  })
);

export default router;
