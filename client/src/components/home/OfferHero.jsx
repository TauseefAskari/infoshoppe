import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import SectionError from '../common/SectionError';

const ROTATION_INTERVAL = 5000;

export default function OfferHero({ status, slides, onRetry }) {
  const carouselRef = useRef(null);
  const touchStartX = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const slideCount = slides.length;
  const currentIndex = slideCount ? activeIndex % slideCount : 0;
  const currentSlide = slides[currentIndex];
  const isRotationPaused =
    isInteracting || !isInView || !isDocumentVisible || prefersReducedMotion;

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mediaQuery) return undefined;

    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener?.('change', updatePreference);
    return () => mediaQuery.removeEventListener?.('change', updatePreference);
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), {
      threshold: 0.1,
    });
    observer.observe(carousel);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateVisibility = () => setIsDocumentVisible(document.visibilityState === 'visible');
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    if (slideCount < 2 || isRotationPaused) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slideCount);
    }, ROTATION_INTERVAL);
    return () => window.clearInterval(timer);
  }, [slideCount, isRotationPaused]);

  if (status === 'error') {
    return (
      <section className="w-full px-4 py-4 sm:px-6 lg:px-8" aria-label="Featured offers">
        <SectionError
          message="We could not load featured offers. Check your connection and try again."
          onRetry={onRetry}
        />
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section className="w-full bg-surface pt-4 sm:pt-6" aria-label="Featured offers" aria-busy="true">
        <div className="container-page">
          <div className="h-[200px] animate-pulse rounded-xl bg-white sm:h-[300px] lg:h-[400px]" />
        </div>
      </section>
    );
  }

  if (!currentSlide) return null;

  function showSlide(index) {
    setActiveIndex((index + slideCount) % slideCount);
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < 48 || slideCount < 2) return;
    showSlide(currentIndex + (distance < 0 ? 1 : -1));
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentIndex + 1);
    }
  }

  return (
    <section
      ref={carouselRef}
      aria-label="Featured offers"
      aria-roledescription="carousel"
      className="w-full bg-surface pt-4 sm:pt-6"
      onPointerEnter={() => setIsInteracting(true)}
      onPointerLeave={() => setIsInteracting(false)}
      onFocusCapture={() => setIsInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsInteracting(false);
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
      onTouchEnd={handleTouchEnd}
    >
      <div className="container-page">
      <div className="group relative w-full overflow-hidden rounded-xl bg-white shadow-card">
        <Link
          key={currentSlide.id}
          id="offer-hero-slide"
          to={currentSlide.href || `/products/${encodeURIComponent(currentSlide.product.slug)}`}
          aria-label={`Shop ${currentSlide.product.name}, offer ${currentIndex + 1} of ${slideCount}`}
          aria-live={isRotationPaused ? 'polite' : 'off'}
          aria-roledescription="slide"
          className="block h-[200px] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-brand sm:h-[300px] lg:h-[400px]"
        >
          <img
            src={currentSlide.imageUrl}
            alt={currentSlide.imageAlt}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
            sizes="(min-width: 1280px) 1216px, 100vw"
            fetchPriority={currentIndex === 0 ? 'high' : 'auto'}
          />
        </Link>

        {slideCount > 1 && (
          <>
            <button
              type="button"
              onClick={() => showSlide(currentIndex - 1)}
              className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-md transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:left-4 sm:h-12 sm:w-12"
              aria-label="Previous offer"
              aria-controls="offer-hero-slide"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => showSlide(currentIndex + 1)}
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-md transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:right-4 sm:h-12 sm:w-12"
              aria-label="Next offer"
              aria-controls="offer-hero-slide"
            >
              <ChevronRight size={22} aria-hidden="true" />
            </button>
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-2 sm:bottom-4">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => showSlide(index)}
                  aria-label={`Show offer ${index + 1}`}
                  aria-current={index === currentIndex ? 'true' : undefined}
                  className={`h-2.5 rounded-full border border-white shadow-sm transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    index === currentIndex ? 'w-7 bg-white' : 'w-2.5 bg-white/60 hover:bg-white/90'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      </div>
    </section>
  );
}
