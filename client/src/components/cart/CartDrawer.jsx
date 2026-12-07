import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { formatINR } from '../../utils/money';
import SmartImage from '../common/SmartImage';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function CartDrawer() {
  const { items, itemCount, subtotalPaise, isOpen, closeCart, setQuantity, removeItem } = useCart();
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);

  // Modal behaviour: lock page scroll, trap focus, close on Escape, restore focus on close.
  useEffect(() => {
    if (!isOpen) return undefined;
    const returnTo = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeCart();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (returnTo instanceof HTMLElement) returnTo.focus();
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-ink/50 motion-safe:animate-fade-in"
        onClick={closeCart}
        aria-hidden="true"
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-drawer motion-safe:animate-drawer-in"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 id="cart-title" className="text-lg font-bold">
            Your cart{itemCount > 0 && <span className="ml-2 text-sm font-medium text-ink/75">({itemCount})</span>}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-surface"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-ink/60">
              <ShoppingCart size={26} aria-hidden="true" />
            </span>
            <p className="text-lg font-semibold">Your cart is empty</p>
            <p className="max-w-xs text-sm text-ink/75">Add a product and it will show up here.</p>
            <button type="button" onClick={closeCart} className="btn-primary mt-2">
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-ink/10 overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <Link to={`/products/${item.slug}`} onClick={closeCart} className="shrink-0">
                    <SmartImage
                      src={item.image?.url}
                      alt={item.image?.alt ?? item.name}
                      width="160"
                      height="160"
                      sizes="80px"
                      className="h-20 w-20 rounded-lg bg-surface object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-semibold hover:text-brand"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="-mr-2 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/70 hover:bg-surface hover:text-brand"
                      >
                        <Trash2 size={18} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="price mt-0.5 text-sm text-ink/75">{formatINR(item.unitPricePaise)} each</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div
                        role="group"
                        aria-label={`Quantity for ${item.name}`}
                        className="inline-flex items-center rounded-lg border border-ink/20"
                      >
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                          className="flex h-10 w-10 items-center justify-center rounded-l-lg hover:bg-surface disabled:text-ink/30 disabled:hover:bg-transparent"
                        >
                          <Minus size={16} aria-hidden="true" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.maxQuantity}
                          aria-label="Increase quantity"
                          className="flex h-10 w-10 items-center justify-center rounded-r-lg hover:bg-surface disabled:text-ink/30 disabled:hover:bg-transparent"
                        >
                          <Plus size={16} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="price text-base">{formatINR(item.quantity * item.unitPricePaise)}</p>
                    </div>
                    {item.quantity >= item.maxQuantity && (
                      <p className="mt-1.5 text-xs text-ink/75">Maximum available quantity added</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="border-t border-ink/10 bg-surface px-5 py-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium">Subtotal</span>
                <span className="price text-xl">{formatINR(subtotalPaise)}</span>
              </div>
              <p className="mt-1 text-xs text-ink/75">
                Delivery charges and offers are calculated at checkout.
              </p>
              <div className="mt-4 grid gap-2">
                <Link to="/checkout" onClick={closeCart} className="btn-primary">
                  Go to checkout
                </Link>
                <Link to="/cart" onClick={closeCart} className="btn-outline">
                  View cart
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
