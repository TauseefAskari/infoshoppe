import { useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import CategoryGrid from '../components/home/CategoryGrid';
import FeaturedProducts from '../components/home/FeaturedProducts';
import Hero from '../components/home/Hero';
import OfferHero from '../components/home/OfferHero';
import PickupSteps from '../components/home/PickupSteps';
import OffersSection from '../components/home/OffersSection';
import StoresSection from '../components/home/StoresSection';
import TestimonialsSection from '../components/home/TestimonialsSection';
import TrustStrip from '../components/home/TrustStrip';
import ContactForm from '../components/forms/ContactForm';
import { useAsync } from '../hooks/useAsync';
import { getActiveOfferSlides, getActiveOffers } from '../services/offerService';
import { getFeaturedProducts } from '../services/productService';

export default function Home() {
  const { categories: categoriesState, stores: storesState } = useOutletContext();
  const products = useAsync(getFeaturedProducts);
  const offers = useAsync(getActiveOffers);
  const offerSlides = useAsync(getActiveOfferSlides);
  const categories = categoriesState.data ?? [];
  const stores = storesState.data ?? [];

  useEffect(() => {
    document.title = 'Info Shoppee | IT & Computer Hardware Store in Lucknow';
  }, []);

  return (
    <>
      <OfferHero status={offerSlides.status} slides={offerSlides.data ?? []} onRetry={offerSlides.reload} />
      <Hero />
      <PickupSteps />
      <TrustStrip />
      <CategoryGrid status={categoriesState.status} categories={categories} onRetry={categoriesState.reload} />
      <FeaturedProducts status={products.status} products={products.data} categories={categories} onRetry={products.reload} />
      <OffersSection status={offers.status} offers={offers.data ?? []} categories={categories} onRetry={offers.reload} />
      <StoresSection status={storesState.status} stores={stores} onRetry={storesState.reload} />
      <TestimonialsSection />
      <ContactForm stores={stores} />
    </>
  );
}
