import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';

/** Placeholder for storefront pages that are built after the homepage. */
export default function ComingSoon({ title, children }) {
  useEffect(() => {
    document.title = `${title} | Info Shoppee`;
  }, [title]);

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Construction size={26} aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-md text-base text-ink/75">
        {children ?? 'This page is not built yet. The homepage is the first release.'}
      </p>
      <Link to="/" className="btn-primary mt-6">
        Back to homepage
      </Link>
    </div>
  );
}
