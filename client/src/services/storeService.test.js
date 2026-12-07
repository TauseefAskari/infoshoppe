import { describe, expect, it } from 'vitest';
import { normalizeStore } from './storeService';

describe('store response normalization', () => {
  it('converts an admin-created store address and contact fields for storefront rendering', () => {
    const store = normalizeStore({
      _id: 'store-id',
      name: 'Central Store',
      address: {
        line1: '12 Market Road',
        city: 'Lucknow',
        state: 'Uttar Pradesh',
        postalCode: '226001',
        country: 'India',
      },
      contactNumber: '9876543210',
      email: 'central@example.com',
      imageUrl: 'https://images.example.com/central-store.jpg',
      imageAlt: 'Central Store storefront',
    });

    expect(store.id).toBe('store-id');
    expect(store.address).toBe('12 Market Road, Lucknow, Uttar Pradesh, 226001, India');
    expect(store.phone).toBe('9876543210');
    expect(store.email).toBe('central@example.com');
    expect(store.imageUrl).toBe('https://images.example.com/central-store.jpg');
    expect(store.imageAlt).toBe('Central Store storefront');
    expect(store.isConfirmed).toBe(true);
  });

  it('keeps already-normalized mock store data compatible', () => {
    const store = normalizeStore({
      id: 'mock-store',
      address: '',
      phone: '',
      isConfirmed: false,
    });

    expect(store.id).toBe('mock-store');
    expect(store.address).toBe('');
    expect(store.isConfirmed).toBe(false);
  });
});
