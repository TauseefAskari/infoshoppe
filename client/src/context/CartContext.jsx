import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { CartContext } from './cartContext';
import {
  CART_STORAGE_KEY,
  cartReducer,
  loadCart,
  saveCart,
  selectItemCount,
  selectSubtotalPaise,
  toCartLine,
} from './cartReducer';

// The browser cart is a display snapshot; checkout reconciles it with the authenticated API cart.
export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadCart);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    saveCart(state.items);
  }, [state.items]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== CART_STORAGE_KEY) return;
      try {
        dispatch({ type: 'HYDRATE', items: event.newValue ? JSON.parse(event.newValue) : [] });
      } catch {
        /* ignore malformed values written by other code */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product, quantity = 1) => {
      const line = toCartLine(product);
      const inCart = state.items.find((i) => i.id === line.id)?.quantity ?? 0;
      if (line.maxQuantity < 1) return 'unavailable';
      if (inCart >= line.maxQuantity) return 'max';
      dispatch({ type: 'ADD', line, quantity });
      return 'added';
    },
    [state.items],
  );
  const setQuantity = useCallback((id, quantity) => dispatch({ type: 'SET_QUANTITY', id, quantity }), []);
  const removeItem = useCallback((id) => dispatch({ type: 'REMOVE', id }), []);
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), []);

  const value = useMemo(
    () => ({
      items: state.items,
      itemCount: selectItemCount(state.items),
      subtotalPaise: selectSubtotalPaise(state.items),
      isOpen,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
    }),
    [state.items, isOpen, openCart, closeCart, addItem, setQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
