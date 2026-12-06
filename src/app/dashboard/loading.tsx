export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <div className="h-8 w-48 rounded bg-raised" />
      <div className="grid gap-px overflow-hidden rounded-panel border border-line/10 bg-line/10 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 bg-surface" />
        ))}
      </div>
      <div className="h-64 rounded-panel border border-line/10 bg-surface" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
