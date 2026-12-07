import Cart from '../models/Cart.js';
import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import { HttpError } from '../utils/HttpError.js';

export async function getCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  return cart?.items ?? [];
}

async function availableStock(productId) {
  const inventory = await Inventory.findOne({ product: productId });
  return inventory ? inventory.totalStock - inventory.reservedStock : 0;
}

export async function addItem(userId, { productId, quantity }) {
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw new HttpError(404, 'Product not found.');
  const available = await availableStock(productId);
  const cart = await Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true, returnDocument: 'after' },
  );
  const existing = cart.items.find((item) => item.product.toString() === productId);
  const requestedQuantity = (existing?.quantity ?? 0) + quantity;
  if (requestedQuantity > available) throw new HttpError(409, 'Requested quantity is not available.');
  if (existing) existing.quantity = requestedQuantity;
  else cart.items.push({ product: productId, quantity });
  await cart.save();
  await cart.populate('items.product');
  return cart.items;
}

export async function updateItem(userId, productId, quantity) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new HttpError(404, 'Cart not found.');
  const available = await availableStock(productId);
  if (quantity > available) throw new HttpError(409, 'Requested quantity is not available.');
  const item = cart.items.find((line) => line.product.toString() === productId);
  if (!item) throw new HttpError(404, 'Cart item not found.');
  item.quantity = quantity;
  await cart.save();
  await cart.populate('items.product');
  return cart.items;
}

export async function removeItem(userId, productId) {
  const cart = await Cart.findOneAndUpdate(
    { user: userId },
    { $pull: { items: { product: productId } } },
    { returnDocument: 'after' },
  );
  if (!cart) throw new HttpError(404, 'Cart not found.');
  await cart.populate('items.product');
  return cart.items;
}
