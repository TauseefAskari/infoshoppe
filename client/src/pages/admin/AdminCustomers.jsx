import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { getCustomer, listCustomers, setCustomerActive } from '../../services/adminService';
import { formatINR } from '../../utils/money';
import { AdminError, AdminLoading, AdminPage, AdminPanel } from '../../components/admin/AdminUI';

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export default function AdminCustomers() {
  const { id } = useParams();
  const { token } = useAuth();
  const { confirm, confirmationDialog } = useConfirmDialog();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingId, setSavingId] = useState('');
  const loadCustomers = useCallback(
    () => id ? getCustomer(id, token) : listCustomers(search, token),
    [id, search, token],
  );
  const customerState = useAsync(loadCustomers);

  async function toggleActive(customer) {
    const nextActive = !customer.isActive;
    if (!nextActive) {
      const confirmed = await confirm({
        title: 'Suspend this customer account?',
        description: `${customer.name} will no longer be able to sign in until the account is reactivated.`,
        confirmLabel: 'Suspend account',
        cancelLabel: 'Keep active',
      });
      if (!confirmed) return;
    }
    setActionError('');
    setNotice('');
    setSavingId(String(customer._id));
    try {
      await setCustomerActive(customer._id, nextActive, token);
      setNotice(`${customer.name}'s account is ${nextActive ? 'active' : 'suspended'}.`);
      customerState.reload();
    } catch (error) {
      setActionError(error.message || 'The customer status could not be updated.');
    } finally {
      setSavingId('');
    }
  }

  if (id) {
    const detail = customerState.data;
    return (
      <AdminPage title="Customer details" description="Review account information and order history.">
        <Link to="/admin/customers" className="text-sm font-semibold text-brand hover:underline">Back to customers</Link>
        {confirmationDialog}
        {actionError && <AdminError error={actionError} />}
        {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
        {customerState.status === 'loading' && <AdminLoading />}
        {customerState.status === 'error' && <AdminError error={customerState.error} onRetry={customerState.reload} />}
        {customerState.status === 'success' && detail && (
          <>
            <AdminPanel title={detail.customer.name}>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-ink/55">Email</dt><dd className="mt-1 font-medium">{detail.customer.email}</dd></div>
                <div><dt className="text-ink/55">Phone</dt><dd className="mt-1 font-medium">{detail.customer.phone || 'Not provided'}</dd></div>
                <div><dt className="text-ink/55">Joined</dt><dd className="mt-1 font-medium">{formatDate(detail.customer.createdAt)}</dd></div>
                <div><dt className="text-ink/55">Account status</dt><dd className="mt-1 font-medium">{detail.customer.isActive ? 'Active' : 'Suspended'}</dd></div>
              </dl>
              <button type="button" disabled={savingId === String(detail.customer._id)} onClick={() => toggleActive(detail.customer)} className="mt-5 min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:border-brand hover:text-brand disabled:opacity-50">
                {savingId === String(detail.customer._id) ? 'Saving…' : detail.customer.isActive ? 'Suspend account' : 'Reactivate account'}
              </button>
            </AdminPanel>
            {detail.customer.addresses?.length > 0 && (
              <AdminPanel title="Saved addresses">
                <ul className="grid gap-4 md:grid-cols-2">
                  {detail.customer.addresses.map((address) => (
                    <li key={address._id} className="rounded-lg border border-ink/10 p-4 text-sm leading-6">
                      <p className="font-semibold">{address.name}{address.isDefault ? ' · Default' : ''}</p>
                      <p className="text-ink/70">{address.line1}{address.line2 ? `, ${address.line2}` : ''}</p>
                      <p className="text-ink/70">{[address.city, address.state, address.postalCode].filter(Boolean).join(', ')}</p>
                      <p className="text-ink/70">{address.phone}</p>
                    </li>
                  ))}
                </ul>
              </AdminPanel>
            )}
            <AdminPanel title={`Order history (${detail.orders.length})`}>
              {detail.orders.length === 0 ? <p className="text-sm text-ink/60">This customer has not placed an order.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Order</th><th className="pr-4">Placed</th><th className="pr-4">Status</th><th className="py-3">Total</th></tr></thead>
                    <tbody className="divide-y divide-ink/5">
                      {detail.orders.map((order) => <tr key={order._id}><td className="py-3 pr-4 font-medium">{order.orderNumber}</td><td className="pr-4">{formatDate(order.createdAt)}</td><td className="pr-4 capitalize">{order.fulfilmentStatus}</td><td className="price py-3 tabular-nums">{formatINR(order.totalPaise)}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminPanel>
          </>
        )}
      </AdminPage>
    );
  }

  return (
    <AdminPage title="Customers" description="Search customer accounts and suspend or restore access when needed.">
      {confirmationDialog}
      {actionError && <AdminError error={actionError} />}
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      <AdminPanel title="Customer accounts">
        <form onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); }} className="mb-4 flex flex-wrap gap-2">
          <label htmlFor="customer-search" className="sr-only">Search customers</label>
          <input id="customer-search" className="mt-0 min-w-[220px] max-w-md flex-1 rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" placeholder="Search name or email" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button type="submit" className="min-h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-deep">Search</button>
        </form>
        {customerState.status === 'loading' && <AdminLoading />}
        {customerState.status === 'error' && <AdminError error={customerState.error} onRetry={customerState.reload} />}
        {customerState.status === 'success' && customerState.data.length === 0 && <p className="py-6 text-sm text-ink/60">No customer accounts match this search.</p>}
        {customerState.status === 'success' && customerState.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Customer</th><th className="pr-4">Phone</th><th className="pr-4">Joined</th><th className="pr-4">Status</th><th className="py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {customerState.data.map((customer) => (
                  <tr key={customer._id}>
                    <td className="py-3 pr-4"><span className="block font-medium">{customer.name}</span><span className="text-xs text-ink/55">{customer.email}</span></td>
                    <td className="pr-4">{customer.phone || '—'}</td>
                    <td className="pr-4">{formatDate(customer.createdAt)}</td>
                    <td className="pr-4">{customer.isActive ? 'Active' : 'Suspended'}</td>
                    <td className="py-3"><div className="flex gap-3">
                      <Link to={`/admin/customers/${customer._id}`} className="font-semibold text-brand hover:underline">View</Link>
                      <button type="button" disabled={savingId === String(customer._id)} onClick={() => toggleActive(customer)} className="font-semibold text-ink/65 hover:text-brand disabled:opacity-50">{customer.isActive ? 'Suspend' : 'Reactivate'}</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-ink/55">Showing up to 200 customer accounts.</p>
          </div>
        )}
      </AdminPanel>
    </AdminPage>
  );
}
