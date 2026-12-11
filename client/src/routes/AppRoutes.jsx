import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Home from '../pages/Home';
import Products from '../pages/Products';
import Cart from '../pages/Cart';
import NotFound from '../pages/NotFound';
import ProtectedRoute from './ProtectedRoute';

// Less-visited pages load on demand so the first storefront visit downloads less JavaScript.
const ProductDetails = lazy(() => import('../pages/ProductDetails'));
const Checkout = lazy(() => import('../pages/Checkout'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const MyOrders = lazy(() => import('../pages/MyOrders'));
const OrderDetails = lazy(() => import('../pages/OrderDetails'));
const AccountProfile = lazy(() => import('../pages/AccountProfile'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminComingSoon = lazy(() => import('../pages/admin/AdminComingSoon'));
const AdminProducts = lazy(() => import('../pages/admin/AdminProducts'));
const AdminCategories = lazy(() => import('../pages/admin/AdminCategories'));
const AdminInventory = lazy(() => import('../pages/admin/AdminInventory'));
const AdminOrders = lazy(() => import('../pages/admin/AdminOrders'));
const AdminCustomers = lazy(() => import('../pages/admin/AdminCustomers'));
const AdminOffers = lazy(() => import('../pages/admin/AdminOffers'));
const AdminStores = lazy(() => import('../pages/admin/AdminStores'));
const AdminReports = lazy(() => import('../pages/admin/AdminReports'));

function PageFallback() {
  return (
    <div role="status" className="container-page py-16 text-center text-sm text-ink/60">
      Loading…
    </div>
  );
}

function Lazy({ component: Component }) {
  return (
    <Suspense fallback={<PageFallback />}>
      <Component />
    </Suspense>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:slug" element={<Lazy component={ProductDetails} />} />
        <Route path="cart" element={<Cart />} />
        <Route path="login" element={<Lazy component={Login} />} />
        <Route path="register" element={<Lazy component={Register} />} />
        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<Lazy component={Checkout} />} />
          <Route path="account" element={<Lazy component={MyOrders} />} />
          <Route path="account/orders" element={<Lazy component={MyOrders} />} />
          <Route path="account/orders/:id" element={<Lazy component={OrderDetails} />} />
          <Route path="account/profile" element={<Lazy component={AccountProfile} />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<Lazy component={AdminLayout} />}>
          <Route index element={<Lazy component={AdminDashboard} />} />
          <Route path="products" element={<Lazy component={AdminProducts} />} />
          <Route path="categories" element={<Lazy component={AdminCategories} />} />
          <Route path="inventory" element={<Lazy component={AdminInventory} />} />
          <Route path="orders" element={<Lazy component={AdminOrders} />} />
          <Route path="customers" element={<Lazy component={AdminCustomers} />} />
          <Route path="customers/:id" element={<Lazy component={AdminCustomers} />} />
          <Route path="offers" element={<Lazy component={AdminOffers} />} />
          <Route path="stores" element={<Lazy component={AdminStores} />} />
          <Route path="reports" element={<Lazy component={AdminReports} />} />
          <Route path=":section" element={<Lazy component={AdminComingSoon} />} />
          <Route path=":section/:id" element={<Lazy component={AdminComingSoon} />} />
        </Route>
      </Route>
    </Routes>
  );
}
