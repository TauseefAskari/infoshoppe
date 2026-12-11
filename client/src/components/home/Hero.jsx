import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { site } from '../../data/site';
import { stockImage } from '../../data/images';
import SmartImage from '../common/SmartImage';

const ROTATION_INTERVAL = 6500;

const slides = [
  {
    label: 'All electronics',
    image: stockImage('hero', 1200),
    title: site.tagline,
    description:
      'Laptops, desktops, components, monitors, printers and networking gear. Order online, pay securely or choose cash on delivery.',
    action: 'Explore electronics',
    href: '/products',
  },
  {
    label: 'Laptops',
    image: stockImage('laptops', 1200),
    title: 'Find a laptop for your next big idea.',
    description: 'Browse laptops for work, study, creativity and home.',
    action: 'Shop laptops',
    href: '/products?category=laptops',
  },
  {
    label: 'Desktops',
    image: stockImage('desktops', 1200),
    title: 'Make your desktop your own.',
    description: 'Explore desktop systems for work, play and home setups.',
    action: 'Shop desktops',
    href: '/products?category=desktops',
  },
  {
    label: 'Components',
    image: stockImage('components', 1200),
    title: 'Upgrade from the inside out.',
    description: 'Find components to build or upgrade your PC.',
    action: 'Shop components',
    href: '/products?category=components',
  },
  {
    label: 'Monitors',
    image: stockImage('monitors', 1200),
    title: 'Make room for a better view.',
    description: 'Browse monitors for work, study, entertainment and gaming.',
    action: 'Shop monitors',
    href: '/products?category=monitors',
  },
];

export default function Hero() {
  const carouselRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPointerOver, setIsPointerOver] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const activeSlide = slides[activeIndex];
  const isRotationPaused =
    isManuallyPaused ||
    isPointerOver ||
    !isInView ||
    !isDocumentVisible ||
    prefersReducedMotion;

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

    const observer = new IntersectionObserver(([entry]) => {
      setIsInView(entry.isIntersecting);
    }, { threshold: 0.1 });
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
    if (isRotationPaused) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, ROTATION_INTERVAL);
    return () => window.clearInterval(timer);
  }, [activeIndex, isRotationPaused]);

  function showSlide(index) {
    setActiveIndex((index + slides.length) % slides.length);
  }

  return (
    <section
      aria-label="Featured electronics"
      aria-roledescription="carousel"
      className="bg-surface pt-4 sm:pt-6"
      onPointerEnter={() => setIsPointerOver(true)}
      onPointerLeave={() => setIsPointerOver(false)}
      ref={carouselRef}
    >
      <div className="container-page">
        <div className="on-ink overflow-hidden rounded-xl bg-ink text-white">
          <div
            key={activeIndex}
            aria-live={isRotationPaused ? 'polite' : 'off'}
            id="homepage-hero-slide"
            aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}
            aria-roledescription="slide"
            className="hero-carousel-enter grid lg:h-[440px] lg:grid-cols-[1fr_1.15fr]"
            role="group"
          >
            <div className="order-2 flex min-h-[340px] flex-col justify-center px-6 py-8 sm:min-h-[320px] sm:px-10 lg:order-1 lg:min-h-0 lg:px-12">
              <h1 className="max-w-lg text-balance text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
                {activeSlide.title}
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">{activeSlide.description}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={activeSlide.href} className="btn-primary px-6">
                  {activeSlide.action}
                </Link>
                <Link to="/#offers" className="btn-outline-light px-6">
                  Browse offers
                </Link>
              </div>
            </div>
            <div className="relative order-1 h-52 border-b-4 border-brand sm:h-80 lg:order-2 lg:h-full lg:border-b-0 lg:border-l-4">
              <SmartImage
                src={activeSlide.image.url}
                alt={activeSlide.image.alt}
                width="1200"
                height="800"
                sizes="(min-width: 1024px) 660px, 100vw"
                priority={activeIndex === 0}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-white/15 px-3 py-2 sm:px-6">
            <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto p-1" role="group" aria-label="Choose a slide">
              {slides.map((slide, index) => (
                <button
                  key={slide.label}
                  type="button"
                  onClick={() => showSlide(index)}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  aria-controls="homepage-hero-slide"
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors ${
                    index === activeIndex ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {slide.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsManuallyPaused((paused) => !paused)}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-white/25 text-white transition-colors hover:border-white hover:bg-white/10"
              aria-label={isManuallyPaused ? 'Play slideshow' : 'Pause slideshow'}
            >
              {isManuallyPaused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => showSlide(activeIndex - 1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-white/25 text-white transition-colors hover:border-white hover:bg-white/10" aria-label="Previous slide" aria-controls="homepage-hero-slide">
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => showSlide(activeIndex + 1)} className="flex h-11 w-11 items-center justify-center rounded-md border border-white/25 text-white transition-colors hover:border-white hover:bg-white/10" aria-label="Next slide" aria-controls="homepage-hero-slide">
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
