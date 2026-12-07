import mongoose from 'mongoose';

const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  previousQuantity: { type: Number, required: true, validate: Number.isInteger },
  changedQuantity: { type: Number, required: true, validate: Number.isInteger },
  newQuantity: { type: Number, required: true, validate: Number.isInteger },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  type: { type: String, enum: ['adjustment', 'reservation', 'release', 'sale'], required: true },
  admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export default mongoose.model('InventoryMovement', inventoryMovementSchema);
