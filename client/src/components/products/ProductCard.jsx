import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingCart, Store } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { usePickupStore } from '../../hooks/usePickupStore';
import { discountPercent, effectivePricePaise, formatINR } from '../../utils/money';
import SmartImage from '../common/SmartImage';

function StockStatus({ available, threshold }) {
  if (available <= 0) {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink/75">
        <span className="h-2 w-2 rounded-full bg-ink/40" aria-hidden="true" />
        Out of stock
      </p>
    );
  }
  if (available <= threshold) {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-brand-deep">
        <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
        Only {available} left
      </p>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
      <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
      In stock
    </p>
  );
}

export default function ProductCard({ product }) {
  const { items, addItem } = useCart();
  const { selectedStore } = usePickupStore();
  const [justAdded, setJustAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const price = effectivePricePaise(product);
  const percent = discountPercent(product);
  const inCart = items.find((i) => i.id === product.id)?.quantity ?? 0;
  const soldOut = product.availableStock <= 0;
  const atMax = !soldOut && inCart >= product.availableStock;
  const image = product.images?.[0];

  const handleAdd = () => {
    if (addItem(product, 1) === 'added') {
      setJustAdded(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setJustAdded(false), 1800);
    }
  };

  let label = 'Add to cart';
  if (soldOut) label = 'Out of stock';
  else if (atMax) label = 'Maximum in cart';
  else if (justAdded) label = 'Added to cart';

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-ink/10 bg-white transition duration-200 hover:border-ink/30 hover:shadow-lift">
      <Link to={`/products/${product.slug}`} className="relative block" tabIndex={-1} aria-hidden="true">
        <SmartImage
          src={image?.url}
          alt=""
          width="800"
          height="800"
          sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
          className="aspect-[4/3] w-full bg-surface object-cover"
        />
        {percent > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded bg-brand px-2 py-1 text-xs font-bold text-white">
            {percent}% off
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-ink/10 p-3 sm:p-4">
        <p className="text-xs font-medium text-ink/75">{product.brand}</p>
        <h3 className="text-sm font-semibold leading-snug sm:text-base">
          <Link to={`/products/${product.slug}`} className="line-clamp-2 hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-xs leading-relaxed text-ink/75 sm:text-sm">{product.shortDescription}</p>

        <div className="mt-auto pt-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="price text-xl font-bold sm:text-2xl">{formatINR(price)}</span>
            {percent > 0 && (
              <span className="text-sm text-ink/70 tabular-nums line-through">
                <span className="sr-only">Original price </span>
                {formatINR(product.pricePaise)}
              </span>
            )}
          </div>
          {percent > 0 && (
            <p className="mt-0.5 text-xs font-semibold text-brand-deep">
              You save {formatINR(product.pricePaise - price)}
            </p>
          )}
          <div className="mt-1.5 mb-3">
            <StockStatus available={product.availableStock} threshold={product.lowStockThreshold} />
            {!soldOut && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink/70">
                <Store size={13} aria-hidden="true" />
                {selectedStore ? `Free pickup at ${selectedStore.name}` : 'Free store pickup available'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut || atMax}
            className="btn-primary w-full px-2"
            aria-label={`${label}: ${product.name}`}
          >
            {justAdded ? <Check size={18} aria-hidden="true" /> : <ShoppingCart size={18} aria-hidden="true" />}
            {label}
          </button>
          <span className="sr-only" role="status">
            {justAdded ? `${product.name} added to cart` : ''}
          </span>
        </div>
      </div>
    </article>
  );
}
