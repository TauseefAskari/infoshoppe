import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 200 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true, index: true },
  SKU: { type: String, required: true, trim: true, uppercase: true, unique: true, index: true },
  brand: { type: String, required: true, trim: true, maxlength: 100 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
  images: [{
    url: { type: String, required: true, trim: true },
    alt: { type: String, trim: true, default: '' },
  }],
  pricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  salePricePaise: {
    type: Number,
    min: 0,
    validate: {
      validator(value) {
        return value === undefined
          || (Number.isInteger(value) && value <= this.pricePaise);
      },
      message: 'Sale price must be an integer amount no greater than the regular price.',
    },
  },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.pre('validate', function validatePrices() {
  if (!Number.isInteger(this.pricePaise)) {
    this.invalidate('pricePaise', 'Price must be an integer number of paise.');
  }
});

export default mongoose.model('Product', productSchema);
