import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SectionError from '../common/SectionError';
import SectionHeading from '../common/SectionHeading';
import { chunkOfferCards, OFFERS_PER_PAGE } from './offerCardPages';

export default function OffersSection({ status, offers, categories, onRetry }) {
  const [activePage, setActivePage] = useState(0);
  const cardOffers = offers.filter((offer) => offer.imageUrl && offer.categorySlug);
  const pages = chunkOfferCards(cardOffers);
  const currentPage = Math.min(activePage, Math.max(pages.length - 1, 0));
  const hasMultiplePages = pages.length > 1;
  const touchStartX = useRef(null);

  function showPage(index) {
    if (!pages.length) return;
    setActivePage((index + pages.length) % pages.length);
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < 48 || !hasMultiplePages) return;
    event.preventDefault();
    showPage(currentPage + (distance < 0 ? 1 : -1));
  }

  function handleKeyDown(event) {
    if (!hasMultiplePages) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showPage(currentPage - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showPage(currentPage + 1);
    }
  }

  return (
    <section
      id="offers"
      aria-labelledby="offers-title"
      aria-roledescription={hasMultiplePages ? 'carousel' : undefined}
      className="bg-surface py-12 sm:py-16"
      onKeyDown={handleKeyDown}
    >
      <div className="container-page">
        <SectionHeading
          id="offers-title"
          title="Current offers"
          description="The discount is confirmed again when you check out."
        />

        {status === 'error' && (
          <SectionError message="We could not load offers. Check your connection and try again." onRetry={onRetry} />
        )}

        {status === 'loading' && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4" aria-busy="true" aria-label="Loading offers">
            {Array.from({ length: OFFERS_PER_PAGE }, (_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-white" />
            ))}
          </div>
        )}

        {status === 'success' && cardOffers.length === 0 && (
          <div className="rounded-xl bg-white p-8 text-center">
            <p className="text-lg font-semibold">No offers right now</p>
            <p className="mt-1 text-sm text-ink/75">New offers appear here as soon as they start.</p>
          </div>
        )}

        {status === 'success' && cardOffers.length > 0 && (
          <>
            <div
              id="current-offer-card-pages"
              className="overflow-hidden touch-pan-y"
              onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="flex w-full transition-transform duration-500 ease-out motion-reduce:transition-none"
                style={{ transform: `translateX(-${currentPage * 100}%)` }}
              >
                {pages.map((page, pageIndex) => (
                  <div
                    key={pageIndex}
                    role={hasMultiplePages ? 'group' : undefined}
                    aria-roledescription={hasMultiplePages ? 'slide' : undefined}
                    aria-label={hasMultiplePages ? `Offer cards ${pageIndex + 1} of ${pages.length}` : undefined}
                    aria-hidden={hasMultiplePages && pageIndex !== currentPage}
                    inert={hasMultiplePages && pageIndex !== currentPage}
                    className="w-full shrink-0"
                  >
                    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                      {page.map((offer) => {
                        const categoryName = categories.find((category) => category.slug === offer.categorySlug)?.name;
                        return (
                          <li key={offer.id}>
                            <Link
                              to={`/products?category=${encodeURIComponent(offer.categorySlug)}`}
                              aria-label={`Shop ${categoryName || offer.title} offers`}
                              className="group block overflow-hidden rounded-xl bg-white shadow-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                              <img
                                src={offer.imageUrl}
                                alt={offer.imageAlt}
                                loading="lazy"
                                decoding="async"
                                sizes="(max-width: 767px) 50vw, 25vw"
                                className="aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {hasMultiplePages && (
              <>
                <p className="sr-only" aria-live="polite">
                  Showing offer card group {currentPage + 1} of {pages.length}
                </p>
                <div className="mt-3 flex justify-center" role="group" aria-label="Offer card pages">
                  {pages.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => showPage(index)}
                      aria-label={`Show offer card group ${index + 1} of ${pages.length}`}
                      aria-current={index === currentPage ? 'true' : undefined}
                      aria-controls="current-offer-card-pages"
                      className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2.5 rounded-full transition-all ${
                          index === currentPage ? 'w-7 bg-brand' : 'w-2.5 bg-ink/25 hover:bg-ink/45'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
