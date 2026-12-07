const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** Format integer paise as rupees using Indian digit grouping, e.g. 4599000 -> ₹45,990 */
export function formatINR(paise) {
  if (!Number.isFinite(paise)) return '';
  return inr.format(paise / 100);
}

/** The price a customer pays before offers: the sale price when it is valid, otherwise the list price. */
export function effectivePricePaise(product) {
  const { pricePaise, salePricePaise } = product;
  return Number.isInteger(salePricePaise) && salePricePaise >= 0 && salePricePaise < pricePaise
    ? salePricePaise
    : pricePaise;
}

/** Whole-number percentage saved, or 0 when there is no discount. */
export function discountPercent(product) {
  const now = effectivePricePaise(product);
  if (now >= product.pricePaise || product.pricePaise <= 0) return 0;
  return Math.round(((product.pricePaise - now) / product.pricePaise) * 100);
}
