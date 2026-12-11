import { useRef, useState } from 'react';
import { ExternalLink, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import { site } from '../../data/site';
import { usePickupStore } from '../../hooks/usePickupStore';
import { stockImage } from '../../data/images';
import { chunkOfferCards } from './offerCardPages';
import SectionError from '../common/SectionError';
import SectionHeading from '../common/SectionHeading';
import SampleBadge from '../common/SampleBadge';

const fallbackStoreImage = stockImage('store', 1000);

function getStoreAddress(store) {
  if (typeof store.address === 'string' && store.address.trim()) return store.address;
  if (store.address && typeof store.address === 'object') {
    return [
      store.address.line1,
      store.address.city,
      store.address.state,
      store.address.postalCode,
      store.address.country,
    ].filter(Boolean).join(', ');
  }
  return site.city;
}

export default function StoresSection({ status, stores, onRetry }) {
  const { selectedStore, selectStore } = usePickupStore();
  const [activePage, setActivePage] = useState(0);
  const touchStartX = useRef(null);
  const pages = chunkOfferCards(stores);
  const currentPage = Math.min(activePage, Math.max(pages.length - 1, 0));
  const hasMultiplePages = pages.length > 1;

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
      id="stores"
      aria-labelledby="stores-title"
      aria-roledescription={hasMultiplePages ? 'carousel' : undefined}
      className="bg-surface py-12 sm:py-16"
      onKeyDown={handleKeyDown}
    >
      <div className="container-page">
        <SectionHeading
          id="stores-title"
          title="Visit us in Lucknow"
          description="Find your nearest Info Shoppee branch, call our team, or get directions."
        />

        {status === 'error' && (
          <SectionError message="We could not load store details. Check your connection and try again." onRetry={onRetry} />
        )}

        {status === 'loading' && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4" aria-busy="true" aria-label="Loading store locations">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl bg-white">
                <div className="aspect-[16/9] animate-pulse bg-ink/10" />
                <div className="space-y-3 p-4">
                  <div className="h-5 animate-pulse rounded bg-ink/10" />
                  <div className="h-10 animate-pulse rounded bg-ink/10" />
                  <div className="h-9 animate-pulse rounded bg-ink/10" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === 'success' && stores.length === 0 && (
          <div className="rounded-2xl bg-white p-8 text-center">
            <p className="text-lg font-semibold">Store details are coming soon</p>
            <p className="mt-1 text-sm text-ink/70">Please check back for our Lucknow locations.</p>
          </div>
        )}

        {status === 'success' && stores.length > 0 && (
          <>
            <div
              id="store-card-pages"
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
                    aria-label={hasMultiplePages ? `Store locations ${pageIndex + 1} of ${pages.length}` : undefined}
                    aria-hidden={hasMultiplePages && pageIndex !== currentPage}
                    inert={hasMultiplePages && pageIndex !== currentPage}
                    className="w-full shrink-0"
                  >
                    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                      {page.map((store) => {
                        const address = getStoreAddress(store);
                        const phone = store.phone || site.phone;
                        const email = store.email || site.email;
                        const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${store.name}, ${address}`)}`;

                        return (
                          <li key={store.id}>
                            <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 border-t-[3px] border-t-brand bg-white shadow-card">
                              <img
                                src={store.imageUrl || fallbackStoreImage.url}
                                alt={store.imageAlt || `${store.name} store exterior`}
                                loading="lazy"
                                decoding="async"
                                sizes="(max-width: 767px) 50vw, 25vw"
                                className="aspect-[16/9] w-full bg-ink/5 object-cover"
                              />
                              <div className="flex flex-1 flex-col p-4 sm:p-5">
                                {!store.isConfirmed && (
                                  <div className="mb-3"><SampleBadge>Details to be confirmed</SampleBadge></div>
                                )}
                                <h3 className="text-base font-bold leading-snug text-ink sm:text-lg">{store.name}</h3>
                                <div className="mt-3 flex items-start gap-2.5 text-sm leading-relaxed text-ink/75">
                                  <MapPin size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                                  <p>{address}</p>
                                </div>

                                {(phone || email) && (
                                  <div className="mt-3 space-y-2 border-t border-ink/10 pt-3">
                                    {phone && (
                                      <a
                                        href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                                        className="flex min-h-8 items-center gap-2.5 text-sm font-semibold text-ink hover:text-brand"
                                      >
                                        <Phone size={16} className="shrink-0 text-brand" aria-hidden="true" />
                                        <span>{phone}</span>
                                      </a>
                                    )}
                                    {email && (
                                      <a
                                        href={`mailto:${email}`}
                                        className="flex min-h-8 min-w-0 items-center gap-2.5 text-sm font-medium text-ink hover:text-brand"
                                      >
                                        <Mail size={16} className="shrink-0 text-brand" aria-hidden="true" />
                                        <span className="break-all">{email}</span>
                                      </a>
                                    )}
                                  </div>
                                )}

                                <div className="mt-auto flex flex-wrap gap-2 border-t border-ink/10 pt-4">
                                  <button
                                    type="button"
                                    onClick={() => selectStore(store.id)}
                                    aria-pressed={selectedStore?.id === store.id}
                                    className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${selectedStore?.id === store.id ? 'border-brand bg-brand/10 text-brand' : 'border-ink/15 text-ink hover:border-brand hover:text-brand'}`}
                                  >
                                    {selectedStore?.id === store.id ? 'Your pickup store' : 'Use for pickup'}
                                  </button>
                                  <a
                                    href={directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                  >
                                    <Navigation size={16} aria-hidden="true" />
                                    Get directions
                                    <ExternalLink size={14} aria-hidden="true" />
                                  </a>
                                  {phone && (
                                    <a
                                      href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-ink/15 px-3 py-2 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                                    >
                                      <Phone size={16} aria-hidden="true" />
                                      Call store
                                    </a>
                                  )}
                                </div>
                              </div>
                            </article>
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
                  Showing store group {currentPage + 1} of {pages.length}
                </p>
                <div className="mt-3 flex justify-center" role="group" aria-label="Store location pages">
                  {pages.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => showPage(index)}
                      aria-label={`Show store group ${index + 1} of ${pages.length}`}
                      aria-current={index === currentPage ? 'true' : undefined}
                      aria-controls="store-card-pages"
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
