import { useEffect, useRef } from 'react';
import { Check, Clock, MapPin, Phone, X } from 'lucide-react';
import { site } from '../../data/site';
import { usePickupStore } from '../../hooks/usePickupStore';

export default function StorePickerDialog() {
  const { stores, selectedStore, selectStore, isPickerOpen, closePicker } = usePickupStore();
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isPickerOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closePicker();
    };
    const previousOverflow = document.body.style.overflow;
    document.addEventListener('keydown', closeOnEscape);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [isPickerOpen, closePicker]);

  if (!isPickerOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close store picker"
        onClick={closePicker}
        className="absolute inset-0 bg-ink/50 motion-safe:animate-fade-in"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-picker-title"
        className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-lift sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink/10 p-5">
          <div>
            <h2 id="store-picker-title" className="text-lg font-semibold text-ink">Choose your pickup store</h2>
            <p className="mt-1 text-sm text-ink/65">Order online and collect from the store that suits you. No delivery charge.</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={closePicker}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink/70 hover:bg-surface hover:text-brand"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-3 overflow-y-auto p-5">
          {stores.length === 0 && (
            <li className="rounded-xl border border-ink/10 bg-surface p-4 text-sm text-ink/70">
              Store locations are not available right now. Please try again shortly.
            </li>
          )}
          {stores.map((store) => {
            const isSelected = selectedStore?.id === store.id;
            return (
              <li key={store.id}>
                <button
                  type="button"
                  onClick={() => selectStore(store.id)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border p-4 text-left transition ${isSelected ? 'border-brand bg-brand/5' : 'border-ink/15 hover:border-ink/35'}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-semibold text-ink">{store.name}</span>
                    {isSelected && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-brand">
                        <Check size={14} aria-hidden="true" /> Selected
                      </span>
                    )}
                  </span>
                  {store.address && (
                    <span className="mt-2 flex gap-2 text-sm text-ink/70">
                      <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                      {store.address}
                    </span>
                  )}
                  {store.phone && (
                    <span className="mt-1 flex gap-2 text-sm text-ink/70">
                      <Phone size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                      {store.phone}
                    </span>
                  )}
                  <span className="mt-1 flex gap-2 text-sm text-ink/70">
                    <Clock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    {store.hours || site.hours}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
