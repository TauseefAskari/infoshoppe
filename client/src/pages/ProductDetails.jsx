import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Minus, Plus, ShoppingCart } from 'lucide-react';
import { useAsync } from '../hooks/useAsync';
import { getProductBySlug } from '../services/productService';
import { useCart } from '../hooks/useCart';
import SmartImage from '../components/common/SmartImage';
import { discountPercent, effectivePricePaise, formatINR } from '../utils/money';

export default function ProductDetails() {
  const { slug } = useParams();
  return <ProductDetailsView key={slug} slug={slug} />;
}

function ProductDetailsView({ slug }) {
  const { items, addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [feedback, setFeedback] = useState('');
  const loadProduct = useCallback(() => getProductBySlug(slug), [slug]);
  const state = useAsync(loadProduct);
  const product = state.data;

  useEffect(() => {
    if (product) document.title = `${product.name} | Info Shoppee`;
  }, [product]);

  if (state.status === 'loading') {
    return (
      <div className="container-page py-8 sm:py-12" aria-busy="true" aria-label="Loading product">
        <div className="grid animate-pulse gap-8 md:grid-cols-2">
          <div className="aspect-square rounded-2xl bg-surface" />
          <div className="space-y-5 py-5">
            <div className="h-4 w-24 rounded bg-surface" />
            <div className="h-10 w-4/5 rounded bg-surface" />
            <div className="h-20 rounded bg-surface" />
            <div className="h-12 w-2/3 rounded bg-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (state.status === 'error' || !product) {
    return (
      <div className="container-page py-12 sm:py-16">
        <section className="mx-auto max-w-xl rounded-2xl border border-ink/10 bg-surface p-8 text-center">
          <h1 className="text-2xl font-semibold text-ink">Product unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-ink/70">
            {state.error?.message ?? 'This product could not be found. It may have been removed from the catalogue.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn-outline" onClick={state.reload}>Try again</button>
            <Link to="/products" className="btn-primary">Browse products</Link>
          </div>
        </section>
      </div>
    );
  }

  const image = product.images?.[activeImage] ?? product.images?.[0];
  const currentPrice = effectivePricePaise(product);
  const discount = discountPercent(product);
  const available = Math.max(0, Number(product.availableStock) || 0);
  const inCart = items.find((item) => item.id === product.id)?.quantity ?? 0;
  const remaining = Math.max(0, available - inCart);

  function handleAdd() {
    const result = addItem(product, quantity);
    if (result === 'added') setFeedback(`${quantity} ${quantity === 1 ? 'item' : 'items'} added to your cart.`);
    else if (result === 'max') setFeedback('The maximum available quantity is already in your cart.');
    else setFeedback('This product is currently out of stock.');
  }

  return (
    <div className="container-page py-7 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink/70">
        <ol className="flex flex-wrap items-center gap-2">
          <li><Link to="/" className="hover:text-brand">Home</Link></li>
          <li aria-hidden="true"><ChevronRight size={15} /></li>
          <li><Link to="/products" className="hover:text-brand">Products</Link></li>
          {product.categoryDetails?.name && (
            <>
              <li aria-hidden="true"><ChevronRight size={15} /></li>
              <li>
                <Link to={`/products?category=${product.category}`} className="hover:text-brand">
                  {product.categoryDetails.name}
                </Link>
              </li>
            </>
          )}
        </ol>
      </nav>

      <article className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:gap-14">
        <div className="min-w-0">
          <div className="overflow-hidden rounded-2xl border border-ink/10 bg-surface">
            <SmartImage
              src={image?.url}
              alt={image?.alt || product.name}
              width="1000"
              height="1000"
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-square w-full object-contain"
            />
          </div>
          {product.images?.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="group" aria-label="Product images">
              {product.images.map((entry, index) => (
                <button
                  key={`${entry.url}-${index}`}
                  type="button"
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={activeImage === index}
                  onClick={() => setActiveImage(index)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${activeImage === index ? 'border-brand' : 'border-ink/10 hover:border-ink/40'}`}
                >
                  <SmartImage
                    src={entry.url}
                    alt=""
                    width="160"
                    height="160"
                    sizes="80px"
                    className="h-full w-full bg-surface object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 lg:py-2">
          <p className="text-sm font-semibold text-brand">{product.brand}</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
            {product.name}
          </h1>
          {product.SKU && <p className="mt-3 text-xs font-medium text-ink/60">SKU: {product.SKU}</p>}
          <p className="mt-5 whitespace-pre-line text-base leading-7 text-ink/75">
            {product.description || product.shortDescription}
          </p>

          <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="price text-3xl">{formatINR(currentPrice)}</span>
            {discount > 0 && (
              <>
                <span className="text-base text-ink/65 line-through">{formatINR(product.pricePaise)}</span>
                <span className="rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand-deep">
                  Save {discount}%
                </span>
              </>
            )}
          </div>

          <p className={`mt-4 flex items-center gap-2 text-sm font-medium ${available > 0 ? 'text-ink' : 'text-brand-deep'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${available > 0 ? 'bg-success' : 'bg-brand'}`} aria-hidden="true" />
            {available > 0 ? `${available} available` : 'Currently out of stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="product-quantity" className="mb-2 block text-sm font-semibold text-ink">Quantity</label>
              <div className="flex h-12 items-center rounded-lg border border-ink/20">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  className="grid h-11 w-11 place-items-center rounded-l-lg hover:bg-surface disabled:text-ink/30"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <input
                  id="product-quantity"
                  type="number"
                  min="1"
                  max={Math.max(1, remaining)}
                  value={quantity}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setQuantity(Number.isFinite(next) ? Math.min(Math.max(1, Math.floor(next)), Math.max(1, remaining)) : 1);
                  }}
                  className="h-11 w-12 border-x border-ink/10 text-center text-base font-semibold tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= remaining || remaining === 0}
                  onClick={() => setQuantity((value) => Math.min(remaining, value + 1))}
                  className="grid h-11 w-11 place-items-center rounded-r-lg hover:bg-surface disabled:text-ink/30"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <button
              type="button"
              disabled={remaining === 0}
              onClick={handleAdd}
              className="btn-primary min-h-12 flex-1 sm:flex-none"
            >
              <ShoppingCart size={18} aria-hidden="true" />
              {remaining === 0 ? 'Unavailable' : 'Add to cart'}
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm font-medium text-success">{feedback}</p>

          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <section className="mt-8 border-t border-ink/10 pt-6" aria-labelledby="specifications-title">
              <h2 id="specifications-title" className="text-lg font-semibold">Specifications</h2>
              <dl className="mt-3 divide-y divide-ink/10">
                {Object.entries(product.specifications).map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-4 py-3 text-sm">
                    <dt className="break-words font-medium text-ink/70">{label}</dt>
                    <dd className="break-words text-ink">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </article>
    </div>
  );
}
