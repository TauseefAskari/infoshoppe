import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { downloadReport, getReport } from '../../services/adminService';
import { formatINR } from '../../utils/money';
import { AdminButton, AdminError, AdminLoading, AdminPage, AdminPanel, adminFieldClass } from '../../components/admin/AdminUI';

function initialRange() {
  const end = new Date();
  const start = new Date(end.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

function toApiRange(range) {
  const from = new Date(`${range.from}T00:00:00`);
  const to = new Date(`${range.to}T23:59:59.999`);
  return { from: from.toISOString(), to: to.toISOString() };
}

const reportOptions = [
  ['sales', 'Sales'],
  ['orders', 'Orders'],
  ['products', 'Products'],
  ['inventory', 'Inventory'],
];

export default function AdminReports() {
  const { token } = useAuth();
  const [report, setReport] = useState('sales');
  const [dateRange, setDateRange] = useState(initialRange);
  const [appliedRange, setAppliedRange] = useState(initialRange);
  const [error, setError] = useState('');
  const [downloadError, setDownloadError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const reportRange = report === 'inventory' ? {} : toApiRange(appliedRange);
  const from = reportRange.from;
  const to = reportRange.to;
  const params = report === 'inventory' ? {} : { from, to };
  const loadReport = useCallback(
    () => getReport(report, report === 'inventory' ? {} : { from, to }, token),
    [report, from, to, token],
  );
  const reportState = useAsync(loadReport);

  async function handleDownload() {
    setDownloadError('');
    setDownloading(true);
    try {
      await downloadReport(report, params, token);
    } catch (requestError) {
      setDownloadError(requestError.message || 'The report could not be downloaded.');
    } finally {
      setDownloading(false);
    }
  }

  function applyRange(event) {
    event.preventDefault();
    const from = new Date(`${dateRange.from}T00:00:00`);
    const to = new Date(`${dateRange.to}T23:59:59.999`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      setError('Choose a valid date range.');
      return;
    }
    setError('');
    setAppliedRange(dateRange);
  }

  const rows = reportState.data ?? [];
  return (
    <AdminPage title="Reports" description="Review sales, order, product and stock summaries. Date ranges apply to sales, orders and products.">
      <AdminPanel>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-medium text-ink">Report<select className={adminFieldClass} value={report} onChange={(event) => setReport(event.target.value)}>{reportOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            {report !== 'inventory' && (
              <form onSubmit={applyRange} className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-medium text-ink">From<input className={adminFieldClass} type="date" required value={dateRange.from} onChange={(event) => setDateRange({ ...dateRange, from: event.target.value })} /></label>
                <label className="text-sm font-medium text-ink">To<input className={adminFieldClass} type="date" required value={dateRange.to} onChange={(event) => setDateRange({ ...dateRange, to: event.target.value })} /></label>
                <AdminButton type="submit">Run report</AdminButton>
              </form>
            )}
          </div>
          <AdminButton type="button" onClick={handleDownload} disabled={downloading} className="gap-2">
            <Download size={16} aria-hidden="true" /> {downloading ? 'Preparing…' : 'Download CSV'}
          </AdminButton>
        </div>
      </AdminPanel>
      {error && <AdminError error={error} />}
      {downloadError && <AdminError error={downloadError} />}
      <AdminPanel title={`${reportOptions.find(([value]) => value === report)?.[1]} report`}>
        {reportState.status === 'loading' && <AdminLoading />}
        {reportState.status === 'error' && <AdminError error={reportState.error} onRetry={reportState.reload} />}
        {reportState.status === 'success' && rows.length === 0 && <p className="py-6 text-sm text-ink/60">No records were found for this report and date range.</p>}
        {reportState.status === 'success' && rows.length > 0 && (
          <div className="overflow-x-auto">
            {report === 'sales' && <table className="w-full min-w-[480px] text-left text-sm"><thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Date</th><th className="pr-4">Paid orders</th><th className="py-3">Revenue</th></tr></thead><tbody className="divide-y divide-ink/5">{rows.map((row) => <tr key={row._id}><td className="py-3 pr-4">{row._id}</td><td className="pr-4 tabular-nums">{row.orders}</td><td className="price py-3 tabular-nums">{formatINR(row.revenuePaise)}</td></tr>)}</tbody></table>}
            {report === 'orders' && <table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Fulfilment</th><th className="pr-4">Payment method</th><th className="pr-4">Payment status</th><th className="pr-4">Orders</th><th className="py-3">Total</th></tr></thead><tbody className="divide-y divide-ink/5">{rows.map((row, index) => <tr key={`${row._id.fulfilmentStatus}-${row._id.paymentMethod}-${row._id.paymentStatus}-${index}`}><td className="py-3 pr-4 capitalize">{row._id.fulfilmentStatus}</td><td className="pr-4">{row._id.paymentMethod}</td><td className="pr-4 capitalize">{row._id.paymentStatus}</td><td className="pr-4 tabular-nums">{row.count}</td><td className="price py-3 tabular-nums">{formatINR(row.totalPaise)}</td></tr>)}</tbody></table>}
            {report === 'products' && <table className="w-full min-w-[600px] text-left text-sm"><thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Product</th><th className="pr-4">SKU</th><th className="pr-4">Units sold</th><th className="py-3">Revenue</th></tr></thead><tbody className="divide-y divide-ink/5">{rows.map((row) => <tr key={row._id}><td className="py-3 pr-4 font-medium">{row.name}</td><td className="pr-4">{row.SKU}</td><td className="pr-4 tabular-nums">{row.unitsSold}</td><td className="price py-3 tabular-nums">{formatINR(row.revenuePaise)}</td></tr>)}</tbody></table>}
            {report === 'inventory' && <table className="w-full min-w-[620px] text-left text-sm"><thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Product</th><th className="pr-4">SKU</th><th className="pr-4">Total</th><th className="pr-4">Reserved</th><th className="pr-4">Available</th><th className="py-3">Alert at</th></tr></thead><tbody className="divide-y divide-ink/5">{rows.map((row) => <tr key={row._id}><td className="py-3 pr-4 font-medium">{row.product?.name ?? 'Product unavailable'}</td><td className="pr-4">{row.product?.SKU ?? '—'}</td><td className="pr-4 tabular-nums">{row.totalStock}</td><td className="pr-4 tabular-nums">{row.reservedStock}</td><td className="pr-4 tabular-nums">{Math.max(0, row.totalStock - row.reservedStock)}</td><td className="py-3 tabular-nums">{row.lowStockThreshold}</td></tr>)}</tbody></table>}
          </div>
        )}
      </AdminPanel>
    </AdminPage>
  );
}
