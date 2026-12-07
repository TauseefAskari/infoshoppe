import { TriangleAlert } from 'lucide-react';

export default function SectionError({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-brand/30 bg-white p-5 sm:flex-row sm:items-center"
    >
      <TriangleAlert className="shrink-0 text-brand" size={22} aria-hidden="true" />
      <p className="flex-1 text-sm text-ink">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline">
          Try again
        </button>
      )}
    </div>
  );
}
