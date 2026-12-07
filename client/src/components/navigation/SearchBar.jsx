import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

export default function SearchBar({ categories = [] }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const onSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (category) params.set('category', category);
    const search = params.toString();
    navigate({ pathname: '/products', search: search ? `?${search}` : '' });
  };

  return (
    <form
      role="search"
      onSubmit={onSubmit}
      className="flex h-11 w-full overflow-hidden rounded-lg border-2 border-ink bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20"
    >
      <label className="sr-only" htmlFor="search-category">
        Search in category
      </label>
      <select
        id="search-category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        className="hidden w-40 shrink-0 cursor-pointer border-r border-ink/15 bg-surface px-3 text-sm text-ink outline-none md:block"
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="search-input">
        Search products
      </label>
      <input
        id="search-input"
        type="search"
        name="q"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        maxLength={100}
        autoComplete="off"
        placeholder="Search laptops, monitors, routers"
        className="min-w-0 flex-1 bg-transparent px-3 text-sm text-ink outline-none placeholder:text-ink/55"
      />
      <button
        type="submit"
        aria-label="Search"
        className="flex w-12 shrink-0 items-center justify-center gap-2 bg-brand text-sm font-semibold sm:w-28 text-white transition-colors hover:bg-brand-deep"
      >
        <Search size={20} aria-hidden="true" />
        <span className="hidden sm:inline" aria-hidden="true">Search</span>
      </button>
    </form>
  );
}
