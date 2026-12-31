export default function Loading() {
  return (
    <div className="max-w-4xl space-y-6 animate-pulse" role="status" aria-busy="true" aria-label="Loading projects">
      <div className="space-y-2">
        <div className="h-8 w-40 rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-72 max-w-full rounded bg-[var(--card-muted)]" />
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="hf-card space-y-4 p-4">
            <div className="h-5 w-1/2 rounded bg-[var(--card-muted)]" />
            <div className="h-4 w-full rounded bg-[var(--card-muted)]" />
            <div className="h-4 w-2/3 rounded bg-[var(--card-muted)]" />
          </li>
        ))}
      </ul>
    </div>
  );
}
