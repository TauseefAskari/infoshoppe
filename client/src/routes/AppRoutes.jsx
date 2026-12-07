import { Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import Home from '../pages/Home';
import Products from '../pages/Products';
import ProductDetails from '../pages/ProductDetails';
import Cart from '../pages/Cart';
import Checkout from '../pages/Checkout';
import Login from '../pages/Login';
import Register from '../pages/Register';
import MyOrders from '../pages/MyOrders';
import OrderDetails from '../pages/OrderDetails';
import AccountProfile from '../pages/AccountProfile';
import NotFound from '../pages/NotFound';
import ProtectedRoute from './ProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminComingSoon from '../pages/admin/AdminComingSoon';
import AdminProducts from '../pages/admin/AdminProducts';
import AdminCategories from '../pages/admin/AdminCategories';
import AdminInventory from '../pages/admin/AdminInventory';
import AdminOrders from '../pages/admin/AdminOrders';
import AdminCustomers from '../pages/admin/AdminCustomers';
import AdminOffers from '../pages/admin/AdminOffers';
import AdminStores from '../pages/admin/AdminStores';
import AdminReports from '../pages/admin/AdminReports';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:slug" element={<ProductDetails />} />
        <Route path="cart" element={<Cart />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="account" element={<MyOrders />} />
          <Route path="account/orders" element={<MyOrders />} />
          <Route path="account/orders/:id" element={<OrderDetails />} />
          <Route path="account/profile" element={<AccountProfile />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="customers/:id" element={<AdminCustomers />} />
          <Route path="offers" element={<AdminOffers />} />
          <Route path="stores" element={<AdminStores />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path=":section" element={<AdminComingSoon />} />
          <Route path=":section/:id" element={<AdminComingSoon />} />
        </Route>
      </Route>
    </Routes>
  );
}
