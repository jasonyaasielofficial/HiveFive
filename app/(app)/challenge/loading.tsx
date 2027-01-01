export default function ChallengeLoading() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading coding challenge">
      <div className="space-y-2">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-[var(--card-muted)]" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-[var(--card-muted)]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="hf-card h-28 animate-pulse" />
        ))}
      </div>
      <div className="hf-card h-72 animate-pulse" />
    </div>
  );
}
