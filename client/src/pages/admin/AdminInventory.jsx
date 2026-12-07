import { useCallback, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { adjustInventory, getInventoryData } from '../../services/adminService';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

function getId(value) {
  return String(value?._id ?? value?.id ?? value ?? '');
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export default function AdminInventory() {
  const { token } = useAuth();
  const [selected, setSelected] = useState(null);
  const [change, setChange] = useState('');
  const [reason, setReason] = useState('');
  const [threshold, setThreshold] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const loadInventory = useCallback(() => getInventoryData(token), [token]);
  const inventoryState = useAsync(loadInventory);

  async function handleSubmit(event) {
    event.preventDefault();
    const changeValue = Number(change);
    if (!Number.isInteger(changeValue) || changeValue === 0) {
      setError('Enter a non-zero whole-number stock adjustment.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const input = {
        change: changeValue,
        reason: reason.trim(),
        ...(threshold === '' ? {} : { lowStockThreshold: Number(threshold) }),
      };
      await adjustInventory(getId(selected.product), input, token);
      setNotice(`Stock updated for ${selected.product.name}.`);
      setSelected(null);
      setChange('');
      setReason('');
      setThreshold('');
      inventoryState.reload();
    } catch (requestError) {
      setError(requestError.message || 'Stock could not be adjusted.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminPage title="Inventory" description="Adjust on-hand stock with an auditable reason. Reserved units cannot be removed.">
      {notice && <p role="status" className="rounded-lg border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">{notice}</p>}
      {error && <AdminError error={error} />}
      {selected && (
        <AdminPanel title={`Adjust stock · ${selected.product.name}`}>
          <p className="mb-4 text-sm text-ink/65">
            Current: {selected.totalStock} total · {selected.reservedStock} reserved · {Math.max(0, selected.totalStock - selected.reservedStock)} available
          </p>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-ink">Change in quantity<input className={adminFieldClass} type="number" step="1" required value={change} onChange={(event) => setChange(event.target.value)} placeholder="e.g. 12 or -2" /></label>
            <label className="text-sm font-medium text-ink">Low-stock alert threshold<input className={adminFieldClass} type="number" min="0" step="1" value={threshold} onChange={(event) => setThreshold(event.target.value)} placeholder={`Keep current (${selected.lowStockThreshold})`} /></label>
            <label className="text-sm font-medium text-ink sm:col-span-2">Reason for adjustment<textarea className={adminFieldClass} required minLength="3" maxLength="500" rows="2" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Receiving note, stock count correction, or other reason" /></label>
            <div className="flex gap-3 sm:col-span-2">
              <AdminButton type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save adjustment'}</AdminButton>
              <button type="button" onClick={() => { setSelected(null); setError(''); }} className="min-h-10 rounded-lg border border-ink/15 px-4 text-sm font-semibold text-ink hover:bg-surface">Cancel</button>
            </div>
          </form>
        </AdminPanel>
      )}
      <AdminPanel title="Stock by product">
        {inventoryState.status === 'loading' && <AdminLoading />}
        {inventoryState.status === 'error' && <AdminError error={inventoryState.error} onRetry={inventoryState.reload} />}
        {inventoryState.status === 'success' && inventoryState.data.inventory.length === 0 && <p className="text-sm text-ink/60">Inventory records will appear when products are created.</p>}
        {inventoryState.status === 'success' && inventoryState.data.inventory.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Product</th><th className="pr-4">SKU</th><th className="pr-4">Total</th><th className="pr-4">Reserved</th><th className="pr-4">Available</th><th className="pr-4">Alert at</th><th className="py-3">Action</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {inventoryState.data.inventory.map((item) => (
                  <tr key={getId(item.product)}>
                    <td className="py-3 pr-4 font-medium">{item.product?.name ?? 'Unknown product'}</td>
                    <td className="pr-4">{item.product?.SKU ?? '—'}</td>
                    <td className="pr-4 tabular-nums">{item.totalStock}</td>
                    <td className="pr-4 tabular-nums">{item.reservedStock}</td>
                    <td className="pr-4 tabular-nums">{Math.max(0, item.totalStock - item.reservedStock)}</td>
                    <td className="pr-4 tabular-nums">{item.lowStockThreshold}</td>
                    <td className="py-3"><button type="button" onClick={() => { setSelected(item); setError(''); setNotice(''); }} className="font-semibold text-brand hover:underline">Adjust</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>

      <AdminPanel title="Recent stock movements">
        {inventoryState.status === 'success' && inventoryState.data.movements.length === 0 && <p className="text-sm text-ink/60">No stock adjustments have been recorded.</p>}
        {inventoryState.status === 'success' && inventoryState.data.movements.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">When</th><th className="pr-4">Product</th><th className="pr-4">Change</th><th className="pr-4">Reason</th><th className="py-3">Admin</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {inventoryState.data.movements.map((movement) => (
                  <tr key={movement._id}>
                    <td className="py-3 pr-4 whitespace-nowrap">{formatDate(movement.createdAt)}</td>
                    <td className="pr-4">{movement.product?.name ?? 'Product unavailable'}</td>
                    <td className="pr-4 tabular-nums">{movement.changedQuantity > 0 ? `+${movement.changedQuantity}` : movement.changedQuantity}</td>
                    <td className="max-w-[260px] pr-4">{movement.reason}</td>
                    <td className="py-3">{movement.admin?.name ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
    </AdminPage>
  );
}
