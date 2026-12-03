/**
 * seed.js
 * -------
 * Run from inside /server:   node seed.js  (or npm run seed)
 *
 * Always re-runnable: wipes Products, Vendors, Rolls, Transactions,
 * and the rollId counter, then inserts fresh, ledger-consistent data:
 *   • 5 Motobond Industries vendors
 *   • 200 tape products across 10 categories (unique SKUs)
 *   • Realistic rolls + matching receipt, cut, damage, and adjustment ledger rows
 *   • Includes damaged, empty, low-stock, critical, and out-of-stock products
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import mongoose from 'mongoose';
import Product from './models/Product.js';
import Vendor from './models/Vendor.js';
import Roll from './models/Roll.js';
import Transaction from './models/Transaction.js';

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randFloat(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const VENDORS = [
  { name: 'Motobond Supplies Pvt Ltd', contactPerson: 'Arjun Mehta', email: 'arjun@motobond-supplies.com', phone: '+91-9800001001', address: 'Plot 12, Industrial Area, Pune' },
  { name: 'Motobond Raw Materials Co.', contactPerson: 'Priya Sharma', email: 'priya@motobond-raw.com', phone: '+91-9800001002', address: 'Sector 18, Noida, UP' },
  { name: 'Motobond Tape Traders', contactPerson: 'Ravi Pillai', email: 'ravi@motobond-traders.com', phone: '+91-9800001003', address: 'T.T. Nagar, Bhopal' },
  { name: 'Motobond Polymer Works', contactPerson: 'Sunita Verma', email: 'sunita@motobond-polymer.com', phone: '+91-9800001004', address: 'Phase 2, GIDC Vadodara' },
  { name: 'Motobond Adhesive Hub', contactPerson: 'Farhan Qureshi', email: 'farhan@motobond-adhesive.com', phone: '+91-9800001005', address: 'Ambernath, Thane' },
];

const CATEGORIES = [
  { cat: 'Double-Sided Tape', prefix: 'DS', widths: [12, 18, 24, 36, 48, 72], thicknesses: [0.08, 0.1, 0.12, 0.15], price: [4, 6], rollLengths: [50, 100, 150, 200] },
  { cat: 'Masking Tape', prefix: 'MK', widths: [12, 18, 24, 36, 48], thicknesses: [0.1, 0.13, 0.15], price: [2, 4], rollLengths: [50, 100, 150, 200] },
  { cat: 'Foam Tape', prefix: 'FM', widths: [12, 18, 24, 36], thicknesses: [1.0, 1.5, 2.0, 3.0], price: [8, 14], rollLengths: [20, 30, 50] },
  { cat: 'VHB Tape', prefix: 'VH', widths: [12, 19, 25, 38, 50], thicknesses: [0.8, 1.1, 1.6, 2.3], price: [18, 35], rollLengths: [33, 55] },
  { cat: 'PET Tape', prefix: 'PT', widths: [9, 12, 18, 24, 36], thicknesses: [0.05, 0.06, 0.09, 0.12], price: [3, 6], rollLengths: [50, 100, 200] },
  { cat: 'BOPP Tape', prefix: 'BP', widths: [24, 36, 48, 72], thicknesses: [0.04, 0.05, 0.06], price: [2, 3], rollLengths: [50, 100, 200] },
  { cat: 'Electrical Tape', prefix: 'EL', widths: [12, 19, 25], thicknesses: [0.13, 0.18, 0.2], price: [5, 9], rollLengths: [20, 33] },
  { cat: 'Aluminium Foil Tape', prefix: 'AF', widths: [25, 50, 75, 100], thicknesses: [0.06, 0.08, 0.1, 0.12], price: [10, 20], rollLengths: [25, 50, 100] },
  { cat: 'Cloth Tape', prefix: 'CL', widths: [24, 36, 48, 72], thicknesses: [0.3, 0.35, 0.4], price: [6, 10], rollLengths: [25, 50, 100] },
  { cat: 'Anti-Slip Tape', prefix: 'AS', widths: [25, 50, 75, 100], thicknesses: [0.5, 0.8, 1.0], price: [12, 22], rollLengths: [18, 25, 50] },
];

const OPERATORS = ['Ramesh Kumar', 'Anitha Nair', 'Vikram Joshi', 'Meena Patel', 'Karthik Raja'];

function buildProducts() {
  const products = [];
  let globalIdx = 1;
  const perCat = Math.floor(200 / CATEGORIES.length);

  for (let ci = 0; ci < CATEGORIES.length; ci++) {
    const { cat, prefix, widths, thicknesses, price, rollLengths } = CATEGORIES[ci];
    const count = ci === CATEGORIES.length - 1 ? 200 - products.length : perCat;

    for (let i = 0; i < count; i++) {
      const width = widths[(i + ci) % widths.length];
      const thickness = thicknesses[i % thicknesses.length];
      const purchase = randFloat(price[0], price[1]);
      const selling = Math.round(purchase * randFloat(1.3, 1.8) * 100) / 100;
      const rollLen = rollLengths[i % rollLengths.length];
      const sku = `MB-${prefix}-${String(globalIdx).padStart(3, '0')}`;

      products.push({
        name: `Motobond Industries ${cat} ${width}mm x ${thickness}mm #${String(globalIdx).padStart(3, '0')}`,
        sku,
        category: cat,
        width,
        thickness,
        brand: 'Motobond Industries',
        standardRollLength: rollLen,
        purchasePrice: purchase,
        sellingPrice: selling,
        minStock: rollLen * 2,
        isActive: true,
      });
      globalIdx++;
    }
  }
  return products;
}

function daysAgoDate(daysAgo) {
  const now = new Date();
  return new Date(now.getTime() - daysAgo * 86400000);
}

async function seed() {
  if (!process.env.MONGODB_URI) {
    console.error('[seed] Fatal: MONGODB_URI is missing.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: 'motobond_inventory' });
    console.log('[seed] MongoDB connected\n');
  } catch (err) {
    console.error('[seed] MongoDB connection failed:', err.message);
    process.exit(1);
  }

  try {
    const [txDel, rollDel, productDel, vendorDel] = await Promise.all([
      Transaction.deleteMany({}),
      Roll.deleteMany({}),
      Product.deleteMany({}),
      Vendor.deleteMany({}),
    ]);
    await Counter.deleteOne({ _id: 'rollId' });
    console.log(
      `[seed] Cleared: ${txDel.deletedCount} transactions, ${rollDel.deletedCount} rolls, ${productDel.deletedCount} products, ${vendorDel.deletedCount} vendors`
    );
  } catch (err) {
    console.error('[seed] Failed to wipe existing data:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  let vendorDocs;
  try {
    vendorDocs = await Vendor.insertMany(VENDORS, { ordered: true });
    console.log(`[seed] Vendors done: ${vendorDocs.length}`);
  } catch (err) {
    console.error('[seed] Vendor insert failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  let productDocs;
  try {
    const productDefs = buildProducts();
    productDocs = await Product.insertMany(productDefs, { ordered: true });
    console.log(`[seed] Products done: ${productDocs.length}`);
  } catch (err) {
    console.error('[seed] Product insert failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  try {
    let seq = 0;
    const rollDocsToInsert = [];
    const txDocsToInsert = [];

    for (let idx = 0; idx < productDocs.length; idx++) {
      const product = productDocs[idx];
      const vendor = vendorDocs[idx % vendorDocs.length];

      // Products 196..199 (0-based 196..199 = 4 products): out of stock (2 with 0 rolls, 2 with all rolls empty)
      // Products 190..195 (6 products): low / critical stock (< minStock)
      const isZeroReceivedOut = idx >= 198;
      const isDepletedOut = idx === 196 || idx === 197;
      const isCriticalLow = idx >= 190 && idx <= 192;
      const isLow = idx >= 193 && idx <= 195;

      if (isZeroReceivedOut) {
        continue;
      }

      const rollCount = isDepletedOut ? 2 : isCriticalLow || isLow ? 1 : 3;

      for (let r = 0; r < rollCount; r++) {
        seq++;
        const rollId = `R-${String(seq).padStart(6, '0')}`;
        const originalLength = product.standardRollLength;
        let remainingLength = originalLength;
        let status = 'available';

        const rollObjectId = new mongoose.Types.ObjectId();
        const receiptDay = 5 + ((idx + r) % 24); // 5..28 days ago
        const receiptDate = daysAgoDate(receiptDay);

        txDocsToInsert.push({
          type: 'receipt',
          product: product._id,
          roll: rollObjectId,
          vendor: vendor._id,
          length: originalLength,
          lengthBefore: 0,
          lengthAfter: originalLength,
          balanceAfter: originalLength,
          performedBy: OPERATORS[idx % OPERATORS.length],
          referenceNumber: `INV-${202600 + idx}`,
          portal: 'system',
          note: `Initial receipt ${rollId} from ${vendor.name}`,
          createdAt: receiptDate,
        });

        if (isDepletedOut) {
          // Cut 100% -> empty
          txDocsToInsert.push({
            type: 'cut',
            product: product._id,
            roll: rollObjectId,
            vendor: vendor._id,
            length: originalLength,
            lengthBefore: originalLength,
            lengthAfter: 0,
            balanceAfter: 0,
            performedBy: OPERATORS[(idx + 1) % OPERATORS.length],
            referenceNumber: `JOB-${4100 + idx}`,
            portal: 'employee',
            note: `Full roll consumed on job JOB-${4100 + idx}`,
            createdAt: daysAgoDate(Math.max(1, receiptDay - 2)),
          });
          remainingLength = 0;
          status = 'empty';
        } else if (isCriticalLow) {
          // Leave 25% of roll (~12.5% of minStock since minStock = 2 * rollLen)
          const cutAmt = Math.round(originalLength * 0.75 * 100) / 100;
          const after = Math.round((originalLength - cutAmt) * 100) / 100;
          txDocsToInsert.push({
            type: 'cut',
            product: product._id,
            roll: rollObjectId,
            vendor: vendor._id,
            length: cutAmt,
            lengthBefore: originalLength,
            lengthAfter: after,
            balanceAfter: after,
            performedBy: OPERATORS[(idx + 2) % OPERATORS.length],
            referenceNumber: `JOB-${4200 + idx}`,
            portal: 'employee',
            note: `Production batch cut`,
            createdAt: daysAgoDate(Math.max(0, receiptDay - 3)),
          });
          remainingLength = after;
        } else if (isLow) {
          // Leave 100% of 1 roll (which is 50% of minStock? No, slightly above 50%: leave 100% if minStock = 2x, wait -> cut 20% so remaining = 80% of 1 roll = 40% of 2x; wait if minStock = 2*rollLen, 1 roll is 50%, so let's keep 1.2 rolls or adjust minStock: wait for isLow let's cut 30% on 2nd roll? For rollCount=1, 1 full roll = 50% of minStock, so cut 0 is >=50%, let's leave 1 full roll for idx 193-195 with 2 rolls where 1 roll cut 40% -> 1.6 roll = 80% of minStock!)
          // Simple: keep remaining = originalLength * 0.9 on single roll? Wait: critical is < 50% of minStock (minStock = 2 * originalLength -> < 1 * originalLength). So for low (50%-99% of minStock), give 2 rolls when idx is 193-195 or set remaining = originalLength (exactly 50% of minStock is not <50%, so it's "low"!).
          remainingLength = originalLength;
        } else {
          // Regular products: simulate realistic activity on some rolls
          if (r === 0 && idx < 40) {
            const cutAmt = Math.round(originalLength * 0.3 * 100) / 100;
            const after = Math.round((originalLength - cutAmt) * 100) / 100;
            txDocsToInsert.push({
              type: 'cut',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              length: cutAmt,
              lengthBefore: originalLength,
              lengthAfter: after,
              balanceAfter: after,
              performedBy: OPERATORS[(idx + r) % OPERATORS.length],
              referenceNumber: `JOB-${5000 + idx}`,
              portal: 'employee',
              note: `Standard production cut`,
              createdAt: daysAgoDate(idx % 14),
            });
            remainingLength = after;
          }

          // Mark 5 rolls damaged (preserve remainingLength per reconcile rule)
          if (r === 2 && idx >= 10 && idx < 15) {
            txDocsToInsert.push({
              type: 'damage',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              length: remainingLength,
              lengthBefore: remainingLength,
              lengthAfter: remainingLength,
              balanceAfter: remainingLength,
              performedBy: 'Warehouse Supervisor',
              portal: 'admin',
              note: 'Edge crushing observed during rack inspection',
              createdAt: daysAgoDate(2),
            });
            status = 'damaged';
          }

          // Mark 5 rolls empty via full consumption
          if (r === 2 && idx >= 20 && idx < 25) {
            txDocsToInsert.push({
              type: 'cut',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              length: remainingLength,
              lengthBefore: remainingLength,
              lengthAfter: 0,
              balanceAfter: 0,
              performedBy: OPERATORS[idx % OPERATORS.length],
              referenceNumber: `JOB-${5300 + idx}`,
              portal: 'employee',
              note: 'Completed OEM assembly run',
              createdAt: daysAgoDate(1),
            });
            remainingLength = 0;
            status = 'empty';
          }

          // Apply 5 positive/negative adjustments
          if (r === 1 && idx >= 30 && idx < 35) {
            const delta = idx % 2 === 0 ? -5 : 5;
            const after = Math.max(0, Math.round((remainingLength + delta) * 100) / 100);
            const actualDelta = Math.round((after - remainingLength) * 100) / 100;
            txDocsToInsert.push({
              type: 'adjustment',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              length: actualDelta,
              lengthBefore: remainingLength,
              lengthAfter: after,
              balanceAfter: after,
              performedBy: 'Inventory Admin',
              portal: 'admin',
              note: 'Cycle count calibration adjustment',
              createdAt: daysAgoDate(3),
            });
            remainingLength = after;
            if (remainingLength === 0) status = 'empty';
          }
        }

        rollDocsToInsert.push({
          _id: rollObjectId,
          rollId,
          product: product._id,
          vendor: vendor._id,
          originalLength,
          remainingLength,
          unitCost: product.purchasePrice,
          status,
        });
      }
    }

    await Roll.insertMany(rollDocsToInsert, { ordered: true });
    await Transaction.insertMany(txDocsToInsert, { ordered: true });
    await Counter.findOneAndUpdate(
      { _id: 'rollId' },
      { $set: { seq } },
      { upsert: true }
    );

    console.log(`[seed] Rolls done: ${rollDocsToInsert.length}`);
    console.log(`[seed] Transactions done: ${txDocsToInsert.length}`);
  } catch (err) {
    console.error('[seed] Roll/Transaction insert failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }

  await mongoose.disconnect();
  console.log('\n[seed] Complete. Disconnected.');
}

seed();
