import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { apiGet } from '../../services/api';
import { formatINR } from '../../utils/money';
import { fulfilmentLabel } from '../../utils/orderStatus';
import { AdminError, AdminLoading, AdminPage, AdminPanel } from '../../components/admin/AdminUI';

export default function AdminDashboard() {
  const { token } = useAuth();
  const loadDashboard = useCallback(async () => {
    const { data } = await apiGet('/admin/dashboard', { token });
    return data;
  }, [token]);
  const dashboardState = useAsync(loadDashboard);

  if (dashboardState.status === 'loading') {
    return <AdminPage title="Dashboard" description="Store operations at a glance."><AdminLoading>Loading dashboard…</AdminLoading></AdminPage>;
  }
  if (dashboardState.status === 'error') {
    return <AdminPage title="Dashboard" description="Store operations at a glance."><AdminError error={dashboardState.error} onRetry={dashboardState.reload} /></AdminPage>;
  }

  const data = dashboardState.data;
  const metrics = [
    ['Products', data.totalProducts],
    ['Active products', data.activeProducts],
    ['Customers', data.totalCustomers],
    ['Orders', data.totalOrders],
    ['Pickup orders to prepare', data.pickupToPrepare ?? 0],
    ['Ready for pickup', data.readyForPickup ?? 0],
    ['Pending fulfilment', data.pendingOrders],
    ['Delivered', data.completedOrders],
    ['Paid revenue', formatINR(data.paidRevenuePaise)],
    ['Low stock', data.lowStock],
    ['Out of stock', data.outOfStock],
  ];

  return (
    <AdminPage title="Dashboard" description="Store operations at a glance.">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-ink/10 bg-white p-4">
            <p className="text-sm text-ink/60">{label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">{value}</p>
          </div>
        ))}
      </div>
      <AdminPanel title="Recent orders">
        {data.recentOrders.length === 0 ? <p className="text-sm text-ink/55">No orders have been placed yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Order</th><th className="pr-4">Customer</th><th className="pr-4">Fulfilment</th><th className="pr-4">Payment</th><th className="py-3">Total</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {data.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4"><Link to="/admin/orders" className="font-semibold text-brand hover:underline">{order.orderNumber}</Link></td>
                    <td className="pr-4">{order.user?.name ?? 'Customer'}</td>
                    <td className="pr-4">{fulfilmentLabel(order.fulfilmentStatus, order.deliveryMethod)}</td>
                    <td className="pr-4 capitalize">{order.paymentStatus}</td>
                    <td className="price py-3 tabular-nums">{formatINR(order.totalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminPanel>
      <AdminPanel title="Recent inventory movements">
        {data.recentMovements.length === 0 ? <p className="text-sm text-ink/55">No stock movements have been recorded.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-wide text-ink/55"><tr><th className="py-3 pr-4">Product</th><th className="pr-4">Change</th><th className="pr-4">Reason</th><th className="py-3">Admin</th></tr></thead>
              <tbody className="divide-y divide-ink/5">
                {data.recentMovements.map((movement) => (
                  <tr key={movement._id}>
                    <td className="py-3 pr-4">{movement.product?.name ?? 'Product unavailable'}</td>
                    <td className="pr-4 tabular-nums">{movement.changedQuantity > 0 ? `+${movement.changedQuantity}` : movement.changedQuantity}</td>
                    <td className="pr-4">{movement.reason}</td>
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
