import mongoose from 'mongoose';

const storeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true },
  address: {
    line1: { type: String, required: true }, city: { type: String, required: true },
    state: { type: String, required: true }, postalCode: { type: String, required: true }, country: { type: String, default: 'India' },
  },
  imageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  imageAlt: { type: String, trim: true, maxlength: 200, default: '' },
  contactNumber: String,
  email: String,
  managerName: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Store', storeSchema);
