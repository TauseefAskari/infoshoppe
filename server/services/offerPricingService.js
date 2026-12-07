import Offer from '../models/Offer.js';
import { HttpError } from '../utils/HttpError.js';

export function calculateDiscount(offer, lines, subtotalPaise) {
  if (subtotalPaise < offer.minimumPurchasePaise) {
    throw new HttpError(400, 'Order does not meet the selected offer minimum purchase.');
  }

  const productIds = offer.products.map(String);
  const categoryIds = offer.categories.map(String);
  const isGlobalOffer = productIds.length === 0 && categoryIds.length === 0;
  const eligibleSubtotalPaise = lines.reduce((total, line) => {
    const matchesProduct = productIds.includes(String(line.product));
    const matchesCategory = categoryIds.includes(String(line.category));
    return total + (isGlobalOffer || matchesProduct || matchesCategory ? line.lineTotalPaise : 0);
  }, 0);
  if (eligibleSubtotalPaise === 0) throw new HttpError(400, 'Selected offer does not apply to the cart.');

  const discountPaise = offer.type === 'percentage'
    ? Math.min(eligibleSubtotalPaise, Math.round(eligibleSubtotalPaise * offer.valuePaiseOrPercent / 100))
    : Math.min(eligibleSubtotalPaise, offer.valuePaiseOrPercent);
  return {
    discountPaise,
    offerSnapshot: {
      name: offer.name,
      type: offer.type,
      valuePaiseOrPercent: offer.valuePaiseOrPercent,
    },
  };
}

export async function calculateOfferDiscount(offerId, lines, subtotalPaise) {
  if (!offerId) return { discountPaise: 0, offerSnapshot: undefined };
  const now = new Date();
  const offer = await Offer.findOne({
    _id: offerId,
    isActive: true,
    startAt: { $lte: now },
    expiresAt: { $gte: now },
  });
  if (!offer) throw new HttpError(400, 'Selected offer is not active or valid.');
  return calculateDiscount(offer, lines, subtotalPaise);
}
