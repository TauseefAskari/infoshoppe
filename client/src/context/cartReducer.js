import { effectivePricePaise } from '../utils/money';

export const CART_STORAGE_KEY = 'infoshoppee.cart.v1';

/**
 * A cart line is a display snapshot only. Prices, offers and stock are re-validated
 * on the server at checkout and the browser-supplied prices are never trusted.
 * { id, slug, name, image: {url, alt}, unitPricePaise, maxQuantity, quantity }
 */
export function toCartLine(product, quantity = 1) {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    image: product.images?.[0] ?? null,
    unitPricePaise: effectivePricePaise(product),
    maxQuantity: Math.max(0, Math.floor(product.availableStock ?? 0)),
    quantity,
  };
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { line, quantity } = action;
      if (line.maxQuantity < 1 || quantity < 1) return state;
      const existing = state.items.find((i) => i.id === line.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.id === line.id
              ? { ...line, quantity: clamp(i.quantity + quantity, 1, line.maxQuantity) }
              : i,
          ),
        };
      }
      return { items: [...state.items, { ...line, quantity: clamp(quantity, 1, line.maxQuantity) }] };
    }
    case 'SET_QUANTITY':
      return {
        items: state.items.map((i) =>
          i.id === action.id ? { ...i, quantity: clamp(Math.floor(action.quantity) || 1, 1, i.maxQuantity) } : i,
        ),
      };
    case 'REMOVE':
      return { items: state.items.filter((i) => i.id !== action.id) };
    case 'CLEAR':
      return { items: [] };
    case 'HYDRATE':
      return { items: sanitizeItems(action.items) };
    default:
      return state;
  }
}

/** Drop anything malformed so a tampered or outdated localStorage value cannot break the UI. */
export function sanitizeItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (i) =>
        i &&
        typeof i.id === 'string' &&
        typeof i.name === 'string' &&
        typeof i.slug === 'string' &&
        Number.isInteger(i.unitPricePaise) &&
        i.unitPricePaise >= 0 &&
        Number.isInteger(i.maxQuantity) &&
        i.maxQuantity >= 1 &&
        Number.isInteger(i.quantity) &&
        i.quantity >= 1,
    )
    .map((i) => ({ ...i, quantity: Math.min(i.quantity, i.maxQuantity) }));
}

export const selectItemCount = (items) => items.reduce((sum, i) => sum + i.quantity, 0);
export const selectSubtotalPaise = (items) => items.reduce((sum, i) => sum + i.quantity * i.unitPricePaise, 0);

export function loadCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    return { items: raw ? sanitizeItems(JSON.parse(raw)) : [] };
  } catch {
    return { items: [] };
  }
}

export function saveCart(items) {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    /* storage can be unavailable (private mode, quota); the cart still works in memory */
  }
}
