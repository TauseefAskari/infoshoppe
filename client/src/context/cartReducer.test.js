import { describe, expect, it } from 'vitest';
import {
  cartReducer,
  sanitizeItems,
  selectItemCount,
  selectSubtotalPaise,
  toCartLine,
} from './cartReducer';

const product = {
  id: 'p1',
  slug: 'p-1',
  name: 'Product 1',
  pricePaise: 10000,
  salePricePaise: 8000,
  availableStock: 3,
  images: [{ url: 'x', alt: 'x' }],
};
const line = toCartLine(product);
const empty = { items: [] };

describe('toCartLine', () => {
  it('snapshots the effective price and available stock', () => {
    expect(line).toMatchObject({ id: 'p1', unitPricePaise: 8000, maxQuantity: 3, quantity: 1 });
  });
});

describe('cartReducer', () => {
  it('adds a new line', () => {
    expect(cartReducer(empty, { type: 'ADD', line, quantity: 1 }).items).toHaveLength(1);
  });
  it('merges quantities for the same product and caps at available stock', () => {
    let s = cartReducer(empty, { type: 'ADD', line, quantity: 2 });
    s = cartReducer(s, { type: 'ADD', line, quantity: 5 });
    expect(s.items).toHaveLength(1);
    expect(s.items[0].quantity).toBe(3);
  });
  it('ignores products that are out of stock', () => {
    const oos = toCartLine({ ...product, availableStock: 0 });
    expect(cartReducer(empty, { type: 'ADD', line: oos, quantity: 1 })).toBe(empty);
  });
  it('never lets a quantity drop below one or above stock', () => {
    let s = cartReducer(empty, { type: 'ADD', line, quantity: 1 });
    s = cartReducer(s, { type: 'SET_QUANTITY', id: 'p1', quantity: 0 });
    expect(s.items[0].quantity).toBe(1);
    s = cartReducer(s, { type: 'SET_QUANTITY', id: 'p1', quantity: 99 });
    expect(s.items[0].quantity).toBe(3);
  });
  it('removes and clears', () => {
    let s = cartReducer(empty, { type: 'ADD', line, quantity: 1 });
    expect(cartReducer(s, { type: 'REMOVE', id: 'p1' }).items).toHaveLength(0);
    s = cartReducer(s, { type: 'CLEAR' });
    expect(s.items).toHaveLength(0);
  });
});

describe('selectors', () => {
  it('computes count and subtotal in paise', () => {
    const s = cartReducer(empty, { type: 'ADD', line, quantity: 2 });
    expect(selectItemCount(s.items)).toBe(2);
    expect(selectSubtotalPaise(s.items)).toBe(16000);
  });
});

describe('sanitizeItems', () => {
  it('drops malformed entries and clamps quantity', () => {
    const result = sanitizeItems([line, { id: 1 }, null, { ...line, id: 'p2', quantity: 50 }]);
    expect(result.map((i) => i.id)).toEqual(['p1', 'p2']);
    expect(result[1].quantity).toBe(3);
  });
  it('returns an empty array for non-arrays', () => {
    expect(sanitizeItems('nope')).toEqual([]);
  });
});
