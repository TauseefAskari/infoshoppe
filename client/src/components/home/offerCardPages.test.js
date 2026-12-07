import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import OffersSection from './OffersSection';
import { chunkOfferCards } from './offerCardPages';

describe('offer card pages', () => {
  it('keeps four cards in each page and leaves the remainder for the next dot', () => {
    const offers = Array.from({ length: 6 }, (_, index) => ({ id: `offer-${index}` }));

    expect(chunkOfferCards(offers).map((page) => page.map((offer) => offer.id))).toEqual([
      ['offer-0', 'offer-1', 'offer-2', 'offer-3'],
      ['offer-4', 'offer-5'],
    ]);
  });

  it('does not create an empty page when there are no offers', () => {
    expect(chunkOfferCards([])).toEqual([]);
  });

  it('renders dot navigation without arrows when offers span multiple pages', () => {
    const offers = Array.from({ length: 6 }, (_, index) => ({
      id: `offer-${index}`,
      title: `Offer ${index + 1}`,
      imageUrl: `https://images.example.com/offer-${index + 1}.jpg`,
      imageAlt: `Offer ${index + 1}`,
      categorySlug: `category-${index + 1}`,
    }));
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(OffersSection, { status: 'success', offers, categories: [], onRetry: () => {} }),
      ),
    );

    expect(html.match(/aria-label="Show offer card group/g)).toHaveLength(2);
    expect(html.match(/aria-roledescription="slide"/g)).toHaveLength(2);
    expect(html).not.toMatch(/Previous offer|Next offer/);
  });
});
