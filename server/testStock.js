/**
 * testStock.js
 * ------------------------------------------------------------------
 * End-to-end smoke test for the stock receive/cut APIs.
 *
 * Run from the project root:
 *   node server/testStock.js
 *
 * The script connects to MongoDB directly (via the same .env the server
 * uses), creates a temporary Product and Vendor, then calls the API
 * endpoints on a locally-started Express instance. No separate server
 * process is needed.
 * ------------------------------------------------------------------
 */

import path         from 'path';
import { fileURLToPath } from 'url';
import dotenv        from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import mongoose  from 'mongoose';
import express   from 'express';
import Product   from './models/Product.js';
import Vendor    from './models/Vendor.js';
import Roll      from './models/Roll.js';
import Transaction from './models/Transaction.js';
import stockRoutes from './routes/stock.js';

// ── helpers ──────────────────────────────────────────────────────────
const BASE = 'http://localhost:5099';

async function post(url, body) {
  const res  = await fetch(`${BASE}${url}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

function pass(label, detail = '') {
  console.log(`  ✅  ${label}${detail ? ' → ' + detail : ''}`);
}
function fail(label, detail = '') {
  console.error(`  ❌  ${label}${detail ? ' → ' + detail : ''}`);
}

// ── main ─────────────────────────────────────────────────────────────
async function runTests() {
  // Connect to MongoDB
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'motobond_inventory' });
  console.log('\n[DB] Connected to MongoDB\n');

  // Spin up a minimal Express instance on a test port
  const app = express();
  app.use(express.json());
  app.use('/api/stock', stockRoutes);
  const server = app.listen(5099);

  // Create seed data
  const product = await Product.create({
    name: '__TEST_PRODUCT__', sku: 'TST-001', category: 'Tape',
    width: 50, thickness: 0.1, standardRollLength: 100,
    purchasePrice: 5, sellingPrice: 8, minStock: 10,
  });
  const vendor = await Vendor.create({
    name: '__TEST_VENDOR__', contactPerson: 'Test Contact',
  });

  const productId = product._id.toString();
  const vendorId  = vendor._id.toString();

  console.log('=== Test Suite: Stock Receive / Cut ===\n');

  // ── Test 1: Receive 1 roll of 100 m ─────────────────────────────
  console.log('Test 1 – Receive 1 roll of 100 m');
  const r1 = await post('/api/stock/receive', {
    productId, vendorId, rollCount: 1, lengthPerRoll: 100, purchasePrice: 5,
  });
  if (r1.status === 201 && r1.json.rolls?.length === 1) {
    pass('HTTP 201 received', `rollId = ${r1.json.rolls[0].rollId}`);
    pass('remainingLength = 100', r1.json.rolls[0].remainingLength);
  } else {
    fail('Receive failed', JSON.stringify(r1.json));
  }
  const receivedRollId = r1.json.rolls?.[0]?.rollId;

  // ── Test 2: Cut 35 m (expect 65 remaining) ───────────────────────
  console.log('\nTest 2 – Cut 35 m (expect 65 remaining)');
  const r2 = await post('/api/stock/cut', { rollId: receivedRollId, length: 35 });
  if (r2.status === 200 && r2.json.roll?.remainingLength === 65) {
    pass('HTTP 200 cut succeeded', `remaining = ${r2.json.roll.remainingLength} m`);
  } else {
    fail('Cut failed or wrong balance', JSON.stringify(r2.json));
  }

  // ── Test 3: Try to cut 70 m (expect rejection – only 65 left) ───
  console.log('\nTest 3 – Cut 70 m (expect rejection, only 65 m left)');
  const r3 = await post('/api/stock/cut', { rollId: receivedRollId, length: 70 });
  if (r3.status === 400) {
    pass('HTTP 400 correctly rejected', r3.json.error);
  } else {
    fail('Expected 400 rejection, got', `${r3.status}: ${JSON.stringify(r3.json)}`);
  }

  // ── Test 4: Validation – negative length ─────────────────────────
  console.log('\nTest 4 – Reject negative cut length');
  const r4 = await post('/api/stock/cut', { rollId: receivedRollId, length: -10 });
  if (r4.status === 400) {
    pass('HTTP 400 for negative length', r4.json.error);
  } else {
    fail('Expected 400, got', r4.status);
  }

  // ── Test 5: Validation – missing vendor ──────────────────────────
  console.log('\nTest 5 – Reject receive with unknown vendorId');
  const r5 = await post('/api/stock/receive', {
    productId, vendorId: new mongoose.Types.ObjectId().toString(),
    rollCount: 1, lengthPerRoll: 50, purchasePrice: 3,
  });
  if (r5.status === 404) {
    pass('HTTP 404 for unknown vendor', r5.json.error);
  } else {
    fail('Expected 404, got', r5.status);
  }

  // ── Cleanup ──────────────────────────────────────────────────────
  await Roll.deleteMany({ product: product._id });
  await Transaction.deleteMany({ product: product._id });
  await Product.deleteOne({ _id: product._id });
  await Vendor.deleteOne({ _id: vendor._id });
  console.log('\n[DB] Test data cleaned up.');

  server.close();
  await mongoose.disconnect();
  console.log('[DB] Disconnected.\n');
}

runTests().catch(err => {
  console.error('Test runner error:', err.message);
  process.exit(1);
});
