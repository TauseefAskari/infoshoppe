import { useCallback, useEffect } from 'react';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import SmartImage from '../components/common/SmartImage';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { getMyOrders } from '../services/orderService';
import { formatINR } from '../utils/money';
import { fulfilmentLabel } from '../utils/orderStatus';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export default function MyOrders() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const loadOrders = useCallback(() => getMyOrders(token), [token]);
  const ordersState = useAsync(loadOrders);
  const placedOrder = searchParams.get('placed');
  const paymentResult = searchParams.get('payment');

  useEffect(() => {
    document.title = 'My orders | Info Shoppee';
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">My orders</h1>
          <p className="mt-2 text-sm text-ink/65">Track delivery, review payment status and manage eligible orders.</p>
        </div>
        <Link to="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-deep">
          Continue shopping <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {placedOrder && <p role="status" className="mb-6 rounded-xl border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950">Your order was placed successfully. You can follow its progress below.</p>}
      {paymentResult === 'verification' && <p role="status" className="mb-6 rounded-xl border border-amber-700/20 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">Payment may have been submitted, but we could not verify it yet. Do not retry the payment; check the matching order below and contact the store if its status does not update.</p>}
      {['pending', 'failed', 'cancelled'].includes(paymentResult) && <p role="status" className="mb-6 rounded-xl border border-amber-700/20 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">Online payment was not completed. Review the matching order below before taking further action.</p>}

      {ordersState.status === 'loading' && <p className="py-12 text-center text-sm text-ink/65">Loading your orders…</p>}
      {ordersState.status === 'error' && (
        <div role="alert" className="rounded-xl border border-brand/20 bg-brand/5 p-5 text-sm text-brand-deep">
          <p>{ordersState.error.message}</p>
          <button type="button" onClick={ordersState.reload} className="mt-3 font-semibold underline underline-offset-4">Try again</button>
        </div>
      )}
      {ordersState.status === 'success' && ordersState.data.length === 0 && (
        <section className="rounded-2xl border border-ink/10 bg-surface px-6 py-14 text-center">
          <PackageCheck className="mx-auto text-ink/35" size={36} aria-hidden="true" />
          <h2 className="mt-5 text-xl font-semibold text-ink">No orders yet</h2>
          <p className="mt-2 text-sm text-ink/65">Your orders will appear here after you complete checkout.</p>
          <Link to="/products" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-deep">Explore products</Link>
        </section>
      )}
      {ordersState.status === 'success' && ordersState.data.length > 0 && (
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {ordersState.data.map((order) => (
            <li key={order.id} className="py-5 sm:py-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink/65">Placed {formatDate(order.createdAt)}</p>
                <p className="text-sm text-ink/65">
                  Total <span className="price ml-1 text-base text-ink">{formatINR(order.totalPaise)}</span>
                </p>
              </div>
              <ul className="mt-4 space-y-3">
                {(order.items ?? []).map((item, index) => (
                  <li key={`${item.sku}-${index}`} className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <SmartImage
                      src={item.image}
                      alt={item.name}
                      width={72}
                      height={72}
                      sizes="72px"
                      className="h-[72px] w-[72px] shrink-0 rounded-lg bg-surface object-contain p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words font-semibold leading-5 text-ink">{item.name}</h2>
                      <p className="mt-1 text-sm text-ink/60">Quantity: {item.quantity}</p>
                    </div>
                    <p className="price shrink-0 text-sm tabular-nums text-ink">{formatINR(item.lineTotalPaise)}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-surface px-3 py-1.5 font-semibold text-ink">{fulfilmentLabel(order.fulfilmentStatus, order.deliveryMethod)}</span>
                <span className="rounded-full bg-surface px-3 py-1.5 font-semibold capitalize text-ink/70">Payment: {String(order.paymentStatus ?? '').replaceAll('-', ' ')}</span>
                <span className="rounded-full bg-surface px-3 py-1.5 font-medium capitalize text-ink/65">{String(order.paymentMethod ?? '').toLowerCase()}</span>
              </div>
              <Link to={`/account/orders/${order.id}`} className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                Track order <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
