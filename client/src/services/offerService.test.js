import { describe, expect, it } from 'vitest';
import { normalizeOffer } from './offerService';

describe('offer response normalization', () => {
  it('exposes the offer image and linked category from the API response', () => {
    const offer = normalizeOffer({
      _id: 'offer-id',
      name: 'Spring sale',
      imageUrl: 'https://images.example.com/spring-sale.jpg',
      imageAlt: 'Spring sale on monitors',
      displayCategory: { _id: 'category-id', name: 'Monitors', slug: 'monitors' },
    });

    expect(offer.id).toBe('offer-id');
    expect(offer.title).toBe('Spring sale');
    expect(offer.categorySlug).toBe('monitors');
    expect(offer.imageUrl).toBe('https://images.example.com/spring-sale.jpg');
    expect(offer.imageAlt).toBe('Spring sale on monitors');
  });

  it('uses an eligible category image for existing offers without card artwork', () => {
    const offer = normalizeOffer({
      name: 'Legacy offer',
      categories: [{ slug: 'accessories', image: 'https://images.example.com/accessories.jpg' }],
    });

    expect(offer.categorySlug).toBe('accessories');
    expect(offer.imageUrl).toBe('https://images.example.com/accessories.jpg');
  });
});
