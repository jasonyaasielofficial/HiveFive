export default function Loading() {
  return (
    <div className="max-w-3xl space-y-8 animate-pulse" role="status" aria-busy="true" aria-label="Loading settings">
      <div className="space-y-2">
        <div className="h-4 w-24 rounded bg-[var(--card-muted)]" />
        <div className="h-8 w-40 rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-80 max-w-full rounded bg-[var(--card-muted)]" />
      </div>
      <section className="hf-card overflow-hidden">
        <div className="space-y-2 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <div className="h-6 w-36 rounded bg-[var(--card-muted)]" />
          <div className="h-4 w-56 max-w-full rounded bg-[var(--card-muted)]" />
        </div>
        <div className="space-y-4 p-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-6 w-2/3 rounded bg-[var(--card-muted)]" />
          ))}
        </div>
      </section>
      <section className="hf-card h-48 border-red-500/30 p-5 sm:p-6" />
    </div>
  );
}
