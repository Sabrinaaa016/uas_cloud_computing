import { ChevronRight, LayoutGrid, List } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ViewMode = "list" | "grid";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1 text-sm text-muted">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1">
              {index > 0 && <ChevronRight className="size-3.5" aria-hidden />}
              {item.href && !isLast ? (
                <Link href={item.href} className="rounded px-1 hover:bg-row-hover hover:text-fg">
                  {item.label}
                </Link>
              ) : (
                <span className="px-1 text-fg" aria-current={isLast ? "page" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (mode: ViewMode) => void }) {
  const options: { mode: ViewMode; label: string; Icon: typeof List }[] = [
    { mode: "list", label: "Tampilan daftar", Icon: List },
    { mode: "grid", label: "Tampilan grid", Icon: LayoutGrid },
  ];
  return (
    <div role="group" aria-label="Mode tampilan" className="inline-flex rounded-md border border-line bg-elev p-0.5">
      {options.map(({ mode, label, Icon }) => (
        <button
          key={mode}
          type="button"
          aria-label={label}
          aria-pressed={value === mode}
          title={label}
          onClick={() => onChange(mode)}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded transition",
            value === mode ? "bg-teal-soft text-teal" : "text-muted hover:text-fg",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}

interface ExplorerHeaderProps {
  crumbs: Crumb[];
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  view?: ViewMode;
  onViewChange?: (mode: ViewMode) => void;
}

export function ExplorerHeader({ crumbs, title, subtitle, actions, view, onViewChange }: ExplorerHeaderProps) {
  return (
    <header className="border-b border-line bg-bg px-6 pt-4 pb-3">
      <Breadcrumb items={crumbs} />
      <div className="mt-2 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 truncate font-heading text-xl font-semibold">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {view && onViewChange && (
            <>
              <span className="mx-1 h-5 w-px bg-line" aria-hidden />
              <ViewToggle value={view} onChange={onViewChange} />
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function StatusBar({ children }: { children: ReactNode }) {
  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t border-line bg-bg px-6 text-xs text-muted">
      {children}
    </footer>
  );
}

export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-20 text-center">
      <div className="text-muted">{icon}</div>
      <p className="font-heading font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted">{description}</p>
    </div>
  );
}

/** Kelas bersama untuk tabel ala Finder/Explorer. */
export const TABLE = {
  table: "w-full table-fixed border-collapse text-sm",
  head: "sticky top-0 z-10 bg-panel text-left text-xs font-medium text-muted shadow-[inset_0_-1px_0_var(--line)]",
  th: "h-8 px-3 font-medium",
  row: "group h-9 border-b border-line/50 hover:bg-row-hover focus-within:bg-row-hover",
  td: "px-3 truncate",
} as const;
