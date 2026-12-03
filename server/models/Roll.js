import mongoose from 'mongoose';

const rollSchema = new mongoose.Schema(
  {
    rollId:          { type: String, required: true, unique: true },   // e.g. R-000001
    product:         { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    vendor:          { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor',  required: true },
    originalLength:  { type: Number, required: true },   // metres on receipt
    remainingLength: { type: Number, required: true },   // metres currently available
    unitCost:        { type: Number, min: 0 },           // purchase price per metre on receipt
    status:          { type: String, enum: ['available', 'damaged', 'empty'], default: 'available' },
  },
  { timestamps: true }
);

export default mongoose.model('Roll', rollSchema);
