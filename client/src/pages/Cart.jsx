import { useEffect } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import SmartImage from '../components/common/SmartImage';
import { useCart } from '../hooks/useCart';
import { formatINR } from '../utils/money';

export default function Cart() {
  const { items, itemCount, subtotalPaise, setQuantity, removeItem } = useCart();

  useEffect(() => {
    document.title = 'Your cart | Info Shoppee';
  }, []);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Your cart</h1>
          <p className="mt-2 text-sm text-ink/65">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} ready for checkout
          </p>
        </div>
        <Link to="/products" className="text-sm font-semibold text-brand underline underline-offset-4 hover:text-brand-deep">
          Continue shopping
        </Link>
      </header>

      {items.length === 0 ? (
        <section className="rounded-2xl border border-ink/10 bg-white px-6 py-16 text-center">
          <ShoppingBag className="mx-auto text-ink/35" size={36} aria-hidden="true" />
          <h2 className="mt-5 text-xl font-semibold text-ink">Your cart is waiting for something good</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink/65">
            Browse laptops, components and accessories, then come back here to check out.
          </p>
          <Link to="/products" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            Browse products <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {items.map((item) => (
              <li key={item.id} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:gap-6">
                <Link
                  to={`/products/${item.slug}`}
                  aria-label={`View ${item.name}`}
                  className="block h-24 overflow-hidden rounded-xl bg-surface sm:h-28"
                >
                  <SmartImage src={item.image?.url} alt={item.image?.alt ?? item.name} className="h-full w-full object-contain p-2" />
                </Link>
                <div className="min-w-0">
                  <Link to={`/products/${item.slug}`} className="font-semibold leading-6 text-ink hover:text-brand">
                    {item.name}
                  </Link>
                  <p className="price mt-1 text-sm text-ink/70">{formatINR(item.unitPricePaise)} each</p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="inline-flex items-center rounded-lg border border-ink/15">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        disabled={item.quantity <= 1}
                        onClick={() => setQuantity(item.id, item.quantity - 1)}
                        className="grid h-9 w-9 place-items-center text-ink hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus size={15} aria-hidden="true" />
                      </button>
                      <span className="min-w-9 text-center text-sm tabular-nums" aria-label="Quantity">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        disabled={item.quantity >= item.maxQuantity}
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                        className="grid h-9 w-9 place-items-center text-ink hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 underline-offset-4 hover:text-brand hover:underline"
                    >
                      <Trash2 size={15} aria-hidden="true" /> Remove
                    </button>
                  </div>
                </div>
                <p className="price col-start-2 text-right text-base font-semibold tabular-nums text-ink sm:col-start-auto">
                  {formatINR(item.quantity * item.unitPricePaise)}
                </p>
              </li>
            ))}
          </ul>

          <aside className="rounded-2xl border border-ink/10 bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ink">Order summary</h2>
            <div className="mt-5 flex items-center justify-between gap-4 text-sm">
              <span className="text-ink/70">Estimated subtotal</span>
              <span className="price font-semibold tabular-nums">{formatINR(subtotalPaise)}</span>
            </div>
            <p className="mt-3 text-xs leading-5 text-ink/60">
              Final price, available stock, delivery charges and eligible offers are confirmed by the server at checkout.
            </p>
            <Link to="/checkout" className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              Continue to checkout <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <p className="mt-4 text-center text-xs text-ink/55">Secure checkout · Cash on delivery available</p>
          </aside>
        </div>
      )}
    </div>
  );
}
