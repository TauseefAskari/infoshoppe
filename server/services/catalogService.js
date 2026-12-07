import Category from '../models/Category.js';
import Inventory from '../models/Inventory.js';
import Product from '../models/Product.js';
import { HttpError } from '../utils/HttpError.js';
import { withTransaction } from '../utils/withTransaction.js';

export function listCategories({ includeInactive = false } = {}) {
  return Category.find(includeInactive ? {} : { isActive: true }).sort({ sortOrder: 1, name: 1 });
}

export async function listCategoriesWithCounts() {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const countByCategory = new Map(counts.map((entry) => [entry._id.toString(), entry.count]));
  return categories.map((category) => ({
    ...category.toObject(),
    productCount: countByCategory.get(category._id.toString()) ?? 0,
  }));
}

export async function createCategory(input) {
  try { return await Category.create(input); }
  catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Category slug already exists.');
    throw error;
  }
}

export async function updateCategory(id, input) {
  const category = await Category.findByIdAndUpdate(id, input, { returnDocument: 'after', runValidators: true });
  if (!category) throw new HttpError(404, 'Category not found.');
  return category;
}

export async function deactivateCategory(id) {
  const category = await Category.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });
  if (!category) throw new HttpError(404, 'Category not found.');
  return category;
}

export async function listProducts(query, { includeInactive = false } = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
  const filter = includeInactive ? {} : { isActive: true };
  if (includeInactive && query.isActive !== undefined) filter.isActive = query.isActive === 'true';
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.category) {
    const category = await Category.findOne({ slug: query.category });
    filter.category = category?._id ?? null;
  }
  if (query.search) {
    const escapedSearch = String(query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { brand: { $regex: escapedSearch, $options: 'i' } },
      { SKU: { $regex: escapedSearch, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  const inventory = await Inventory.find({ product: { $in: items.map((item) => item._id) } }).select('product totalStock reservedStock');
  const availableByProduct = new Map(inventory.map((entry) => [
    entry.product.toString(),
    Math.max(0, entry.totalStock - entry.reservedStock),
  ]));
  const products = items.map((item) => ({
    ...item.toObject(),
    availableStock: availableByProduct.get(item._id.toString()) ?? 0,
  }));
  return { items: products, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getProduct(slug) {
  const product = await Product.findOne({ slug, isActive: true }).populate('category', 'name slug');
  if (!product) throw new HttpError(404, 'Product not found.');
  const inventory = await Inventory.findOne({ product: product._id });
  return {
    ...product.toObject(),
    availableStock: inventory ? Math.max(0, inventory.totalStock - inventory.reservedStock) : 0,
  };
}

export async function createProduct(input) {
  try {
    return await withTransaction(async (session) => {
      if (!(await Category.findById(input.category).session(session))) {
        throw new HttpError(400, 'Category is invalid.');
      }
      const [product] = await Product.create([input], { session });
      await Inventory.create([{
        product: product._id,
        totalStock: 0,
        reservedStock: 0,
        lowStockThreshold: 5,
      }], { session });
      return product;
    });
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Product slug or SKU already exists.');
    throw error;
  }
}

export async function updateProduct(id, input) {
  const product = await Product.findById(id);
  if (!product) throw new HttpError(404, 'Product not found.');
  if (input.category && !(await Category.findById(input.category))) {
    throw new HttpError(400, 'Category is invalid.');
  }
  try {
    Object.assign(product, input);
    await product.save();
    return product;
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Product slug or SKU already exists.');
    throw error;
  }
}

export async function archiveProduct(id) {
  const product = await Product.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });
  if (!product) throw new HttpError(404, 'Product not found.');
  return product;
}
