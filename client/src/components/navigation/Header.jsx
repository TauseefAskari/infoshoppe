import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Menu as MenuIcon, ShoppingCart, User, X } from 'lucide-react';
import logo from '../../assets/logo.png';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { usePickupStore } from '../../hooks/usePickupStore';
import SearchBar from './SearchBar';
import CategoryNav from './CategoryNav';

export default function Header({ categories }) {
  const { itemCount, openCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const { selectedStore, openPicker } = usePickupStore();
  const accountLabel = isAuthenticated ? user?.name?.trim() || 'My account' : 'Sign in';
  const [pop, setPop] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const previousCount = useRef(itemCount);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isMobileMenuOpen]);

  // Short badge animation when items are added, so the cart acknowledges the action.
  useEffect(() => {
    if (itemCount > previousCount.current) {
      setPop(true);
      const t = setTimeout(() => setPop(false), 350);
      previousCount.current = itemCount;
      return () => clearTimeout(t);
    }
    previousCount.current = itemCount;
  }, [itemCount]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-white">
      <div className="container-page flex flex-wrap items-center gap-x-2 gap-y-3 py-3 sm:gap-x-3 lg:flex-nowrap lg:gap-8">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
          aria-label={isMobileMenuOpen ? 'Close category menu' : 'Open category menu'}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-category-nav"
          className="order-0 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface hover:text-brand lg:hidden"
        >
          {isMobileMenuOpen ? <X size={24} aria-hidden="true" /> : <MenuIcon size={24} aria-hidden="true" />}
        </button>

        <Link to="/" className="order-1 shrink-0" aria-label="Info Shoppee, go to homepage">
          <img
            src={logo}
            alt="Info Shoppee. Change the difference."
            width="720"
            height="191"
            className="h-8 w-auto sm:h-11"
          />
        </Link>

        <div className="order-3 w-full lg:order-2 lg:flex-1">
          <SearchBar categories={categories} />
        </div>

        <div className="order-2 ml-auto flex items-center gap-1 lg:order-3 lg:ml-0">
          <button
            type="button"
            onClick={openPicker}
            aria-label={selectedStore ? `Pickup store: ${selectedStore.name}. Change store` : 'Choose pickup store'}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:text-brand"
          >
            <MapPin size={22} aria-hidden="true" />
            <span className="hidden max-w-40 truncate md:inline">{selectedStore ? selectedStore.name : 'Pickup store'}</span>
          </button>
          <Link
            to={isAuthenticated ? (user?.role === 'admin' ? '/admin' : '/account/profile') : '/login'}
            title={accountLabel}
            className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:text-brand"
          >
            <User size={22} aria-hidden="true" />
            <span className="hidden max-w-36 truncate sm:inline">{accountLabel}</span>
          </Link>
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
            className="relative flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:text-brand"
          >
            <span className="relative">
              <ShoppingCart size={22} aria-hidden="true" />
              {itemCount > 0 && (
                <span
                  className={`absolute -right-2.5 -top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white ${
                    pop ? 'motion-safe:animate-badge-pop' : ''
                  }`}
                  aria-hidden="true"
                >
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </span>
            <span className="hidden sm:inline">Cart</span>
          </button>
        </div>
      </div>
      <CategoryNav
        categories={categories}
        isMobileOpen={isMobileMenuOpen}
        onMobileNavigate={() => setIsMobileMenuOpen(false)}
      />
    </header>
  );
}
