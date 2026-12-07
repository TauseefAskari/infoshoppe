export default function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-ink/10 bg-white" aria-hidden="true">
      <div className="aspect-[4/3] animate-pulse bg-surface" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-16 animate-pulse rounded bg-surface" />
        <div className="h-4 w-full animate-pulse rounded bg-surface" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
        <div className="h-6 w-24 animate-pulse rounded bg-surface" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-surface" />
      </div>
    </div>
  );
}
