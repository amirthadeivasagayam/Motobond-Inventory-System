/**
 * scripts/reconcile.js
 * --------------------
 * Verifies ledger consistency for every Roll in the database:
 *   originalLength + adjustments - cuts === remainingLength
 *
 * Run from inside /server:
 *   node scripts/reconcile.js   (or npm run reconcile)
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Roll from '../models/Roll.js';
import Transaction from '../models/Transaction.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

export async function runReconcile() {
  const [rolls, txAgg] = await Promise.all([
    Roll.find({}, 'rollId originalLength remainingLength status').lean(),
    Transaction.aggregate([
      { $match: { type: { $in: ['cut', 'adjustment'] }, roll: { $ne: null } } },
      {
        $group: {
          _id: '$roll',
          cuts: {
            $sum: { $cond: [{ $eq: ['$type', 'cut'] }, '$length', 0] },
          },
          adjustments: {
            $sum: { $cond: [{ $eq: ['$type', 'adjustment'] }, '$length', 0] },
          },
        },
      },
    ]),
  ]);

  const txMap = new Map();
  for (const row of txAgg) {
    txMap.set(row._id.toString(), {
      cuts: row.cuts || 0,
      adjustments: row.adjustments || 0,
    });
  }

  const drifts = [];
  for (const roll of rolls) {
    const ledger = txMap.get(roll._id.toString()) || { cuts: 0, adjustments: 0 };
    const expected = Number((roll.originalLength + ledger.adjustments - ledger.cuts).toFixed(6));
    const actual = Number(roll.remainingLength.toFixed(6));

    if (Math.abs(expected - actual) > 1e-4) {
      drifts.push({
        rollId: roll.rollId,
        originalLength: roll.originalLength,
        adjustments: ledger.adjustments,
        cuts: ledger.cuts,
        expected,
        actual,
      });
    }
  }

  return {
    totalRolls: rolls.length,
    driftCount: drifts.length,
    drifts,
  };
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('[reconcile] Fatal: MONGODB_URI is missing.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'motobond_inventory' });
  try {
    const result = await runReconcile();
    console.log(`[reconcile] Rolls checked: ${result.totalRolls}`);
    console.log(`[reconcile] Drift count: ${result.driftCount}`);
    if (result.driftCount > 0) {
      console.error('[reconcile] Drifts found:', result.drifts.slice(0, 20));
      process.exitCode = 1;
    }
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error('[reconcile] Error:', err.message);
    process.exit(1);
  });
}
