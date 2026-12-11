import { Banknote, PackageSearch, ShieldCheck, Store } from 'lucide-react';

const points = [
  { icon: Banknote, title: 'Cash on delivery', text: 'Pay when your order arrives.' },
  { icon: ShieldCheck, title: 'Secure online payment', text: 'Pay online through Razorpay.' },
  { icon: PackageSearch, title: 'Track your order', text: 'See each status from placed to delivered.' },
  { icon: Store, title: 'Free store pickup', text: 'Order online, collect from the store you choose.' },
];

export default function TrustStrip() {
  return (
    <section aria-label="Why shop with Info Shoppee" className="bg-surface pt-4 sm:pt-6">
      <div className="container-page">
        <ul className="grid grid-cols-1 gap-x-8 gap-y-5 rounded-xl border border-ink/10 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        {points.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-semibold">{title}</p>
              <p className="mt-0.5 text-sm text-ink/75">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}
