import { useEffect } from 'react';

export const adminFieldClass = 'mt-1.5 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15';

export function AdminPage({ title, description, action, children }) {
  useEffect(() => {
    document.title = `${title} | Admin | Info Shoppee`;
  }, [title]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-sm leading-6 text-ink/65">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </div>
  );
}

export function AdminError({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-xl border border-brand/20 bg-white p-4 text-sm text-brand-deep">
      <p>{error.message || String(error)}</p>
      {onRetry && <button type="button" onClick={onRetry} className="mt-2 font-semibold underline underline-offset-4">Try again</button>}
    </div>
  );
}

export function AdminLoading({ children = 'Loading data…' }) {
  return <p role="status" className="py-8 text-center text-sm text-ink/65">{children}</p>;
}

export function AdminButton({ children, className = '', ...props }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-10 items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
    >
      {children}
    </button>
  );
}

export function AdminPanel({ title, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-ink/10 bg-white p-4 sm:p-5 ${className}`}>
      {title && <h2 className="mb-4 text-base font-semibold text-ink">{title}</h2>}
      {children}
    </section>
  );
}
