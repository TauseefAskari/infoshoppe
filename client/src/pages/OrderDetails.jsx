import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, PackageCheck } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import SmartImage from '../components/common/SmartImage';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../hooks/useAuth';
import { cancelMyOrder, getMyOrder, getRazorpayPayment } from '../services/orderService';
import { loadRazorpayScript, openRazorpayCheckout } from '../services/razorpayCheckout';
import { formatINR } from '../utils/money';
import { fulfilmentLabel } from '../utils/orderStatus';

function displayStatus(status) {
  return String(status ?? 'unknown').replaceAll('_', ' ').replaceAll('-', ' ');
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { token, user } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const loadOrder = useCallback(() => getMyOrder(id, token), [id, token]);
  const orderState = useAsync(loadOrder);
  const [cancelError, setCancelError] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const order = orderState.data;
  const paymentResult = searchParams.get('payment');
  const justPlaced = searchParams.get('placed') === 'true';
  const canCancel = order?.paymentMethod === 'COD'
    && order.paymentStatus === 'pending'
    && ['placed', 'confirmed', 'processing', 'ready'].includes(order.fulfilmentStatus);
  const canRetryPayment = order?.paymentMethod === 'RAZORPAY'
    && ['pending', 'failed'].includes(order.paymentStatus)
    && ['placed', 'confirmed', 'processing', 'ready'].includes(order.fulfilmentStatus)
    && Boolean(order.reservationExpiresAt);

  useEffect(() => {
    const firstItemName = order?.items?.[0]?.name;
    document.title = firstItemName ? `${firstItemName} | Info Shoppee` : 'Order details | Info Shoppee';
  }, [order]);

  async function handleCancel() {
    const confirmed = await confirm({
      title: 'Cancel this order?',
      description: 'This order will be cancelled and its reserved stock released. This action cannot be undone.',
      confirmLabel: 'Cancel order',
      cancelLabel: 'Keep order',
    });
    if (!confirmed) return;
    setCancelError('');
    setIsCancelling(true);
    try {
      await cancelMyOrder(order.id, token);
      orderState.reload();
    } catch (error) {
      setCancelError(error.message || 'We could not cancel this order. Please try again.');
    } finally {
      setIsCancelling(false);
    }
  }

  async function handleRetryPayment() {
    setPaymentError('');
    setIsRetryingPayment(true);
    try {
      const payment = await getRazorpayPayment(order.id, token);
      if (!(await loadRazorpayScript())) {
        throw new Error('Razorpay checkout could not be loaded. Check your connection and try again.');
      }

      const result = await openRazorpayCheckout(payment, order, user, order.shippingAddress, token);
      if (result === 'paid') {
        navigate(`/account/orders/${encodeURIComponent(order.id)}?placed=true`, { replace: true });
      } else {
        setSearchParams({ payment: result });
      }
      orderState.reload();
    } catch (error) {
      setPaymentError(error.message || 'We could not start online payment. Please try again.');
      orderState.reload();
    } finally {
      setIsRetryingPayment(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link to="/account/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-ink/70 hover:text-brand">
        <ArrowLeft size={16} aria-hidden="true" /> Back to my orders
      </Link>
      {orderState.status === 'loading' && <p className="py-12 text-center text-sm text-ink/65">Loading order details…</p>}
      {orderState.status === 'error' && (
        <div role="alert" className="mt-6 rounded-xl border border-brand/20 bg-brand/5 p-5 text-sm text-brand-deep">
          <p>{orderState.error.message}</p>
          <button type="button" onClick={orderState.reload} className="mt-3 font-semibold underline underline-offset-4">Try again</button>
        </div>
      )}
      {orderState.status === 'success' && order && (
        <>
          {justPlaced && order.fulfilmentStatus !== 'cancelled' && (
            <section role="status" className="mt-6 flex flex-col gap-4 rounded-2xl border border-emerald-800/20 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-800" size={24} aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-semibold text-emerald-950">Order placed successfully</h2>
                  <p className="mt-1 text-sm leading-6 text-emerald-900/80">
                    Thank you, {order.shippingAddress?.name || 'your order is confirmed'}. Your items are saved and ready to track.
                  </p>
                </div>
              </div>
              <Link to="/products" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-emerald-900/20 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-900/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800">
                Continue shopping
              </Link>
            </section>
          )}
          {order.fulfilmentStatus === 'cancelled' && order.paymentStatus === 'paid' && (
            <section role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-amber-700/20 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              <AlertCircle className="mt-0.5 shrink-0" size={19} aria-hidden="true" />
              <p>Your payment was received, but this order is cancelled. Please contact the store with the order details shown here so the team can review the payment.</p>
            </section>
          )}
          {paymentResult && paymentResult !== 'review' && order.paymentStatus !== 'paid' && (
            <section role="status" className="mt-6 rounded-xl border border-amber-700/20 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              {paymentResult === 'verification'
                ? 'We received a payment response but could not confirm it yet. Do not place another order; check this order’s payment status again shortly.'
                : paymentResult === 'failed'
                  ? 'This payment attempt was not completed. Your order is still saved, and you can retry while the stock reservation is active.'
                  : paymentResult === 'cancelled'
                    ? 'Online checkout was closed before payment finished. Your order is still saved if you want to continue.'
                    : 'Payment confirmation is pending. Your order is saved; check the status before taking further action.'}
            </section>
          )}
          <header className="mb-8 mt-5 flex flex-wrap items-start justify-between gap-5">
            <div>
              <h1 className="max-w-3xl break-words font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {order.items?.[0]?.name ?? 'Order details'}
              </h1>
              <p className="mt-2 text-sm text-ink/65">
                {order.items?.length ?? 0} {(order.items?.length ?? 0) === 1 ? 'item' : 'items'} · Placed {formatDate(order.createdAt)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold capitalize">
              <span className="rounded-full bg-surface px-3 py-1.5 text-ink">{fulfilmentLabel(order.fulfilmentStatus, order.deliveryMethod)}</span>
              <span className="rounded-full bg-surface px-3 py-1.5 text-ink/70">Payment: {displayStatus(order.paymentStatus)}</span>
            </div>
          </header>

          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-8">
              <section aria-labelledby="items-heading">
                <h2 id="items-heading" className="text-lg font-semibold text-ink">Items</h2>
                <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
                  {(order.items ?? []).map((item) => (
                    <li key={`${item.sku}-${item.name}`} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                        <SmartImage
                          src={item.image}
                          alt={item.name}
                          width={72}
                          height={72}
                          sizes="72px"
                          className="h-[72px] w-[72px] shrink-0 rounded-lg object-contain p-1"
                        />
                        <div className="min-w-0">
                          <p className="break-words font-medium text-ink">{item.name}</p>
                          <p className="mt-1 text-sm text-ink/60">Quantity: {item.quantity}</p>
                        </div>
                      </div>
                      <p className="price shrink-0 font-semibold tabular-nums">{formatINR(item.lineTotalPaise)}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="timeline-heading">
                <h2 id="timeline-heading" className="text-lg font-semibold text-ink">Order progress</h2>
                {order.statusHistory?.length ? (
                  <ol className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
                    {order.statusHistory.map((entry, index) => (
                      <li key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-3 py-3">
                        <PackageCheck className="mt-0.5 shrink-0 text-brand" size={17} aria-hidden="true" />
                        <div>
                          <p className="text-sm font-semibold text-ink">{fulfilmentLabel(entry.status, order.deliveryMethod)}</p>
                          <p className="mt-1 text-xs text-ink/60">{formatDate(entry.changedAt)}</p>
                          {entry.note && <p className="mt-1 text-sm text-ink/70">{entry.note}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : <p className="mt-3 text-sm text-ink/65">No status updates are available yet.</p>}
              </section>
            </div>

            <aside className="space-y-6 rounded-2xl border border-ink/10 bg-surface p-5 sm:p-6">
              {order.deliveryMethod === 'pickup' ? (
                <section>
                  <h2 className="text-base font-semibold text-ink">Pickup store</h2>
                  <address className="mt-2 space-y-1 text-sm not-italic leading-5 text-ink/70">
                    <p className="font-medium text-ink">{order.pickupStoreSnapshot?.name ?? 'Store pickup'}</p>
                    {order.pickupStoreSnapshot?.line1 && <p>{order.pickupStoreSnapshot.line1}</p>}
                    <p>{[order.pickupStoreSnapshot?.city, order.pickupStoreSnapshot?.state, order.pickupStoreSnapshot?.postalCode].filter(Boolean).join(', ')}</p>
                    {order.pickupStoreSnapshot?.contactNumber && <p>{order.pickupStoreSnapshot.contactNumber}</p>}
                  </address>
                  <p className="mt-3 text-sm text-ink/70">Collector: {order.shippingAddress?.name}{order.shippingAddress?.phone ? `, ${order.shippingAddress.phone}` : ''}</p>
                  <p className="mt-2 text-xs text-ink/60">Bring this order number when you collect.</p>
                </section>
              ) : (
              <section>
                <h2 className="text-base font-semibold text-ink">Delivery address</h2>
                <address className="mt-2 space-y-1 text-sm not-italic leading-5 text-ink/70">
                  <p className="font-medium text-ink">{order.shippingAddress?.name}</p>
                  <p>{order.shippingAddress?.line1}{order.shippingAddress?.line2 ? `, ${order.shippingAddress.line2}` : ''}</p>
                  <p>{[order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.postalCode].filter(Boolean).join(', ')}</p>
                  <p>{order.shippingAddress?.country}</p>
                  <p>{order.shippingAddress?.phone}</p>
                </address>
              </section>
              )}
              <section className="border-t border-ink/10 pt-5">
                <h2 className="text-base font-semibold text-ink">Payment summary</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-ink/65">Subtotal</dt><dd className="price tabular-nums">{formatINR(order.subtotalPaise)}</dd></div>
                  {order.discountPaise > 0 && <div className="flex justify-between gap-3"><dt className="text-ink/65">Discount</dt><dd className="price tabular-nums">−{formatINR(order.discountPaise)}</dd></div>}
                  <div className="flex justify-between gap-3"><dt className="text-ink/65">Delivery</dt><dd className="price tabular-nums">{formatINR(order.deliveryChargePaise)}</dd></div>
                  <div className="flex justify-between gap-3 border-t border-ink/10 pt-3 font-semibold"><dt>Total</dt><dd className="price tabular-nums">{formatINR(order.totalPaise)}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-ink/60">Method: {displayStatus(order.paymentMethod)}</p>
              </section>
              {canCancel && (
                <section className="border-t border-ink/10 pt-5">
                  <button type="button" onClick={handleCancel} disabled={isCancelling} className="w-full rounded-lg border border-ink/20 px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand disabled:cursor-wait disabled:opacity-60">
                    {isCancelling ? 'Cancelling…' : 'Cancel order'}
                  </button>
                  <p className="mt-2 text-xs leading-5 text-ink/60">Cash-on-delivery orders can be cancelled before dispatch.</p>
                  {cancelError && <p role="alert" className="mt-3 text-sm text-brand-deep">{cancelError}</p>}
                </section>
              )}
              {canRetryPayment && (
                <section className="border-t border-ink/10 pt-5">
                  <button type="button" onClick={handleRetryPayment} disabled={isRetryingPayment} className="w-full rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60">
                    {isRetryingPayment ? 'Connecting to Razorpay…' : 'Continue online payment'}
                  </button>
                  <p className="mt-2 text-xs leading-5 text-ink/60">Complete payment before {formatDate(order.reservationExpiresAt)}. This uses the same order and does not create a duplicate.</p>
                  {paymentError && <p role="alert" className="mt-3 text-sm text-brand-deep">{paymentError}</p>}
                </section>
              )}
            </aside>
          </div>
        </>
      )}
      {confirmationDialog}
    </div>
  );
}
