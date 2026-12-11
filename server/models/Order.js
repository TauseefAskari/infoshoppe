import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  image: { type: String, default: '' },
  unitPricePaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  lineTotalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: { type: [orderItemSchema], required: true },
  shippingAddress: {
    name: String, phone: String, line1: String, line2: String,
    city: String, state: String, postalCode: String, country: { type: String, default: 'India' },
  },
  deliveryMethod: { type: String, enum: ['delivery', 'pickup'], default: 'delivery' },
  pickupStore: { type: mongoose.Schema.Types.ObjectId, ref: 'Store', index: true },
  pickupStoreSnapshot: {
    name: String, code: String, line1: String, city: String,
    state: String, postalCode: String, contactNumber: String,
  },
  subtotalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  discountPaise: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  offerSnapshot: {
    name: String,
    type: { type: String, enum: ['percentage', 'fixed'] },
    valuePaiseOrPercent: Number,
  },
  deliveryChargePaise: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  totalPaise: { type: Number, required: true, min: 0, validate: Number.isInteger },
  paymentMethod: { type: String, enum: ['COD', 'RAZORPAY'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  fulfilmentStatus: { type: String, enum: ['placed', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'], default: 'placed' },
  statusHistory: [{
    status: String,
    note: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
  }],
  reservationExpiresAt: { type: Date },
  internalNotes: { type: [String], default: [] },
}, { timestamps: true });

export default mongoose.model('Order', orderSchema);
