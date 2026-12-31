export default function Loading() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 animate-pulse" role="status" aria-busy="true" aria-label="Loading project">
      <div className="h-5 w-28 rounded bg-[var(--card-muted)]" />
      <section className="hf-card space-y-4 p-5 sm:p-7">
        <div className="h-8 w-2/3 rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-full rounded bg-[var(--card-muted)]" />
        <div className="h-4 w-4/5 rounded bg-[var(--card-muted)]" />
        <div className="h-10 w-36 rounded-lg bg-[var(--card-muted)]" />
      </section>
      <section className="hf-card h-48 p-5 sm:p-6" />
      <section className="hf-card h-56 p-5 sm:p-6" />
    </article>
  );
}
