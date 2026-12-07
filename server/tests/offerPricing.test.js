import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateDiscount } from '../services/offerPricingService.js';

const cart = [
  { product: 'product-a', category: 'category-a', lineTotalPaise: 10000 },
  { product: 'product-b', category: 'category-b', lineTotalPaise: 5000 },
];

test('percentage offer discounts only matching products and rounds paise', () => {
  const result = calculateDiscount({
    name: 'Selected product deal',
    type: 'percentage',
    valuePaiseOrPercent: 12.5,
    minimumPurchasePaise: 0,
    products: ['product-a'],
    categories: [],
  }, cart, 15000);

  assert.equal(result.discountPaise, 1250);
  assert.equal(result.offerSnapshot.name, 'Selected product deal');
});

test('fixed offer is capped at eligible subtotal', () => {
  const result = calculateDiscount({
    name: 'Category deal',
    type: 'fixed',
    valuePaiseOrPercent: 9000,
    minimumPurchasePaise: 0,
    products: [],
    categories: ['category-b'],
  }, cart, 15000);

  assert.equal(result.discountPaise, 5000);
});

test('offer minimum purchase is enforced', () => {
  assert.throws(() => calculateDiscount({
    name: 'Minimum basket deal',
    type: 'fixed',
    valuePaiseOrPercent: 1000,
    minimumPurchasePaise: 20000,
    products: [],
    categories: [],
  }, cart, 15000), { statusCode: 400 });
});
