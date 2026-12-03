import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    type:            { type: String, enum: ['receipt', 'cut', 'adjustment', 'damage'], required: true },
    product:         { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    roll:            { type: mongoose.Schema.Types.ObjectId, ref: 'Roll' },
    vendor:          { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
    length:          { type: Number },        // metres involved in this transaction
    lengthBefore:    { type: Number },        // remainingLength before the operation
    lengthAfter:     { type: Number },        // remainingLength after the operation
    balanceAfter:    { type: Number },        // remainingLength after the operation (alias)
    performedBy:     { type: String, trim: true },
    referenceNumber: { type: String, trim: true }, // job or invoice number
    portal:          { type: String, enum: ['employee', 'admin', 'system'], trim: true },
    note:            { type: String, trim: true },
    createdAt:       { type: Date, default: Date.now },
  }
);

// Prevent Mongoose from auto-managing createdAt via timestamps since we define it manually
transactionSchema.set('timestamps', false);

export default mongoose.model('Transaction', transactionSchema);
