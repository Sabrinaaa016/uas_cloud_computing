import {
  Archive,
  BookOpen,
  Database,
  GraduationCap,
  Landmark,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

interface BucketVisual {
  Icon: LucideIcon;
  accent: string;
}

/** Ikon & warna aksen per bucket wajib; bucket buatan pengguna memakai gaya netral. */
const VISUALS: Record<string, BucketVisual> = {
  "bucket-akademik": { Icon: GraduationCap, accent: "#14b8a6" },
  "bucket-dosen": { Icon: Presentation, accent: "#f59e0b" },
  "bucket-materi": { Icon: BookOpen, accent: "#a78bfa" },
  "bucket-administrasi": { Icon: Landmark, accent: "#fb7185" },
  "bucket-arsip": { Icon: Archive, accent: "#84cc16" },
};

const FALLBACK: BucketVisual = { Icon: Database, accent: "#a8a29e" };

export function getBucketVisual(name: string): BucketVisual {
  return VISUALS[name] ?? FALLBACK;
}

export function BucketIcon({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const { Icon, accent } = getBucketVisual(name);
  return (
    <span
      aria-hidden
      style={{ "--accent": accent } as CSSProperties}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md bg-[color-mix(in_oklab,var(--accent)_18%,transparent)] text-[var(--accent)]",
        size === "sm" && "size-6",
        size === "md" && "size-7",
        size === "lg" && "size-12 rounded-lg",
      )}
    >
      <Icon className={size === "lg" ? "size-6" : "size-4"} strokeWidth={2} />
    </span>
  );
}
