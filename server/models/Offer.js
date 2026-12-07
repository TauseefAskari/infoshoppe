import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['percentage', 'fixed'], required: true },
  valuePaiseOrPercent: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator(value) { return this.type === 'percentage' || Number.isInteger(value); },
      message: 'Fixed discounts must be an integer number of paise.',
    },
  },
  startAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  imageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  imageAlt: { type: String, trim: true, maxlength: 200, default: '' },
  displayCategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  minimumPurchasePaise: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

offerSchema.pre('validate', function validateDatesAndPercent() {
  if (this.expiresAt <= this.startAt) this.invalidate('expiresAt', 'Offer expiry must be after start date.');
  if (this.type === 'percentage' && this.valuePaiseOrPercent > 100) {
    this.invalidate('valuePaiseOrPercent', 'Percentage discount cannot exceed 100.');
  }
});

export default mongoose.model('Offer', offerSchema);
