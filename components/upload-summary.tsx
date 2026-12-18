"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { Modal } from "./modal";
import { Button } from "./ui";
import type { UploadResult } from "@/hooks/use-file-upload";
import { formatBytes } from "@/lib/format";

interface UploadSummaryProps {
  results: UploadResult[] | null;
  targetLabel: string;
  onClose: () => void;
}

/** Ringkasan hasil upload: jumlah berhasil/gagal beserta alasan per file. */
export function UploadSummary({ results, targetLabel, onClose }: UploadSummaryProps) {
  const successCount = results?.filter((r) => r.isSuccess).length ?? 0;
  const failedCount = (results?.length ?? 0) - successCount;

  return (
    <Modal isOpen={results !== null} title="Ringkasan upload" onClose={onClose}>
      <p className="text-sm text-muted">
        Tujuan: <strong className="text-fg">{targetLabel}</strong>
      </p>
      <div className="mt-3 flex gap-2 text-sm">
        <span className="rounded-md bg-teal-soft px-2 py-1 text-teal">{successCount} berhasil</span>
        <span className="rounded-md bg-danger/10 px-2 py-1 text-danger">{failedCount} gagal</span>
      </div>
      <ul className="mt-3 max-h-64 divide-y divide-line overflow-auto rounded-md border border-line">
        {results?.map((result, index) => (
          <li key={`${result.name}-${index}`} className="flex items-start gap-2 px-3 py-2 text-sm">
            {result.isSuccess ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-teal" aria-label="Berhasil" />
            ) : (
              <CircleX className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Gagal" />
            )}
            <div className="min-w-0">
              <p className="truncate font-medium" title={result.name}>
                {result.name}
              </p>
              <p className={result.isSuccess ? "text-xs text-muted" : "text-xs text-danger"}>
                {result.message} · {formatBytes(result.size)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end">
        <Button variant="primary" onClick={onClose} autoFocus>
          Selesai
        </Button>
      </div>
    </Modal>
  );
}
