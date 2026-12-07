import { describe, expect, it } from 'vitest';
import { discountPercent, effectivePricePaise, formatINR } from './money';

describe('formatINR', () => {
  it('formats paise as rupees with Indian grouping', () => {
    expect(formatINR(4599000).replace(/\s/g, '')).toBe('₹45,990');
    expect(formatINR(10000000).replace(/\s/g, '')).toBe('₹1,00,000');
  });
  it('returns an empty string for invalid input', () => {
    expect(formatINR(undefined)).toBe('');
    expect(formatINR(NaN)).toBe('');
  });
});

describe('effectivePricePaise', () => {
  it('uses the sale price when it is lower than the list price', () => {
    expect(effectivePricePaise({ pricePaise: 5299000, salePricePaise: 4599000 })).toBe(4599000);
  });
  it('ignores a missing or invalid sale price', () => {
    expect(effectivePricePaise({ pricePaise: 1000 })).toBe(1000);
    expect(effectivePricePaise({ pricePaise: 1000, salePricePaise: 1000 })).toBe(1000);
    expect(effectivePricePaise({ pricePaise: 1000, salePricePaise: 2000 })).toBe(1000);
  });
});

describe('discountPercent', () => {
  it('rounds to a whole percentage', () => {
    expect(discountPercent({ pricePaise: 5299000, salePricePaise: 4599000 })).toBe(13);
  });
  it('is zero without a discount', () => {
    expect(discountPercent({ pricePaise: 1000 })).toBe(0);
  });
});
