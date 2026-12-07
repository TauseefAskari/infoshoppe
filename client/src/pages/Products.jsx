import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import ProductCardSkeleton from '../components/products/ProductCardSkeleton';
import { getProducts } from '../services/productService';
import { useAsync } from '../hooks/useAsync';
import { USE_MOCK } from '../services/config';
import SampleBadge from '../components/common/SampleBadge';

function ProductSearchForm({ initialSearch, category, categories, onSearch, onCategoryChange }) {
  const [searchInput, setSearchInput] = useState(initialSearch);

  return (
    <form
      className="grid gap-3 sm:grid-cols-[minmax(210px,1fr)_190px_auto]"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(searchInput.trim());
      }}
    >
      <label className="relative">
        <span className="sr-only">Search products</span>
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
        <input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search products"
          className="min-h-11 w-full rounded-lg border border-ink/20 bg-white pl-10 pr-3 text-base text-ink placeholder:text-ink/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
      </label>
      <label>
        <span className="sr-only">Filter by category</span>
        <select
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-ink/20 bg-white px-3 text-base text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        >
          <option value="">All categories</option>
          {categories.map((entry) => <option key={entry.id} value={entry.slug}>{entry.name}</option>)}
        </select>
      </label>
      <button type="submit" className="btn-primary min-h-11">
        Search
      </button>
    </form>
  );
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const { categories: categoriesState } = useOutletContext();
  const search = params.get('q')?.trim() ?? '';
  const category = params.get('category') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const categories = categoriesState.data ?? [];
  const query = useMemo(() => ({ search, category, page, limit: 12 }), [search, category, page]);
  const loadProducts = useCallback(() => getProducts(query), [query]);
  const state = useAsync(loadProducts);
  const selectedCategory = categories.find((entry) => entry.slug === category);
  const items = state.data?.items ?? [];
  const meta = state.data?.meta;

  useEffect(() => {
    document.title = 'Shop products | Info Shoppee';
  }, []);

  function updateQuery(changes) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, String(value));
        else next.delete(key);
      });
      if (!Object.prototype.hasOwnProperty.call(changes, 'page')) next.delete('page');
      return next;
    });
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <header className="flex flex-col gap-5 border-b border-ink/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Shop products</h1>
            {USE_MOCK && <SampleBadge>Sample catalogue</SampleBadge>}
          </div>
          <p className="mt-2 text-sm text-ink/70">
            {selectedCategory ? `Products in ${selectedCategory.name}` : 'Explore IT and computer hardware from Info Shoppee.'}
            {meta && ` ${meta.total} ${meta.total === 1 ? 'product' : 'products'}.`}
          </p>
        </div>

        <ProductSearchForm
          key={search}
          initialSearch={search}
          category={category}
          categories={categories}
          onSearch={(value) => updateQuery({ q: value })}
          onCategoryChange={(value) => updateQuery({ category: value })}
        />
      </header>

      {(search || category) && (
        <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink/70">Showing results{search ? ` for "${search}"` : ''}</span>
          {category && (
            <button
              type="button"
              onClick={() => updateQuery({ category: '' })}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface px-3 font-medium text-ink hover:bg-ink/10"
            >
              {selectedCategory?.name ?? category}
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Clear category filter</span>
            </button>
          )}
          {search && (
            <button
              type="button"
              onClick={() => {
                updateQuery({ q: '' });
              }}
              className="min-h-9 rounded-full px-3 font-medium text-brand underline underline-offset-2 hover:text-brand-deep"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {state.status === 'loading' && (
        <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4" aria-busy="true" aria-label="Loading products">
          {Array.from({ length: 8 }, (_, index) => <ProductCardSkeleton key={index} />)}
        </div>
      )}

      {state.status === 'error' && (
        <section className="mt-8 rounded-xl border border-brand/20 bg-brand/5 p-6" role="alert">
          <h2 className="font-semibold text-brand-deep">Products could not be loaded</h2>
          <p className="mt-1 text-sm text-ink/75">{state.error.message}</p>
          <button type="button" className="btn-outline mt-4" onClick={state.reload}>Try again</button>
        </section>
      )}

      {state.status === 'success' && items.length === 0 && (
        <section className="mt-8 rounded-xl border border-ink/10 bg-surface px-6 py-12 text-center">
          <h2 className="text-xl font-semibold text-ink">No matching products</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink/70">
            Try a different search or category. You can also clear the filters to browse everything.
          </p>
          <button
            type="button"
            className="btn-primary mt-5"
            onClick={() => {
              setParams({});
            }}
          >
            Clear filters
          </button>
        </section>
      )}

      {state.status === 'success' && items.length > 0 && (
        <>
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {items.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>

          {meta?.totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-between border-t border-ink/10 pt-5" aria-label="Product pages">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateQuery({ page: page - 1 })}
                className="btn-outline"
              >
                <ChevronLeft size={18} aria-hidden="true" />
                Previous
              </button>
              <p className="text-sm text-ink/70" aria-live="polite">
                Page <span className="font-semibold text-ink">{page}</span> of <span className="font-semibold text-ink">{meta.totalPages}</span>
              </p>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => updateQuery({ page: page + 1 })}
                className="btn-outline"
              >
                Next
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
