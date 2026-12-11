import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Tags, Boxes, ShoppingCart, Users, Store, BarChart3, BadgePercent, ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const links = [
  ['Dashboard', '/admin', LayoutDashboard],
  ['Products', '/admin/products', Package],
  ['Categories', '/admin/categories', Tags],
  ['Inventory', '/admin/inventory', Boxes],
  ['Orders', '/admin/orders', ShoppingCart],
  ['Customers', '/admin/customers', Users],
  ['Offers', '/admin/offers', BadgePercent],
  ['Stores', '/admin/stores', Store],
  ['Reports', '/admin/reports', BarChart3],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  async function signOut() { await logout(); navigate('/login', { replace: true }); }

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-ink/10 bg-white px-4 py-5 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="text-lg font-bold text-brand">INFO SHOPPEE</div>
        <div className="mt-1 text-xs font-semibold tracking-wider text-ink/55">ADMIN</div>
        <nav className="mt-6 flex gap-1 overflow-x-auto lg:block" aria-label="Admin navigation">
          {links.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === '/admin'} className={({ isActive }) =>
              `flex min-w-max items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium lg:my-1 ${isActive ? 'bg-brand/10 text-brand-deep' : 'text-ink/75 hover:bg-surface'}`
            }>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/" target="_blank" rel="noopener noreferrer" className="mt-5 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink/75 hover:bg-surface">
          <ExternalLink size={16} aria-hidden="true" /> View storefront
        </Link>
        <button type="button" onClick={signOut} className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink/75 hover:bg-surface">
          <LogOut size={16} aria-hidden="true" /> Sign out
        </button>
        <div className="mt-4 hidden border-t border-ink/10 px-3 pt-4 text-xs text-ink/55 lg:block">Signed in as<br /><span className="font-semibold text-ink">{user?.name}</span></div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  );
}
