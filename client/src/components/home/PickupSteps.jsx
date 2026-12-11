import { MapPin, PackageCheck, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePickupStore } from '../../hooks/usePickupStore';

const steps = [
  { icon: ShoppingBag, title: 'Order online', text: 'Pick your products and pay online or at the store.' },
  { icon: MapPin, title: 'Choose your store', text: 'Select the Info Shoppee store that is closest to you.' },
  { icon: PackageCheck, title: 'Collect when ready', text: 'Skip the queue. Your order is packed and waiting.' },
];

export default function PickupSteps() {
  const { selectedStore, openPicker } = usePickupStore();

  return (
    <section aria-labelledby="pickup-heading" className="bg-surface pt-4 sm:pt-6">
      <div className="container-page">
        <div className="grid gap-6 rounded-xl border border-ink/10 bg-white p-5 sm:p-7 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">Click &amp; collect</p>
            <h2 id="pickup-heading" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Order online. Pick up in store.
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink/70">
              Skip the crowd on busy days. Browse the full range, reserve your items and collect them from your chosen store.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={openPicker} className="btn-primary">
                <MapPin size={18} aria-hidden="true" />
                {selectedStore ? `Pickup: ${selectedStore.name}` : 'Choose pickup store'}
              </button>
              <Link to="/products" className="btn-outline">Shop now</Link>
            </div>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="rounded-lg bg-surface p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold">{index + 1}. {title}</p>
                <p className="mt-1 text-sm leading-5 text-ink/70">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
