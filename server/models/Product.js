import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name:               { type: String, required: true, trim: true },
    sku:                { type: String, required: true, unique: true, trim: true, uppercase: true },
    category:           { type: String, required: true, trim: true },
    width:              { type: Number, required: true },      // mm
    thickness:          { type: Number, required: true },      // mm
    brand:              { type: String, trim: true },
    standardRollLength: { type: Number, required: true },      // metres
    purchasePrice:      { type: Number, required: true },      // per metre
    sellingPrice:       { type: Number, required: true },      // per metre
    minStock:           { type: Number, default: 0 },          // metres
    isActive:           { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
