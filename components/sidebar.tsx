import { Cloud } from "lucide-react";
import { Suspense } from "react";
import { GlobalSearch } from "./global-search";
import { SidebarNav, type SidebarBucket } from "./sidebar-nav";
import { ThemeToggle } from "./theme-toggle";

export function Sidebar({ buckets }: { buckets: SidebarBucket[] }) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-line bg-sidebar">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-teal-soft text-teal">
          <Cloud className="size-5" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-heading text-[15px] font-semibold">Bucket Storage</p>
          <p className="text-xs text-muted">Penyimpanan kampus</p>
        </div>
      </div>
      <div className="px-3 pb-3">
        <Suspense fallback={<div className="h-8 rounded-md border border-line bg-panel" />}>
          <GlobalSearch />
        </Suspense>
      </div>
      <div className="flex-1 overflow-y-auto px-3">
        <SidebarNav buckets={buckets} />
      </div>
      <div className="border-t border-line p-3">
        <ThemeToggle />
      </div>
    </aside>
  );
}
