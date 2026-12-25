export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-label="Loading page">
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-72 max-w-full rounded bg-[var(--card-muted)]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="hf-card h-28" />
        <div className="hf-card h-28" />
        <div className="hf-card h-28" />
        <div className="hf-card h-28" />
      </div>
    </div>
  );
}
