import crypto from 'node:crypto';
import { env } from '../config/env.js';
import Cart from '../models/Cart.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import Store from '../models/Store.js';
import { HttpError } from '../utils/HttpError.js';
import { withTransaction } from '../utils/withTransaction.js';
import { createPaymentForOrder } from './paymentService.js';
import { calculateOfferDiscount } from './offerPricingService.js';
import {
  finalizeOrderInventory,
  releaseOrderReservations,
  releaseStock,
  reserveStock,
} from './inventoryReservationService.js';

function generateOrderNumber() {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `IS-${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function releaseReservations(reserved, orderNumber) {
  for (const { productId, quantity } of reserved) {
    await releaseStock(productId, quantity, `Released failed checkout reservation ${orderNumber}`);
  }
}

export async function createOrder(userId, input) {
  const reserved = [];
  const generatedOrderNumber = generateOrderNumber();
  try {
    let pickupStore = null;
    if (input.deliveryMethod === 'pickup') {
      pickupStore = await Store.findOne({ _id: input.pickupStoreId, isActive: true });
      if (!pickupStore) throw new HttpError(400, 'Please choose an available pickup store.');
    }

    const cart = await Cart.findOne({ user: userId }).populate('items.product');
    if (!cart?.items.length) throw new HttpError(400, 'Cart is empty.');

    const items = [];
    let subtotalPaise = 0;
    for (const line of cart.items) {
      const product = await Product.findOne({ _id: line.product._id, isActive: true });
      if (!product) throw new HttpError(409, 'A cart item is no longer available.');
      if (!(await reserveStock(product._id, line.quantity, generatedOrderNumber))) {
        throw new HttpError(409, `Insufficient stock for ${product.name}.`);
      }
      reserved.push({ productId: product._id, quantity: line.quantity });
      const unitPricePaise = product.salePricePaise ?? product.pricePaise;
      const lineTotalPaise = unitPricePaise * line.quantity;
      subtotalPaise += lineTotalPaise;
      items.push({
        product: product._id,
        category: product.category,
        name: product.name,
        sku: product.SKU,
        image: product.images?.[0]?.url ?? '',
        unitPricePaise,
        quantity: line.quantity,
        lineTotalPaise,
      });
    }

    const deliveryChargePaise = input.deliveryMethod === 'delivery' ? env.DELIVERY_CHARGE_PAISE : 0;
    const { discountPaise, offerSnapshot } = await calculateOfferDiscount(input.offerId, items, subtotalPaise);
    const totalPaise = subtotalPaise - discountPaise + deliveryChargePaise;
    const order = new Order({
      orderNumber: generatedOrderNumber,
      user: userId,
      items,
      shippingAddress: input.address,
      deliveryMethod: input.deliveryMethod,
      ...(pickupStore
        ? {
          pickupStore: pickupStore._id,
          pickupStoreSnapshot: {
            name: pickupStore.name,
            code: pickupStore.code,
            line1: pickupStore.address?.line1,
            city: pickupStore.address?.city,
            state: pickupStore.address?.state,
            postalCode: pickupStore.address?.postalCode,
            contactNumber: pickupStore.contactNumber,
          },
        }
        : {}),
      subtotalPaise,
      discountPaise,
      offerSnapshot,
      deliveryChargePaise,
      totalPaise,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      fulfilmentStatus: 'placed',
      ...(input.paymentMethod === 'RAZORPAY'
        ? { reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000) }
        : {}),
      statusHistory: [{ status: 'placed', changedBy: userId }],
    });

    const payment = await createPaymentForOrder(order);
    let savedOrder;
    await withTransaction(async (session) => {
      savedOrder = new Order(order.toObject());
      await savedOrder.save({ session });
      await new Payment(payment.toObject()).save({ session });
      const cartUpdate = await Cart.updateOne(
        { user: userId },
        { $set: { items: [] } },
        { session },
      );
      if (cartUpdate.matchedCount !== 1) {
        throw new HttpError(409, 'Your cart changed before the order could be finalized. Please refresh checkout.');
      }
    });
    return {
      order: savedOrder,
      payment: payment.provider === 'razorpay'
        ? {
          provider: 'razorpay',
          providerOrderId: payment.providerOrderId,
          amountPaise: payment.amountPaise,
          currency: payment.currency,
          keyId: env.RAZORPAY_KEY_ID,
        }
        : { provider: 'cod', amountPaise: payment.amountPaise, currency: payment.currency },
    };
  } catch (error) {
    await releaseReservations(reserved, generatedOrderNumber);
    throw error;
  }
}

export function listCustomerOrders(userId) {
  return Order.find({ user: userId }).sort({ createdAt: -1 });
}

export async function getOrderForUser(orderId, user) {
  const order = await Order.findById(orderId);
  if (!order) throw new HttpError(404, 'Order not found.');
  if (user.role !== 'admin' && order.user.toString() !== user.id) {
    throw new HttpError(403, 'You cannot view this order.');
  }
  return order;
}

export async function cancelCustomerOrder(orderId, userId) {
  return withTransaction(async (session) => {
    const updated = await Order.findOneAndUpdate(
      {
        _id: orderId,
        user: userId,
        paymentMethod: 'COD',
        paymentStatus: 'pending',
        fulfilmentStatus: { $in: ['placed', 'confirmed', 'processing', 'ready'] },
      },
      {
        $set: { fulfilmentStatus: 'cancelled' },
        $push: { statusHistory: { status: 'cancelled', note: 'Cancelled by customer.' } },
      },
      { returnDocument: 'after', session },
    );
    if (!updated) {
      const order = await Order.findOne({ _id: orderId, user: userId }).session(session);
      if (!order) throw new HttpError(404, 'Order not found.');
      throw new HttpError(409, 'This order is not eligible for customer cancellation.');
    }
    await releaseOrderReservations(updated, `Released for customer-cancelled order ${updated.orderNumber}`, undefined, session);
    return updated;
  });
}

export function listAdminOrders(query) {
  const filter = {};
  if (query.status) filter.fulfilmentStatus = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
  if (['delivery', 'pickup'].includes(query.deliveryMethod)) filter.deliveryMethod = query.deliveryMethod;
  if (typeof query.pickupStore === 'string' && /^[0-9a-fA-F]{24}$/.test(query.pickupStore)) {
    filter.pickupStore = query.pickupStore;
  }
  if (query.search) {
    const safeSearch = String(query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.orderNumber = { $regex: safeSearch, $options: 'i' };
  }
  return Order.find(filter).populate('user', 'name email phone').sort({ createdAt: -1 }).limit(200);
}

export async function getAdminOrder(orderId) {
  const order = await Order.findById(orderId).populate('user', 'name email phone');
  if (!order) throw new HttpError(404, 'Order not found.');
  return order;
}

export async function updateOrderStatus(orderId, input, adminId) {
  return withTransaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    if (!order) throw new HttpError(404, 'Order not found.');
    const previousStatus = order.fulfilmentStatus;
    const previousPaymentStatus = order.paymentStatus;
    // Store-pickup orders are collected, not shipped: ready -> delivered (collected).
    const isPickup = order.deliveryMethod === 'pickup';
    const transitions = {
      placed: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['ready', 'cancelled'],
      ready: isPickup ? ['delivered', 'cancelled'] : ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
    };
    if (input.fulfilmentStatus !== previousStatus
      && !transitions[previousStatus]?.includes(input.fulfilmentStatus)) {
      throw new HttpError(409, `Cannot move an order from ${previousStatus} to ${input.fulfilmentStatus}.`);
    }
    if (input.fulfilmentStatus === 'cancelled' && order.paymentStatus === 'paid') {
      throw new HttpError(409, 'Paid orders require a verified refund before cancellation.');
    }
    if (input.paymentStatus) {
      if (order.paymentMethod !== 'COD' || input.paymentStatus !== 'paid') {
        throw new HttpError(409, 'Payment status must be updated by verified payment processing.');
      }
      if (input.fulfilmentStatus !== 'delivered' && previousStatus !== 'delivered') {
        throw new HttpError(409, 'COD can only be marked paid after delivery.');
      }
      if (previousPaymentStatus !== 'paid') {
        const pendingPayment = await Payment.exists({
          order: order._id,
          provider: 'cod',
          status: 'pending',
        }).session(session);
        if (!pendingPayment) throw new HttpError(409, 'COD payment record is not in a collectible state.');
      }
    }

    order.fulfilmentStatus = input.fulfilmentStatus;
    if (input.paymentStatus === 'paid') order.paymentStatus = 'paid';
    order.statusHistory.push({ status: order.fulfilmentStatus, note: input.note, changedBy: adminId });
    if (input.note) order.internalNotes.push(input.note);
    await order.save({ session });

    if (previousStatus !== 'cancelled' && previousStatus !== 'delivered' && order.fulfilmentStatus === 'cancelled') {
      await releaseOrderReservations(order, `Released for cancelled order ${order.orderNumber}`, adminId, session);
    }
    if (previousStatus !== 'delivered' && order.fulfilmentStatus === 'delivered') {
      await finalizeOrderInventory(order, adminId, session);
    }
    if (input.paymentStatus === 'paid' && previousPaymentStatus !== 'paid') {
      const payment = await Payment.findOneAndUpdate(
        { order: order._id, provider: 'cod', status: 'pending' },
        { $set: { status: 'captured', verifiedAt: new Date() } },
        { returnDocument: 'after', session },
      );
      if (!payment) throw new HttpError(409, 'COD payment record is not in a collectible state.');
    }
    return order;
  });
}

export async function expirePendingOrders(now = new Date()) {
  const expired = await Order.find({
    paymentMethod: 'RAZORPAY',
    paymentStatus: { $in: ['pending', 'failed'] },
    fulfilmentStatus: { $in: ['placed', 'confirmed', 'processing', 'ready'] },
    reservationExpiresAt: { $lte: now },
  }).limit(100);
  let count = 0;
  for (const candidate of expired) {
    const released = await withTransaction(async (session) => {
      const order = await Order.findOneAndUpdate(
        {
          _id: candidate._id,
          paymentStatus: { $in: ['pending', 'failed'] },
          fulfilmentStatus: candidate.fulfilmentStatus,
          reservationExpiresAt: { $lte: now },
        },
        {
          $set: { fulfilmentStatus: 'cancelled' },
          $push: { statusHistory: { status: 'cancelled', note: 'Payment reservation expired.' } },
        },
        { returnDocument: 'after', session },
      );
      if (!order) return false;
      await releaseOrderReservations(
        order,
        `Released after payment expiry for ${order.orderNumber}`,
        undefined,
        session,
      );
      return true;
    });
    if (released) count += 1;
  }
  return count;
}
