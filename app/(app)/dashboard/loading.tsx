export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-label="Loading your dashboard">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-8 w-44 rounded-lg bg-[var(--card-muted)]" />
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-lg bg-[var(--card-muted)]" />
          <div className="h-9 w-28 rounded-lg bg-[var(--card-muted)]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="hf-card h-24 bg-[var(--card-muted)]/60" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="h-6 w-52 rounded bg-[var(--card-muted)]" />
          <div className="hf-card h-24" />
          <div className="hf-card h-24" />
        </div>
        <div className="space-y-4">
          <div className="hf-card h-36" />
          <div className="hf-card h-44" />
        </div>
      </div>
    </div>
  );
}
