"use client";

import { HardDrive } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BucketIcon } from "./bucket-visual";
import { cn } from "@/lib/cn";

export interface SidebarBucket {
  name: string;
  fileCount: number;
}

export function SidebarNav({ buckets }: { buckets: SidebarBucket[] }) {
  const pathname = usePathname();
  const itemClass = (isActive: boolean) =>
    cn(
      "relative flex h-8 items-center gap-2 rounded-md px-2 text-sm transition",
      isActive ? "bg-row-selected font-medium text-fg" : "text-muted hover:bg-row-hover hover:text-fg",
    );

  return (
    <nav aria-label="Navigasi bucket" className="flex flex-col gap-0.5">
      <Link href="/" className={itemClass(pathname === "/")} aria-current={pathname === "/" ? "page" : undefined}>
        <span className="inline-flex size-6 items-center justify-center text-teal">
          <HardDrive className="size-4" aria-hidden />
        </span>
        Semua bucket
      </Link>
      <p className="mt-4 mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Bucket</p>
      {buckets.length === 0 && <p className="px-2 text-xs text-muted">Belum ada bucket.</p>}
      {buckets.map((bucket) => {
        const href = `/b/${bucket.name}`;
        const isActive = pathname === href;
        return (
          <Link key={bucket.name} href={href} className={itemClass(isActive)} aria-current={isActive ? "page" : undefined}>
            <BucketIcon name={bucket.name} size="sm" />
            <span className="truncate">{bucket.name}</span>
            <span className="ml-auto text-xs tabular-nums text-muted" aria-label={`${bucket.fileCount} file`}>
              {bucket.fileCount}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
