import Offer from '../models/Offer.js';
import OfferSlide from '../models/OfferSlide.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Store from '../models/Store.js';
import { HttpError } from '../utils/HttpError.js';

export async function listActiveOffers() {
  const now = new Date();
  const offers = await Offer.find({ isActive: true, startAt: { $lte: now }, expiresAt: { $gte: now } })
    .sort({ createdAt: -1 })
    .populate({ path: 'displayCategory', select: 'name slug image', match: { isActive: true } })
    .populate({ path: 'categories', select: 'name slug image', match: { isActive: true } });
  return offers.filter((offer) => offer.displayCategory || offer.categories.length > 0);
}

export function listActiveStores() {
  return Store.find({ isActive: true }).sort({ name: 1 });
}

export function listAllOffers() {
  return Offer.find()
    .sort({ createdAt: -1 })
    .populate('displayCategory', 'name slug image isActive')
    .populate('categories', 'name slug image isActive');
}

export async function listActiveOfferSlides() {
  const slides = await OfferSlide.find({ isActive: true })
    .sort({ sortOrder: 1, createdAt: 1 })
    .populate({ path: 'product', select: 'name slug', match: { isActive: true } });
  return slides.filter((slide) => slide.product);
}

export function listAllOfferSlides() {
  return OfferSlide.find().populate('product', 'name slug isActive').sort({ sortOrder: 1, createdAt: 1 });
}

async function assertActiveProduct(productId) {
  const product = await Product.findOne({ _id: productId, isActive: true }).select('_id');
  if (!product) throw new HttpError(400, 'Choose an active product for this offer slide.');
}

export async function createOfferSlide(input) {
  if (input.isActive !== false) await assertActiveProduct(input.product);
  return OfferSlide.create(input);
}

export async function updateOfferSlide(id, input) {
  const slide = await OfferSlide.findById(id);
  if (!slide) throw new HttpError(404, 'Offer slide not found.');
  const productId = input.product ?? slide.product;
  const isActive = input.isActive ?? slide.isActive;
  if (isActive) await assertActiveProduct(productId);
  Object.assign(slide, input);
  await slide.save();
  return slide;
}

export async function deleteOfferSlide(id) {
  const slide = await OfferSlide.findByIdAndDelete(id);
  if (!slide) throw new HttpError(404, 'Offer slide not found.');
  return slide;
}

export function listAllStores() {
  return Store.find().sort({ name: 1 });
}

async function assertActiveCategory(categoryId) {
  const category = await Category.findOne({ _id: categoryId, isActive: true }).select('_id');
  if (!category) throw new HttpError(400, 'Choose an active category for this offer card.');
}

export async function createOffer(input) {
  await assertActiveCategory(input.displayCategory);
  return Offer.create(input);
}

export async function updateOffer(id, input) {
  const offer = await Offer.findById(id);
  if (!offer) throw new HttpError(404, 'Offer not found.');
  if (input.displayCategory) await assertActiveCategory(input.displayCategory);
  Object.assign(offer, input);
  await offer.save();
  return offer;
}

export async function deactivateOffer(id) {
  const offer = await Offer.findByIdAndUpdate(id, { isActive: false }, { returnDocument: 'after' });
  if (!offer) throw new HttpError(404, 'Offer not found.');
  return offer;
}

export async function createStore(input) {
  try { return await Store.create(input); }
  catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Store code already exists.');
    throw error;
  }
}

export async function updateStore(id, input) {
  try {
    const store = await Store.findByIdAndUpdate(id, input, { returnDocument: 'after', runValidators: true });
    if (!store) throw new HttpError(404, 'Store not found.');
    return store;
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'Store code already exists.');
    throw error;
  }
}
