import { useCallback, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { getAdminOrder, listAdminOrders, listAdminStores, updateAdminOrder } from '../../services/adminService';
import { fulfilmentLabel, nextFulfilmentStep, selectableStatuses } from '../../utils/orderStatus';
import { formatINR } from '../../utils/money';
import SmartImage from '../../components/common/SmartImage';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

const statuses = ['placed', 'confirmed', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'];
const views = [
  ['all', 'All orders'],
  ['pickup', 'Store pickup'],
  ['delivery', 'Home delivery'],
];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export default function AdminOrders() {
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [view, setView] = useState('all');
  const [storeFilter, setStoreFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [statusSelections, setStatusSelections] = useState({});
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingId, setSavingId] = useState('');
  const loadOrders = useCallback(
    () => listAdminOrders({
      search: submittedSearch,
      status: statusFilter,
      deliveryMethod: view === 'all' ? '' : view,
      pickupStore: view === 'pickup' ? storeFilter : '',
    }, token),
    [submittedSearch, statusFilter, view, storeFilter, token],
  );
  const ordersState = useAsync(loadOrders);
  const loadStores = useCallback(() => listAdminStores(token), [token]);
  const storesState = useAsync(loadStores);
  const loadDetails = useCallback(
    () => selectedId ? getAdminOrder(selectedId, token) : Promise.resolve(null),
    [selectedId, token],
  );
  const detailState = useAsync(loadDetails);

  async function changeStatus(order, fulfilmentStatus, paymentStatus) {
    if (fulfilmentStatus === 'cancelled') {
      const confirmed = await confirm({
        title: 'Cancel this order?',
        description: `Order ${order.orderNumber} will be cancelled and its reserved stock released.`,
        confirmLabel: 'Cancel order',
        cancelLabel: 'Keep order',
      });
      if (!confirmed) return;
    }
    setActionError('');
    setNotice('');
    setSavingId(order._id);
    try {
      await updateAdminOrder(order._id, {
        fulfilmentStatus,
        ...(paymentStatus ? { paymentStatus } : {}),
      }, token);
      setNotice(`Order ${order.orderNumber} was updated.`);
      ordersState.reload();
      if (selectedId === order._id) detailState.reload();
    } catch (error) {
      setActionError(error.message || 'The order could not be updated.');
    } finally {
      setSavingId('');
    }
  }

  return (
    <AdminPage title="Orders" description="Review order status and update fulfilment. Payment status is changed only through verified payment or COD collection.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {actionError && <AdminError error={actionError} />}
      <AdminPanel title="Order queue">
        <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Order type">
          {views.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => { setView(value); if (value !== 'pickup') setStoreFilter(''); }}
              aria-pressed={view === value}
              className={`min-h-10 rounded-lg border px-4 text-sm font-semibold transition-colors ${view === value ? 'border-brand bg-brand text-white' : 'border-ink/15 bg-white text-ink hover:border-brand hover:text-brand'}`}
            >
              {label}
            </button>
          ))}
          {view === 'pickup' && (
            <>
              <label className="sr-only" htmlFor="admin-order-store">Filter by pickup store</label>
              <select id="admin-order-store" className="min-h-10 rounded-lg border border-ink/15 bg-white px-3 text-sm" value={storeFilter} onChange={(event) => setStoreFilter(event.target.value)}>
                <option value="">All pickup stores</option>
                {(storesState.data ?? []).map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
              </select>
            </>
          )}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); setSubmittedSearch(search.trim()); }} className="mb-4 grid gap-3 sm:grid-cols-[minmax(220px,1fr)_200px_auto]">
          <label className="sr-only" htmlFor="admin-order-search">Search order number</label>
          <input id="admin-order-search" className={`${adminFieldClass} mt-0`} placeholder="Search order number" value={search} onChange={(event) => setSearch(event.target.value)} />
          <label className="sr-only" htmlFor="admin-order-status">Filter by fulfilment status</label>
          <select id="admin-order-status" className={`${adminFieldClass} mt-0`} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All fulfilment statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <AdminButton type="submit" disabled={ordersState.status === 'loading'}>
            {ordersState.status === 'loading' ? 'Searching…' : 'Search'}
          </AdminButton>
        </form>
        {ordersState.status === 'loading' && <AdminLoading />}
        {ordersState.status === 'error' && <AdminError error={ordersState.error} onRetry={ordersState.reload} />}
        {ordersState.status === 'success' && ordersState.data.length === 0 && <p className="py-6 text-sm text-ink/60">No orders match the selected filters.</p>}
        {ordersState.status === 'success' && ordersState.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Order</th><th className="pr-4">Customer</th><th className="pr-4">Total</th><th className="pr-4">Payment</th><th className="pr-4">Type</th><th className="pr-4">Fulfilment</th><th className="py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {ordersState.data.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4"><span className="block font-semibold text-ink">{order.orderNumber}</span><span className="text-xs text-ink/55">{formatDate(order.createdAt)}</span></td>
                    <td className="pr-4"><span className="block">{order.user?.name ?? 'Customer'}</span><span className="text-xs text-ink/55">{order.user?.email}</span></td>
                    <td className="price pr-4 tabular-nums">{formatINR(order.totalPaise)}</td>
                    <td className="pr-4"><span className="block capitalize">{String(order.paymentMethod).toLowerCase()}</span><span className="text-xs capitalize text-ink/55">{order.paymentStatus}</span></td>
                    <td className="pr-4">
                      {order.deliveryMethod === 'pickup' ? (
                        <><span className="block font-medium">Store pickup</span><span className="text-xs text-ink/55">{order.pickupStoreSnapshot?.name ?? 'Store not recorded'}</span></>
                      ) : <span>Home delivery</span>}
                    </td>
                    <td className="pr-4">{fulfilmentLabel(order.fulfilmentStatus, order.deliveryMethod)}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setSelectedId(order._id)} className="font-semibold text-brand hover:underline">Details</button>
                        {nextFulfilmentStep(order) && (
                          <button type="button" disabled={savingId === order._id} onClick={() => changeStatus(order, nextFulfilmentStep(order).status)} className="rounded-md bg-brand px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-deep disabled:opacity-50">
                            {nextFulfilmentStep(order).label}
                          </button>
                        )}
                        <label className="sr-only" htmlFor={`status-${order._id}`}>New fulfilment status</label>
                        <select id={`status-${order._id}`} className="rounded-md border border-ink/15 px-2 py-1.5 text-xs" value={statusSelections[order._id] ?? order.fulfilmentStatus} onChange={(event) => setStatusSelections({ ...statusSelections, [order._id]: event.target.value })}>
                          {selectableStatuses(order.deliveryMethod).map((status) => <option key={status} value={status}>{fulfilmentLabel(status, order.deliveryMethod)}</option>)}
                        </select>
                        <button type="button" disabled={savingId === order._id || (statusSelections[order._id] ?? order.fulfilmentStatus) === order.fulfilmentStatus} onClick={() => changeStatus(order, statusSelections[order._id] ?? order.fulfilmentStatus)} className="font-semibold text-ink hover:text-brand disabled:opacity-50">Update</button>
                        {order.paymentMethod === 'COD' && order.fulfilmentStatus === 'delivered' && order.paymentStatus === 'pending' && (
                          <button type="button" disabled={savingId === order._id} onClick={() => changeStatus(order, 'delivered', 'paid')} className="font-semibold text-emerald-800 hover:underline disabled:opacity-50">Mark COD paid</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>

      {selectedId && (
        <AdminPanel title="Order details">
          <button type="button" onClick={() => setSelectedId('')} className="mb-4 text-sm font-semibold text-brand hover:underline">Close details</button>
          {detailState.status === 'loading' && <AdminLoading />}
          {detailState.status === 'error' && <AdminError error={detailState.error} onRetry={detailState.reload} />}
          {detailState.status === 'success' && detailState.data && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="font-semibold">{detailState.data.orderNumber}</h3>
                <p className="mt-1 text-sm text-ink/65">{detailState.data.user?.name ?? 'Customer'} · {detailState.data.user?.email}</p>
                {detailState.data.user?.phone && <p className="mt-1 text-sm text-ink/65">{detailState.data.user.phone}</p>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-surface px-3 py-1.5 font-semibold text-ink">{fulfilmentLabel(detailState.data.fulfilmentStatus, detailState.data.deliveryMethod)}</span>
                  <span className="rounded-full bg-surface px-3 py-1.5 font-semibold capitalize text-ink/70">Payment: {detailState.data.paymentStatus}</span>
                </div>
                {detailState.data.deliveryMethod === 'pickup' && (
                  <p className="mt-4 rounded-lg bg-brand/10 px-3 py-2 text-sm font-semibold text-brand-deep">
                    Store pickup: {detailState.data.pickupStoreSnapshot?.name ?? 'store not recorded'}
                    {detailState.data.pickupStoreSnapshot?.code ? ` (${detailState.data.pickupStoreSnapshot.code})` : ''}
                  </p>
                )}
                <address className="mt-4 text-sm not-italic leading-6 text-ink/70">
                  {detailState.data.shippingAddress?.name}<br />
                  {detailState.data.deliveryMethod !== 'pickup' && (
                    <>
                      {detailState.data.shippingAddress?.line1}{detailState.data.shippingAddress?.line2 ? `, ${detailState.data.shippingAddress.line2}` : ''}<br />
                      {[detailState.data.shippingAddress?.city, detailState.data.shippingAddress?.state, detailState.data.shippingAddress?.postalCode].filter(Boolean).join(', ')}<br />
                    </>
                  )}
                  {detailState.data.shippingAddress?.phone}
                </address>
              </div>
              <div>
                <h3 className="font-semibold">Line items</h3>
                <ul className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
                  {detailState.data.items?.map((item) => (
                    <li key={`${item.sku}-${item.name}`} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <SmartImage src={item.image} alt={item.name} width={56} height={56} sizes="56px" className="h-14 w-14 shrink-0 rounded-lg object-contain p-1" />
                        <div className="min-w-0">
                          <p className="break-words font-medium text-ink">{item.name} × {item.quantity}</p>
                          <p className="mt-1 text-xs text-ink/55">SKU {item.sku}</p>
                        </div>
                      </div>
                      <span className="price shrink-0 tabular-nums">{formatINR(item.lineTotalPaise)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-right text-sm font-semibold text-ink">Order total <span className="price ml-2 tabular-nums">{formatINR(detailState.data.totalPaise)}</span></p>
              </div>
            </div>
          )}
        </AdminPanel>
      )}
      {confirmationDialog}
    </AdminPage>
  );
}
