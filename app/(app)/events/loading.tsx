export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-busy="true" aria-label="Loading events">
      <div className="space-y-2">
        <div className="h-8 w-40 rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-80 max-w-full rounded bg-[var(--card-muted)]" />
      </div>

      <div className="hf-card grid gap-2.5 p-4 sm:grid-cols-2 lg:grid-cols-7">
        <div className="h-10 rounded-lg bg-[var(--card-muted)] sm:col-span-2 lg:col-span-2" />
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-10 rounded-lg bg-[var(--card-muted)]" />
        ))}
      </div>

      <div className="flex justify-between">
        <div className="h-4 w-24 rounded bg-[var(--card-muted)]" />
        <div className="h-8 w-20 rounded-lg bg-[var(--card-muted)]" />
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="hf-card space-y-4 p-4">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full bg-[var(--card-muted)]" />
              <div className="h-6 w-20 rounded-full bg-[var(--card-muted)]" />
            </div>
            <div className="h-5 w-3/4 rounded bg-[var(--card-muted)]" />
            <div className="h-4 w-1/2 rounded bg-[var(--card-muted)]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
