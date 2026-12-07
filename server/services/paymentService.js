import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import { HttpError } from '../utils/HttpError.js';
import { withTransaction } from '../utils/withTransaction.js';

function secureEqual(received, expected) {
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

export async function createPaymentForOrder(order) {
  if (order.paymentMethod === 'COD') {
    return new Payment({
      order: order._id,
      provider: 'cod',
      amountPaise: order.totalPaise,
      currency: 'INR',
      status: 'pending',
    });
  }
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new HttpError(503, 'Razorpay is not configured.');
  }
  const razorpay = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
  const providerOrder = await razorpay.orders.create({
    amount: order.totalPaise,
    currency: 'INR',
    receipt: order.orderNumber,
    notes: { orderId: order.id },
  });
  return new Payment({
    order: order._id,
    provider: 'razorpay',
    providerOrderId: providerOrder.id,
    amountPaise: order.totalPaise,
    currency: 'INR',
    status: 'created',
  });
}

export async function getRazorpayPaymentForOrder(userId, orderId) {
  const order = await Order.findById(orderId);
  if (!order) throw new HttpError(404, 'Order not found.');
  if (order.user.toString() !== String(userId)) {
    throw new HttpError(403, 'You cannot make a payment for this order.');
  }
  if (order.paymentMethod !== 'RAZORPAY') {
    throw new HttpError(409, 'This order does not use online payment.');
  }
  if (order.paymentStatus === 'paid') {
    throw new HttpError(409, 'This order has already been paid.');
  }
  if (order.fulfilmentStatus === 'cancelled' || order.fulfilmentStatus === 'delivered') {
    throw new HttpError(409, 'This order is no longer eligible for payment.');
  }
  if (!order.reservationExpiresAt || order.reservationExpiresAt <= new Date()) {
    throw new HttpError(409, 'The payment window for this order has expired.');
  }

  const payment = await Payment.findOne({ order: order._id, provider: 'razorpay' }).sort({ createdAt: -1 });
  if (!payment || !payment.providerOrderId) {
    throw new HttpError(409, 'Payment details are unavailable for this order.');
  }
  if (payment.status === 'captured' || payment.amountPaise !== order.totalPaise || payment.currency !== 'INR') {
    throw new HttpError(409, 'The saved payment details no longer match this order. Refresh the order status.');
  }
  return {
    provider: 'razorpay',
    providerOrderId: payment.providerOrderId,
    amountPaise: payment.amountPaise,
    currency: payment.currency,
    keyId: env.RAZORPAY_KEY_ID,
  };
}

export async function verifyRazorpayPayment(userId, { razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  if (!env.RAZORPAY_KEY_SECRET) throw new HttpError(503, 'Razorpay is not configured.');
  const expected = crypto.createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');
  if (!secureEqual(expected, razorpay_signature)) throw new HttpError(400, 'Payment signature verification failed.');

  return withTransaction(async (session) => {
    const payment = await Payment.findOne({ provider: 'razorpay', providerOrderId: razorpay_order_id }).session(session);
    if (!payment) throw new HttpError(404, 'Payment record not found.');
    const order = await Order.findOne({ _id: payment.order, user: userId }).session(session);
    if (!order) throw new HttpError(403, 'Payment does not belong to the current user.');
    if (payment.amountPaise !== order.totalPaise || payment.currency !== 'INR') {
      throw new HttpError(409, 'Payment amount does not match the order.');
    }
    if ((payment.status === 'captured' || order.paymentStatus === 'paid')
      && payment.providerPaymentId !== razorpay_payment_id) {
      throw new HttpError(409, 'Payment has already been completed with a different payment reference.');
    }
    if (payment.status === 'captured') {
      return { orderId: order.id, paymentStatus: order.paymentStatus, fulfilmentStatus: order.fulfilmentStatus };
    }

    payment.providerPaymentId = razorpay_payment_id;
    payment.status = 'captured';
    payment.signatureVerified = true;
    payment.verifiedAt = new Date();
    await payment.save({ session });
    order.paymentStatus = 'paid';
    await order.save({ session });
    return { orderId: order.id, paymentStatus: order.paymentStatus, fulfilmentStatus: order.fulfilmentStatus };
  });
}

export async function processRazorpayWebhook(rawBody, signature, webhookEventId) {
  if (!env.RAZORPAY_WEBHOOK_SECRET) throw new HttpError(503, 'Razorpay webhook is not configured.');
  const expected = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  if (!signature || !secureEqual(expected, signature)) {
    throw new HttpError(400, 'Webhook signature verification failed.');
  }

  let event;
  try { event = JSON.parse(rawBody.toString('utf8')); }
  catch { throw new HttpError(400, 'Invalid webhook JSON.'); }

  const eventId = event.id
    || webhookEventId
    || crypto.createHash('sha256').update(rawBody).digest('hex');
  const entity = event.payload?.payment?.entity;
  if (!entity?.id || !entity.order_id) return { message: 'Webhook event acknowledged without payment data.' };

  return withTransaction(async (session) => {
    const payment = await Payment.findOne({
      provider: 'razorpay',
      providerOrderId: entity.order_id,
    }).session(session);
    if (!payment) return { message: 'Webhook acknowledged for an unknown payment.' };
    if (payment.webhookEventIds.includes(eventId)) return { message: 'Webhook already processed.' };
    if (event.event === 'payment.captured'
      && (entity.amount !== payment.amountPaise || (entity.currency && entity.currency !== payment.currency))) {
      throw new HttpError(400, 'Webhook payment amount does not match the order.');
    }
    if (event.event === 'payment.failed' && payment.status === 'captured') {
      await Payment.updateOne(
        { _id: payment._id },
        { $addToSet: { webhookEventIds: eventId } },
        { session },
      );
      return { message: 'A previously captured payment was not changed by a failure event.' };
    }

    const paymentUpdate = {
      $addToSet: { webhookEventIds: eventId },
      $set: { providerPaymentId: entity.id },
    };
    if (event.event === 'payment.captured') {
      paymentUpdate.$set.status = 'captured';
      paymentUpdate.$set.signatureVerified = true;
      paymentUpdate.$set.verifiedAt = new Date();
    } else if (event.event === 'payment.failed') {
      paymentUpdate.$set.status = 'failed';
      paymentUpdate.$set.failureReason = entity.error_description || 'Razorpay payment failed.';
    }
    const updatedPayment = await Payment.findOneAndUpdate(
      { _id: payment._id, webhookEventIds: { $ne: eventId } },
      paymentUpdate,
      { returnDocument: 'after', session },
    );
    if (!updatedPayment) return { message: 'Webhook already processed.' };

    if (event.event === 'payment.captured') {
      await Order.updateOne(
        { _id: payment.order, paymentStatus: { $ne: 'paid' } },
        { $set: { paymentStatus: 'paid' } },
        { session },
      );
    } else if (event.event === 'payment.failed') {
      await Order.updateOne(
        { _id: payment.order, paymentStatus: { $ne: 'paid' } },
        { $set: { paymentStatus: 'failed' } },
        { session },
      );
    }
    return { message: 'Webhook processed.' };
  });
}
