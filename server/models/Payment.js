import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  provider: { type: String, enum: ['razorpay', 'cod'], required: true },
  providerOrderId: { type: String, index: true },
  providerPaymentId: { type: String },
  amountPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['created', 'authorized', 'captured', 'failed', 'pending', 'refunded'], required: true },
  signatureVerified: { type: Boolean, default: false },
  webhookEventIds: { type: [String], default: [] },
  failureReason: { type: String },
  verifiedAt: { type: Date },
}, { timestamps: true });

paymentSchema.index({ providerPaymentId: 1 }, { unique: true, sparse: true });

export default mongoose.model('Payment', paymentSchema);
