export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse" role="status" aria-label="Loading your dashboard">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="hf-card hf-honeycomb-shimmer h-64 lg:col-span-8" />
        <div className="grid grid-cols-2 gap-3 lg:col-span-4">
          <div className="hf-card h-30" />
          <div className="hf-card h-30" />
          <div className="hf-card h-30" />
          <div className="hf-card h-30" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="hf-card h-48" />
          <div className="hf-card h-48" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="hf-card h-44" />
          <div className="hf-card h-52" />
        </div>
      </div>
    </div>
  );
}
