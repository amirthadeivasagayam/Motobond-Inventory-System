import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../index.js';
import Product from '../models/Product.js';
import Vendor from '../models/Vendor.js';
import Roll from '../models/Roll.js';
import Transaction from '../models/Transaction.js';
import { runReconcile } from '../scripts/reconcile.js';

let mongod;
let vendor;
let product;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { dbName: 'motobond_test' });
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([
    Transaction.deleteMany({}),
    Roll.deleteMany({}),
    Product.deleteMany({}),
    Vendor.deleteMany({}),
    mongoose.connection.collection('counters').deleteMany({}),
  ]);

  vendor = await Vendor.create({
    name: 'Motobond Industries Test Vendor',
    contactPerson: 'Asha Rao',
    email: 'asha@motobond.example',
  });

  product = await Product.create({
    name: 'Motobond Industries VHB 25mm',
    sku: 'MB-VH-TEST1',
    category: 'VHB Tape',
    width: 25,
    thickness: 1.1,
    brand: 'Motobond Industries',
    standardRollLength: 100,
    purchasePrice: 20,
    sellingPrice: 35,
    minStock: 120,
  });
});

describe('Motobond Inventory API & Ledger Rules', () => {
  test('receive creates N unique rolls and writes receipt ledger rows', async () => {
    const res = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 4,
      lengthPerRoll: 100,
      purchasePrice: 22,
      performedBy: 'Ramesh',
      referenceNumber: 'INV-101',
      portal: 'employee',
    });

    expect(res.status).toBe(201);
    expect(res.body.rolls).toHaveLength(4);
    const rollIds = new Set(res.body.rolls.map((r) => r.rollId));
    expect(rollIds.size).toBe(4);
    expect(res.body.rolls[0].unitCost).toBe(22);

    const txs = await Transaction.find({ type: 'receipt' });
    expect(txs).toHaveLength(4);
    for (const tx of txs) {
      expect(tx.lengthBefore).toBe(0);
      expect(tx.lengthAfter).toBe(100);
      expect(tx.balanceAfter).toBe(100);
      expect(tx.performedBy).toBe('Ramesh');
      expect(tx.referenceNumber).toBe('INV-101');
      expect(tx.portal).toBe('employee');
    }
  });

  test('100 m roll cut by 35 m becomes 65 m and writes a cut ledger row', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      purchasePrice: 20,
    });
    const rollId = rec.body.rolls[0].rollId;

    const cut = await request(app).post('/api/stock/cut').send({
      rollId,
      length: 35,
      performedBy: 'Suresh',
      referenceNumber: 'JOB-202',
      portal: 'employee',
    });

    expect(cut.status).toBe(200);
    expect(cut.body.roll.remainingLength).toBe(65);
    expect(cut.body.roll.status).toBe('available');

    const cutTx = await Transaction.findOne({ type: 'cut' });
    expect(cutTx).toBeTruthy();
    expect(cutTx.length).toBe(35);
    expect(cutTx.lengthBefore).toBe(100);
    expect(cutTx.lengthAfter).toBe(65);
    expect(cutTx.balanceAfter).toBe(65);
    expect(cutTx.referenceNumber).toBe('JOB-202');
  });

  test('over-cut is rejected without altering remainingLength', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      purchasePrice: 20,
    });
    const rollId = rec.body.rolls[0].rollId;

    await request(app).post('/api/stock/cut').send({ rollId, length: 35 });
    const over = await request(app).post('/api/stock/cut').send({ rollId, length: 70 });

    expect(over.status).toBe(400);
    const roll = await Roll.findOne({ rollId });
    expect(roll.remainingLength).toBe(65);
    expect(await Transaction.countDocuments({ type: 'cut' })).toBe(1);
  });

  test('cut on a damaged roll is rejected', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      purchasePrice: 20,
    });
    const rollId = rec.body.rolls[0].rollId;

    const dmg = await request(app)
      .post(`/api/rolls/${rollId}/damage`)
      .send({ reason: 'Water damage in storage', performedBy: 'Admin' });
    expect(dmg.status).toBe(200);
    expect(dmg.body.roll.status).toBe('damaged');

    const cut = await request(app).post('/api/stock/cut').send({ rollId, length: 10 });
    expect(cut.status).toBe(400);
    expect(cut.body.error).toMatch(/damaged/i);
  });

  test('depletion at 0 marks roll empty and rejects further cuts', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 50,
      purchasePrice: 20,
    });
    const rollId = rec.body.rolls[0].rollId;

    const cut = await request(app).post('/api/stock/cut').send({ rollId, length: 50 });
    expect(cut.status).toBe(200);
    expect(cut.body.roll.remainingLength).toBe(0);
    expect(cut.body.roll.status).toBe('empty');

    const nextCut = await request(app).post('/api/stock/cut').send({ rollId, length: 1 });
    expect(nextCut.status).toBe(400);
    expect(nextCut.body.error).toMatch(/empty/i);
  });

  test('damaged rolls are excluded from inventory and dashboard totals', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 2,
      lengthPerRoll: 100,
      purchasePrice: 25,
    });
    const [r1] = rec.body.rolls;

    await request(app)
      .post(`/api/rolls/${r1.rollId}/damage`)
      .send({ reason: 'Torn backing liner' });

    const inv = await request(app).get('/api/inventory');
    expect(inv.status).toBe(200);
    expect(inv.body.inventory[0].availableRollCount).toBe(1);
    expect(inv.body.inventory[0].totalRemainingMetres).toBe(100);

    const dash = await request(app).get('/api/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.totalAvailableRolls).toBe(1);
    expect(dash.body.totalMetres).toBe(100);
    expect(dash.body.totalInventoryValue).toBe(2500);
  });

  test('concurrent cuts never oversell a roll', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 1,
      lengthPerRoll: 100,
      purchasePrice: 20,
    });
    const rollId = rec.body.rolls[0].rollId;

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/stock/cut').send({ rollId, length: 30 })
      )
    );

    const succeeded = results.filter((r) => r.status === 200);
    const rejected = results.filter((r) => r.status === 400);

    expect(succeeded).toHaveLength(3);
    expect(rejected).toHaveLength(2);

    const roll = await Roll.findOne({ rollId });
    expect(roll.remainingLength).toBe(10);
    expect(roll.status).toBe('available');
  });

  test('every operation (receive, cut, damage, adjustment) writes a ledger row and reconciles with zero drift', async () => {
    const rec = await request(app).post('/api/stock/receive').send({
      productId: product._id.toString(),
      vendorId: vendor._id.toString(),
      rollCount: 2,
      lengthPerRoll: 100,
      purchasePrice: 20,
    });
    const [r1, r2] = rec.body.rolls;

    await request(app).post('/api/stock/cut').send({ rollId: r1.rollId, length: 25 });
    await request(app)
      .post(`/api/rolls/${r1.rollId}/adjust`)
      .send({ newLength: 60, reason: 'Trimmed defect' });
    await request(app)
      .post(`/api/rolls/${r2.rollId}/damage`)
      .send({ reason: 'Moisture exposure' });

    const types = (await Transaction.find({})).map((t) => t.type);
    expect(types).toContain('receipt');
    expect(types).toContain('cut');
    expect(types).toContain('adjustment');
    expect(types).toContain('damage');
    expect(types).toHaveLength(5); // 2 receipts + 1 cut + 1 adjustment + 1 damage

    const recon = await runReconcile();
    expect(recon.totalRolls).toBe(2);
    expect(recon.driftCount).toBe(0);
  });

  test('duplicate SKU returns 409 Conflict', async () => {
    const res = await request(app).post('/api/products').send({
      name: 'Motobond Duplicate SKU Product',
      sku: 'MB-VH-TEST1',
      category: 'VHB Tape',
      width: 25,
      thickness: 1.1,
      standardRollLength: 100,
      purchasePrice: 20,
      sellingPrice: 35,
    });

    expect(res.status).toBe(409);
    expect(res.body.errors?.sku).toBeDefined();
  });
});
