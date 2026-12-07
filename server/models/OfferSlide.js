import mongoose from 'mongoose';

const offerSlideSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true, trim: true, maxlength: 2048 },
  imageAlt: { type: String, required: true, trim: true, maxlength: 200 },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  sortOrder: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('OfferSlide', offerSlideSchema);
