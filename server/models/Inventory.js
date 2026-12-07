import mongoose from 'mongoose';

const inventorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
  totalStock: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  reservedStock: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  lowStockThreshold: { type: Number, required: true, default: 5, min: 0, validate: Number.isInteger },
}, { timestamps: true });

inventorySchema.pre('validate', function validateReservation() {
  if (this.reservedStock > this.totalStock) {
    this.invalidate('reservedStock', 'Reserved stock cannot exceed total stock.');
  }
});

inventorySchema.virtual('availableStock').get(function getAvailableStock() {
  return Math.max(0, this.totalStock - this.reservedStock);
});

export default mongoose.model('Inventory', inventorySchema);
