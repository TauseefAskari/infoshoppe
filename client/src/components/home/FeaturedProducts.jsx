import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../products/ProductCard';
import ProductCardSkeleton from '../products/ProductCardSkeleton';
import SectionError from '../common/SectionError';
import SectionHeading from '../common/SectionHeading';
import SampleBadge from '../common/SampleBadge';

export default function FeaturedProducts({ status, products, categories, onRetry }) {
  const [active, setActive] = useState('all');

  // Only offer filters for categories that actually have featured products.
  const filters = useMemo(() => {
    if (!products) return [];
    const slugs = new Set(products.map((p) => p.category));
    return categories.filter((c) => slugs.has(c.slug));
  }, [products, categories]);

  const visible = useMemo(
    () => (products ? products.filter((p) => active === 'all' || p.category === active) : []),
    [products, active],
  );

  const chip = (selected) =>
    `min-h-[40px] whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors ${
      selected ? 'bg-ink text-white' : 'border border-ink/20 bg-white text-ink hover:border-brand hover:text-brand'
    }`;

  return (
    <section id="featured" aria-labelledby="featured-title" className="py-12 sm:py-16">
      <div className="container-page">
        <SectionHeading
          id="featured-title"
          title="Featured products"
          description="Popular picks across laptops, components, monitors and more."
          action={
            <div className="flex items-center gap-4">
              <SampleBadge>Sample products and prices</SampleBadge>
              <Link to="/products" className="text-sm font-semibold text-brand hover:text-brand-deep hover:underline">
                View all products
              </Link>
            </div>
          }
        />

        {status === 'success' && filters.length > 1 && (
          <div role="group" aria-label="Filter featured products by category" className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            <button type="button" aria-pressed={active === 'all'} onClick={() => setActive('all')} className={chip(active === 'all')}>
              All
            </button>
            {filters.map((c) => (
              <button key={c.id} type="button" aria-pressed={active === c.slug} onClick={() => setActive(c.slug)} className={chip(active === c.slug)}>
                {c.name}
              </button>
            ))}
          </div>
        )}

        {status === 'error' && (
          <SectionError message="We could not load featured products. Check your connection and try again." onRetry={onRetry} />
        )}

        {status === 'loading' && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4" aria-busy="true" aria-label="Loading products">
            {Array.from({ length: 4 }, (_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        )}

        {status === 'success' && products.length === 0 && (
          <div className="rounded-xl border border-ink/10 bg-surface p-8 text-center">
            <p className="text-lg font-semibold">No featured products yet</p>
            <p className="mt-1 text-sm text-ink/75">Browse the full catalogue to see what is in stock.</p>
            <Link to="/products" className="btn-primary mt-4">
              Browse all products
            </Link>
          </div>
        )}

        {status === 'success' && visible.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
