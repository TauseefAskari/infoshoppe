import { Link } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import SectionError from '../common/SectionError';
import SmartImage from '../common/SmartImage';

export default function CategoryGrid({ status, categories, onRetry }) {
  return (
    <section id="categories" aria-labelledby="categories-title" className="bg-surface py-10 sm:py-12">
      <div className="container-page">
        <SectionHeading id="categories-title" title="Shop by category" />

        {status === 'error' ? (
          <SectionError message="We could not load the categories. Check your connection and try again." onRetry={onRetry} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {status === 'loading'
              ? Array.from({ length: 8 }, (_, i) => (
                  <li key={i} aria-hidden="true" className="aspect-[3/4] animate-pulse rounded-xl bg-white" />
                ))
              : (
                <>
                  {categories.map((c) => (
                    <li key={c.id}>
                      <Link
                        to={`/products?category=${c.slug}`}
                        className="group flex h-full flex-col rounded-lg border border-ink/10 bg-white p-2 transition-colors hover:border-brand"
                      >
                        <SmartImage
                          src={c.image?.url}
                          alt=""
                          width="600"
                          height="450"
                          sizes="(min-width: 1024px) 140px, (min-width: 640px) 25vw, 50vw"
                          className="aspect-square w-full rounded-md bg-surface object-cover"
                        />
                        <span className="px-1 pb-1 pt-2.5 text-center text-sm font-semibold group-hover:text-brand">{c.name}</span>
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      to="/products"
                      className="on-brand flex h-full min-h-[120px] flex-col items-center justify-center gap-3 rounded-lg bg-brand p-3 text-center text-white transition-colors hover:bg-brand-deep"
                    >
                      <LayoutGrid size={28} aria-hidden="true" />
                      <span className="text-sm font-semibold">All products</span>
                    </Link>
                  </li>
                </>
              )}
          </ul>
        )}
      </div>
    </section>
  );
}
