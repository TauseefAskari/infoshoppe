import { offers } from '../data/offers';
import { offerSlides } from '../data/offerSlides';
import { apiGet } from './api';
import { USE_MOCK, mockResponse } from './config';

export function normalizeOffer(offer) {
  const displayCategory = offer.displayCategory ?? offer.categories?.find((category) => category?.slug);
  const categoryImage = displayCategory?.image;
  const imageUrl = offer.imageUrl || (typeof categoryImage === 'string' ? categoryImage : categoryImage?.url) || '';
  const title = offer.title ?? offer.name ?? 'Featured offer';

  return {
    ...offer,
    id: String(offer.id ?? offer._id ?? ''),
    title,
    categorySlug: offer.categorySlug ?? displayCategory?.slug ?? '',
    imageUrl,
    imageAlt: offer.imageAlt || (typeof categoryImage === 'object' ? categoryImage?.alt : '') || `${title} offer`,
  };
}

/** GET /offers: public, currently active offers. */
export async function getActiveOffers() {
  if (USE_MOCK) return mockResponse(offers.filter((offer) => offer.isActive).map(normalizeOffer));
  const { data } = await apiGet('/offers');
  return data.map(normalizeOffer);
}

/** GET /offer-slides: active homepage banners with their product destination. */
export async function getActiveOfferSlides() {
  if (USE_MOCK) {
    return mockResponse(offerSlides.filter((slide) => slide.isActive).map((slide) => ({
      ...slide,
      href: `/products/${encodeURIComponent(slide.product.slug)}`,
    })));
  }
  const { data } = await apiGet('/offer-slides');
  return data.map((slide) => ({
    ...slide,
    id: String(slide._id ?? slide.id),
    href: `/products/${encodeURIComponent(slide.product.slug)}`,
  }));
}
