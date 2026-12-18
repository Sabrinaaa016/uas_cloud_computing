export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat" className="flex flex-1 flex-col">
      <div className="border-b border-line bg-bg px-6 pt-4 pb-3">
        <div className="h-4 w-40 animate-pulse rounded bg-row-hover" />
        <div className="mt-3 h-6 w-64 animate-pulse rounded bg-row-hover" />
      </div>
      <div className="space-y-2 p-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-7 animate-pulse rounded bg-row-hover/70" />
        ))}
      </div>
    </div>
  );
}
