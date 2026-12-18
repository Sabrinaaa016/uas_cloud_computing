"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // Hindari hydration mismatch: tema baru diketahui setelah berjalan di browser.
  const isMounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = !isMounted || resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      className="inline-flex h-8 w-full items-center gap-2 rounded-md px-2 text-sm text-muted transition hover:bg-row-hover hover:text-fg"
    >
      {isDark ? <Sun className="size-4" aria-hidden /> : <Moon className="size-4" aria-hidden />}
      {isDark ? "Mode terang" : "Mode gelap"}
    </button>
  );
}
