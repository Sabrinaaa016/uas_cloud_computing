"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <TriangleAlert className="size-10 text-amber" aria-hidden />
      <h1 className="font-heading text-xl font-semibold">Gagal memuat data</h1>
      <p className="text-sm text-muted">Terjadi gangguan saat menghubungi server. Coba muat ulang.</p>
      <Button variant="primary" onClick={reset}>
        Coba lagi
      </Button>
    </div>
  );
}
