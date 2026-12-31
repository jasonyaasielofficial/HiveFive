export default function Loading() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 animate-pulse" role="status" aria-busy="true" aria-label="Loading event">
      <div className="h-5 w-28 rounded bg-[var(--card-muted)]" />

      <section className="hf-card space-y-5 overflow-hidden p-5 sm:p-7">
        <div className="h-40 -mx-5 -mt-5 bg-[var(--card-muted)] sm:-mx-7 sm:-mt-7 sm:h-56" />
        <div className="flex gap-2">
          <div className="h-6 w-24 rounded-full bg-[var(--card-muted)]" />
          <div className="h-6 w-28 rounded-full bg-[var(--card-muted)]" />
        </div>
        <div className="h-8 w-3/4 rounded-lg bg-[var(--card-muted)]" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-16 rounded-xl bg-[var(--card-muted)]" />
          <div className="h-16 rounded-xl bg-[var(--card-muted)]" />
        </div>
        <div className="h-20 rounded-lg bg-[var(--card-muted)]" />
        <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
          <div className="h-10 w-32 rounded-lg bg-[var(--card-muted)]" />
          <div className="h-10 w-28 rounded-lg bg-[var(--card-muted)]" />
          <div className="h-10 w-28 rounded-lg bg-[var(--card-muted)]" />
        </div>
      </section>

      <section className="hf-card h-36 p-5 sm:p-6" />
    </article>
  );
}
