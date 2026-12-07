import 'dotenv/config';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import Inventory from '../models/Inventory.js';
import Order from '../models/Order.js';
import Offer from '../models/Offer.js';
import OfferSlide from '../models/OfferSlide.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { provisionAdmin } from '../services/adminProvisioningService.js';
import { authenticateUser, registerCustomer } from '../services/authService.js';
import { createOrder, expirePendingOrders, getOrderForUser, updateOrderStatus } from '../services/orderService.js';
import { reserveStock } from '../services/inventoryReservationService.js';
import { processRazorpayWebhook, verifyRazorpayPayment } from '../services/paymentService.js';
import {
  createOffer,
  createOfferSlide,
  deactivateOffer,
  deleteOfferSlide,
  listActiveOfferSlides,
  listActiveOffers,
} from '../services/managementService.js';

const enabled = process.env.RUN_DB_INTEGRATION_TESTS === 'true';

test('MongoDB workflows: admin auth, stock contention, offers, COD, payment webhooks, and expiry', {
  skip: !enabled,
}, async () => {
  const uri = process.env.MONGODB_TEST_URI || process.env.MONGODB_URI;
  assert.ok(uri, 'MONGODB_URI or MONGODB_TEST_URI must be configured for integration tests.');
  const testDatabase = `ist_${randomUUID().replace(/-/g, '').slice(0, 24)}`;

  try {
    await mongoose.connect(uri, { dbName: testDatabase, serverSelectionTimeoutMS: 10000 });
    if (!env.JWT_SECRET) env.JWT_SECRET = `integration-only-${randomUUID()}-secret`;
    await Promise.all([
      User.init(), Category.init(), Product.init(), Inventory.init(), Cart.init(),
      Order.init(), Payment.init(), Offer.init(), OfferSlide.init(),
    ]);

    const customer = await User.create({
      name: 'Integration Customer',
      email: `customer-${randomUUID()}@example.test`,
      passwordHash: 'test-hash',
      role: 'customer',
    });
    const otherCustomer = await User.create({
      name: 'Other Customer',
      email: `other-${randomUUID()}@example.test`,
      passwordHash: 'test-hash',
      role: 'customer',
    });
    const adminEmail = `admin-${randomUUID()}@example.test`;
    const { user: admin, created } = await provisionAdmin({
      email: adminEmail,
      password: 'integration-admin-password',
    });
    assert.equal(created, true);
    assert.equal(admin.role, 'admin');
    const adminSession = await authenticateUser({
      email: adminEmail,
      password: 'integration-admin-password',
    });
    assert.equal(adminSession.user.role, 'admin');
    assert.ok(adminSession.token);

    const customerSession = await registerCustomer({
      name: 'Registered Integration Customer',
      email: `registered-${randomUUID()}@example.test`,
      password: 'integration-customer-password',
    });
    assert.equal(customerSession.user.role, 'customer');
    assert.ok(customerSession.token);

    await assert.rejects(
      provisionAdmin({ email: customer.email, password: 'integration-admin-password' }),
      { statusCode: 409 },
    );
    assert.equal((await User.findById(customer._id)).role, 'customer');

    const category = await Category.create({ name: 'Integration Hardware', slug: `integration-${randomUUID()}` });
    const product = await Product.create({
      name: 'Integration Test Product',
      slug: `integration-product-${randomUUID()}`,
      SKU: `TEST-${randomUUID().slice(0, 8)}`,
      brand: 'Test',
      category: category._id,
      description: 'Integration test product.',
      images: [{ url: 'https://images.example.test/order-product.jpg', alt: 'Order product' }],
      pricePaise: 10000,
    });
    const offerSlide = await createOfferSlide({
      imageUrl: 'https://images.example.test/integration-banner.jpg',
      imageAlt: 'Integration offer banner',
      product: product._id.toString(),
      sortOrder: 0,
      isActive: true,
    });
    const activeSlides = await listActiveOfferSlides();
    assert.equal(activeSlides.length, 1);
    assert.equal(activeSlides[0].product.slug, product.slug);
    await deleteOfferSlide(offerSlide._id);
    assert.equal((await listActiveOfferSlides()).length, 0);

    const offerCardInput = {
      name: 'Integration image offer',
      type: 'percentage',
      valuePaiseOrPercent: 5,
      startAt: new Date(Date.now() - 60_000),
      expiresAt: new Date(Date.now() + 60_000),
      imageUrl: 'https://images.example.test/integration-offer.jpg',
      imageAlt: 'Integration hardware offer',
      displayCategory: category._id.toString(),
      products: [],
      categories: [category._id.toString()],
      minimumPurchasePaise: 0,
      isActive: true,
    };
    const offerCard = await createOffer(offerCardInput);
    const activeOfferCards = await listActiveOffers();
    assert.equal(activeOfferCards.length, 1);
    assert.equal(activeOfferCards[0].displayCategory.slug, category.slug);
    await assert.rejects(
      createOffer({ ...offerCardInput, displayCategory: new mongoose.Types.ObjectId().toString() }),
      { statusCode: 400 },
    );
    await deactivateOffer(offerCard._id);
    assert.equal((await listActiveOffers()).length, 0);

    await Inventory.create({ product: product._id, totalStock: 3, reservedStock: 0 });

    const offer = await Offer.create({
      name: 'Integration percentage discount',
      type: 'percentage',
      valuePaiseOrPercent: 10,
      startAt: new Date(Date.now() - 60_000),
      expiresAt: new Date(Date.now() + 60_000),
      products: [product._id],
      minimumPurchasePaise: 0,
    });
    await Cart.create({ user: customer._id, items: [{ product: product._id, quantity: 2 }] });
    const checkout = await createOrder(customer._id, {
      address: {
        name: customer.name,
        phone: '5555555555',
        line1: 'Test address',
        city: 'Test city',
        state: 'Test state',
        postalCode: '12345',
        country: 'India',
      },
      deliveryMethod: 'pickup',
      paymentMethod: 'COD',
      offerId: offer.id,
    });

    assert.equal(checkout.order.subtotalPaise, 20000);
    assert.equal(checkout.order.discountPaise, 2000);
    assert.equal(checkout.order.totalPaise, 18000);
    assert.equal(checkout.payment.provider, 'cod');
    assert.equal(checkout.order.items[0].name, product.name);
    assert.equal(checkout.order.items[0].image, product.images[0].url);
    assert.equal((await Inventory.findOne({ product: product._id })).reservedStock, 2);
    await assert.rejects(getOrderForUser(checkout.order.id, otherCustomer), { statusCode: 403 });

    for (const fulfilmentStatus of ['confirmed', 'processing', 'ready', 'shipped', 'delivered']) {
      await updateOrderStatus(checkout.order.id, { fulfilmentStatus }, admin._id);
    }
    const deliveredInventory = await Inventory.findOne({ product: product._id });
    assert.equal(deliveredInventory.totalStock, 1);
    assert.equal(deliveredInventory.reservedStock, 0);

    await updateOrderStatus(checkout.order.id, { fulfilmentStatus: 'delivered', paymentStatus: 'paid' }, admin._id);
    assert.equal((await Order.findById(checkout.order.id)).paymentStatus, 'paid');
    assert.equal((await Payment.findOne({ order: checkout.order._id })).status, 'captured');

    const contestedProduct = await Product.create({
      name: 'Contended Stock Test',
      slug: `stock-test-${randomUUID()}`,
      SKU: `STOCK-${randomUUID().slice(0, 8)}`,
      brand: 'Test',
      category: category._id,
      description: 'Atomic reservation test.',
      pricePaise: 500,
    });
    await Inventory.create({ product: contestedProduct._id, totalStock: 1, reservedStock: 0 });
    const reservationResults = await Promise.all([
      reserveStock(contestedProduct._id, 1, 'INTEGRATION-A'),
      reserveStock(contestedProduct._id, 1, 'INTEGRATION-B'),
    ]);
    assert.equal(reservationResults.filter(Boolean).length, 1);
    assert.equal((await Inventory.findOne({ product: contestedProduct._id })).reservedStock, 1);

    if (!env.RAZORPAY_WEBHOOK_SECRET) env.RAZORPAY_WEBHOOK_SECRET = `integration-${randomUUID()}`;
    if (!env.RAZORPAY_KEY_SECRET) env.RAZORPAY_KEY_SECRET = `integration-${randomUUID()}`;
    const onlineOrderNumber = `IS-TEST-${randomUUID()}`;
    await reserveStock(product._id, 1, onlineOrderNumber);
    const onlineOrder = await Order.create({
      orderNumber: onlineOrderNumber,
      user: customer._id,
      items: [{
        product: product._id,
        name: product.name,
        sku: product.SKU,
        unitPricePaise: 1000,
        quantity: 1,
        lineTotalPaise: 1000,
      }],
      subtotalPaise: 1000,
      discountPaise: 0,
      deliveryChargePaise: 0,
      totalPaise: 1000,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'pending',
      fulfilmentStatus: 'placed',
      reservationExpiresAt: new Date(Date.now() + 60_000),
    });
    const providerOrderId = `rp-order-${randomUUID()}`;
    const providerPaymentId = `rp-payment-${randomUUID()}`;
    await Payment.create({
      order: onlineOrder._id,
      provider: 'razorpay',
      providerOrderId,
      amountPaise: 1000,
      status: 'created',
    });
    const capturedEvent = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: providerPaymentId, order_id: providerOrderId, amount: 1000, currency: 'INR' },
        },
      },
    };
    const rawEvent = Buffer.from(JSON.stringify(capturedEvent));
    const webhookSignature = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawEvent)
      .digest('hex');
    const webhookEventId = `event-${randomUUID()}`;
    await assert.rejects(processRazorpayWebhook(rawEvent, 'invalid-signature'), { statusCode: 400 });
    await processRazorpayWebhook(rawEvent, webhookSignature, webhookEventId);
    await processRazorpayWebhook(rawEvent, webhookSignature, webhookEventId);
    assert.equal((await Order.findById(onlineOrder._id)).paymentStatus, 'paid');
    assert.equal((await Payment.findOne({ order: onlineOrder._id })).webhookEventIds.length, 1);
    const paymentSignature = createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${providerOrderId}|${providerPaymentId}`)
      .digest('hex');
    const verifiedPayment = await verifyRazorpayPayment(customer._id, {
      razorpay_order_id: providerOrderId,
      razorpay_payment_id: providerPaymentId,
      razorpay_signature: paymentSignature,
    });
    assert.equal(verifiedPayment.paymentStatus, 'paid');
    await assert.rejects(
      verifyRazorpayPayment(otherCustomer._id, {
        razorpay_order_id: providerOrderId,
        razorpay_payment_id: providerPaymentId,
        razorpay_signature: paymentSignature,
      }),
      { statusCode: 403 },
    );
    for (const fulfilmentStatus of ['confirmed', 'processing', 'ready', 'shipped', 'delivered']) {
      await updateOrderStatus(onlineOrder._id, { fulfilmentStatus }, admin._id);
    }

    const failedProduct = await Product.create({
      name: 'Retryable Payment Product',
      slug: `retry-payment-${randomUUID()}`,
      SKU: `RETRY-${randomUUID().slice(0, 8)}`,
      brand: 'Test',
      category: category._id,
      description: 'Product reserved for a retryable payment test.',
      pricePaise: 1000,
    });
    await Inventory.create({ product: failedProduct._id, totalStock: 1, reservedStock: 0 });
    const failedOrderNumber = `IS-TEST-${randomUUID()}`;
    await reserveStock(failedProduct._id, 1, failedOrderNumber);
    const failedOrder = await Order.create({
      orderNumber: failedOrderNumber,
      user: customer._id,
      items: [{
        product: failedProduct._id,
        name: failedProduct.name,
        sku: failedProduct.SKU,
        unitPricePaise: 1000,
        quantity: 1,
        lineTotalPaise: 1000,
      }],
      subtotalPaise: 1000,
      discountPaise: 0,
      deliveryChargePaise: 0,
      totalPaise: 1000,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'pending',
      fulfilmentStatus: 'placed',
      reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });
    const failedProviderOrderId = `rp-order-${randomUUID()}`;
    const failedEvent = {
      id: `event-${randomUUID()}`,
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: `rp-payment-${randomUUID()}`,
            order_id: failedProviderOrderId,
            amount: 1000,
            currency: 'INR',
            error_description: 'Test payment failure',
          },
        },
      },
    };
    await Payment.create({
      order: failedOrder._id,
      provider: 'razorpay',
      providerOrderId: failedProviderOrderId,
      amountPaise: 1000,
      status: 'created',
    });
    const failedRawEvent = Buffer.from(JSON.stringify(failedEvent));
    const failedWebhookSignature = createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(failedRawEvent)
      .digest('hex');
    await processRazorpayWebhook(failedRawEvent, failedWebhookSignature);
    assert.equal((await Order.findById(failedOrder._id)).paymentStatus, 'failed');
    assert.equal((await Order.findById(failedOrder._id)).fulfilmentStatus, 'placed');
    assert.equal((await Inventory.findOne({ product: failedProduct._id })).reservedStock, 1);

    const rollbackProduct = await Product.create({
      name: 'Checkout Rollback Product',
      slug: `rollback-${randomUUID()}`,
      SKU: `ROLLBACK-${randomUUID().slice(0, 8)}`,
      brand: 'Test',
      category: category._id,
      description: 'Product used to verify checkout rollback.',
      pricePaise: 1000,
    });
    await Inventory.create({ product: rollbackProduct._id, totalStock: 1, reservedStock: 0 });
    await Cart.updateOne({ user: customer._id }, { $set: { items: [{ product: rollbackProduct._id, quantity: 1 }] } });
    const ordersBeforeFailedCheckout = await Order.countDocuments({ user: customer._id });
    const originalPaymentSave = Payment.prototype.save;
    Payment.prototype.save = async function failPaymentPersistence() {
      throw new Error('Simulated payment persistence failure.');
    };
    try {
      await assert.rejects(createOrder(customer._id, {
        address: {
          name: customer.name,
          phone: '5555555555',
          line1: 'Test address',
          city: 'Test city',
          state: 'Test state',
          postalCode: '12345',
          country: 'India',
        },
        deliveryMethod: 'delivery',
        paymentMethod: 'COD',
      }), /Simulated payment persistence failure/);
    } finally {
      Payment.prototype.save = originalPaymentSave;
    }
    assert.equal(await Order.countDocuments({ user: customer._id }), ordersBeforeFailedCheckout);
    assert.equal((await Inventory.findOne({ product: rollbackProduct._id })).reservedStock, 0);
    assert.equal((await Cart.findOne({ user: customer._id })).items.length, 1);

    const expiringOrderNumber = `IS-TEST-${randomUUID()}`;
    const expiringProduct = await Product.create({
      name: 'Expiring Reservation Test',
      slug: `expiry-test-${randomUUID()}`,
      SKU: `EXP-${randomUUID().slice(0, 8)}`,
      brand: 'Test',
      category: category._id,
      description: 'Expired reservation test.',
      pricePaise: 1000,
    });
    await Inventory.create({ product: expiringProduct._id, totalStock: 1, reservedStock: 0 });
    await reserveStock(expiringProduct._id, 1, expiringOrderNumber);
    const expiringOrder = await Order.create({
      orderNumber: expiringOrderNumber,
      user: customer._id,
      items: [{
        product: expiringProduct._id,
        name: expiringProduct.name,
        sku: expiringProduct.SKU,
        unitPricePaise: 1000,
        quantity: 1,
        lineTotalPaise: 1000,
      }],
      subtotalPaise: 1000,
      discountPaise: 0,
      deliveryChargePaise: 0,
      totalPaise: 1000,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'pending',
      fulfilmentStatus: 'placed',
      reservationExpiresAt: new Date(Date.now() - 60_000),
    });
    await Payment.create({
      order: expiringOrder._id,
      provider: 'razorpay',
      providerOrderId: `rp-order-${randomUUID()}`,
      amountPaise: 1000,
      status: 'created',
    });
    assert.equal(await expirePendingOrders(), 1);
    assert.equal((await Order.findById(expiringOrder._id)).fulfilmentStatus, 'cancelled');
    assert.equal((await Inventory.findOne({ product: expiringProduct._id })).reservedStock, 0);
  } catch (error) {
    console.error('MongoDB integration workflow failed:', error);
    throw error;
  } finally {
    if (mongoose.connection.readyState) {
      try {
        await mongoose.connection.dropDatabase();
      } finally {
        await mongoose.disconnect();
      }
    }
  }
});
