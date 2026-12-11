import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import CartDrawer from '../components/cart/CartDrawer';
import StoreChat from '../components/navigation/StoreChat';
import Footer from '../components/navigation/Footer';
import Header from '../components/navigation/Header';
import StorePickerDialog from '../components/navigation/StorePickerDialog';
import TopBar from '../components/navigation/TopBar';
import { PickupStoreProvider } from '../context/PickupStoreContext.jsx';
import { useAsync } from '../hooks/useAsync';
import { getCategories } from '../services/productService';
import { getStores } from '../services/storeService';

/** Scroll to the top on navigation, or to the element named by the URL hash. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function MainLayout() {
  const categoriesState = useAsync(getCategories);
  const storesState = useAsync(getStores);
  const categories = categoriesState.data ?? [];
  const stores = storesState.data ?? [];

  return (
    <PickupStoreProvider stores={stores}>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only z-[60] rounded-lg bg-brand px-4 py-3 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <ScrollManager />
        <TopBar />
        <Header categories={categories} />
        <main id="main" className="flex-1">
          <Outlet context={{ categories: categoriesState, stores: storesState }} />
        </main>
        <Footer categories={categories} stores={stores} />
        <CartDrawer />
        <StoreChat categories={categories} />
        <StorePickerDialog />
      </div>
    </PickupStoreProvider>
  );
}
