/**
 * Counter schema for generating sequential roll IDs like R-000001.
 * Uses findOneAndUpdate with $inc so concurrent requests never produce duplicates.
 */
import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id:  { type: String, required: true },   // e.g. 'rollId'
  seq:  { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Atomically increments the named counter and returns the next value.
 * @param {string} name  - Counter key (e.g. 'rollId')
 * @returns {Promise<number>}
 */
export async function nextSeq(name) {
  const doc = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return doc.seq;
}
