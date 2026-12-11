import Inventory from '../models/Inventory.js';
import InventoryMovement from '../models/InventoryMovement.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

export async function getDashboard() {
  const [
    totalProducts, activeProducts, totalCustomers, totalOrders, pendingOrders, completedOrders,
    paidRevenue, lowStock, outOfStock, pendingCodOrders, paidCodOrders,
    pickupToPrepare, readyForPickup, recentOrders, recentMovements,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments(),
    Order.countDocuments({ fulfilmentStatus: { $in: ['placed', 'confirmed', 'processing', 'ready', 'shipped'] } }),
    Order.countDocuments({ fulfilmentStatus: 'delivered' }),
    Order.aggregate([{ $match: { paymentStatus: 'paid' } }, { $group: { _id: null, total: { $sum: '$totalPaise' } } }]),
    Inventory.countDocuments({
      $expr: {
        $and: [
          { $lte: [{ $subtract: ['$totalStock', '$reservedStock'] }, '$lowStockThreshold'] },
          { $gt: [{ $subtract: ['$totalStock', '$reservedStock'] }, 0] },
        ],
      },
    }),
    Inventory.countDocuments({ $expr: { $lte: [{ $subtract: ['$totalStock', '$reservedStock'] }, 0] } }),
    Order.countDocuments({ paymentMethod: 'COD', paymentStatus: 'pending' }),
    Order.countDocuments({ paymentMethod: 'COD', paymentStatus: 'paid' }),
    Order.countDocuments({ deliveryMethod: 'pickup', fulfilmentStatus: { $in: ['placed', 'confirmed', 'processing'] } }),
    Order.countDocuments({ deliveryMethod: 'pickup', fulfilmentStatus: 'ready' }),
    Order.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(8),
    InventoryMovement.find().populate('product', 'name SKU').populate('admin', 'name').sort({ createdAt: -1 }).limit(8),
  ]);
  return {
    totalProducts, activeProducts, totalCustomers, totalOrders, pendingOrders, completedOrders,
    paidRevenuePaise: paidRevenue[0]?.total ?? 0, lowStock, outOfStock,
    pendingCodOrders, paidCodOrders, pickupToPrepare, readyForPickup, recentOrders, recentMovements,
  };
}

export function listCustomers(search) {
  const filter = { role: 'customer' };
  if (search) {
    const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
    ];
  }
  return User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).limit(200);
}

export async function setCustomerStatus(id, isActive) {
  const user = await User.findOneAndUpdate(
    { _id: id, role: 'customer' },
    { isActive },
    { returnDocument: 'after' },
  ).select('-passwordHash');
  if (!user) throw new HttpError(404, 'Customer not found.');
  return user;
}

export async function getCustomerDetails(id) {
  const customer = await User.findOne({ _id: id, role: 'customer' }).select('-passwordHash');
  if (!customer) throw new HttpError(404, 'Customer not found.');
  const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 }).limit(100);
  return { customer, orders };
}

function getReportDateRange(query) {
  const from = query.from ? new Date(query.from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const to = query.to ? new Date(query.to) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    throw new HttpError(400, 'Report date range is invalid.');
  }
  return { from, to };
}

export async function getSalesReport(query) {
  const { from, to } = getReportDateRange(query);
  return Order.aggregate([
    { $match: { paymentStatus: 'paid', createdAt: { $gte: from, $lte: to } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenuePaise: { $sum: '$totalPaise' }, orders: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
}

export async function getOrdersReport(query) {
  const { from, to } = getReportDateRange(query);
  return Order.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to } } },
    {
      $group: {
        _id: { fulfilmentStatus: '$fulfilmentStatus', paymentMethod: '$paymentMethod', paymentStatus: '$paymentStatus' },
        count: { $sum: 1 },
        totalPaise: { $sum: '$totalPaise' },
      },
    },
    { $sort: { '_id.fulfilmentStatus': 1, '_id.paymentMethod': 1 } },
  ]);
}

export async function getProductsReport(query) {
  const { from, to } = getReportDateRange(query);
  return Order.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to }, fulfilmentStatus: { $ne: 'cancelled' } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        SKU: { $first: '$items.sku' },
        unitsSold: { $sum: '$items.quantity' },
        revenuePaise: { $sum: '$items.lineTotalPaise' },
      },
    },
    { $sort: { unitsSold: -1 } },
    { $limit: 100 },
  ]);
}

export function getInventoryReport() {
  return Inventory.find()
    .populate('product', 'name slug SKU isActive')
    .sort({ totalStock: 1 });
}
