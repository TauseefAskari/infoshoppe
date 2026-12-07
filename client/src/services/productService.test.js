import { describe, expect, it } from 'vitest';
import { normalizeCategory, normalizeProduct } from './productService';

describe('catalog response normalization', () => {
  it('converts MongoDB category IDs and image URLs to storefront fields', () => {
    const category = normalizeCategory({
      _id: 'category-id',
      name: 'Laptops',
      slug: 'laptops',
      image: 'https://images.example.com/laptops.jpg',
    });

    expect(category.id).toBe('category-id');
    expect(category.image).toEqual({
      url: 'https://images.example.com/laptops.jpg',
      alt: 'Laptops',
    });
  });

  it('preserves a populated category while exposing its slug for filters', () => {
    const product = normalizeProduct({
      _id: 'product-id',
      name: 'Example laptop',
      category: { _id: 'category-id', name: 'Laptops', slug: 'laptops', image: '' },
    });

    expect(product.id).toBe('product-id');
    expect(product.category).toBe('laptops');
    expect(product.categoryDetails.id).toBe('category-id');
  });
});
