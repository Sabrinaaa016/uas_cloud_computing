"use client";

import { UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAX_FILE_SIZE_LABEL } from "@/lib/constants";

interface DropOverlayProps {
  targetLabel: string;
  isDisabled: boolean;
  onFiles: (files: File[]) => void;
}

function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/** Overlay dropzone yang muncul saat file diseret ke mana pun di jendela. */
export function DropOverlay({ targetLabel, isDisabled, onFiles }: DropOverlayProps) {
  const [isVisible, setVisible] = useState<boolean>(false);
  const depth = useRef<number>(0);
  // Simpan callback terbaru tanpa memasang ulang listener.
  const onFilesRef = useRef(onFiles);
  useEffect(() => {
    onFilesRef.current = onFiles;
  }, [onFiles]);

  useEffect(() => {
    if (isDisabled) return;

    function handleEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      setVisible(true);
    }
    function handleOver(event: DragEvent) {
      if (hasFiles(event)) event.preventDefault();
    }
    function handleLeave(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setVisible(false);
    }
    function handleDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth.current = 0;
      setVisible(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) onFilesRef.current(files);
    }

    window.addEventListener("dragenter", handleEnter);
    window.addEventListener("dragover", handleOver);
    window.addEventListener("dragleave", handleLeave);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragenter", handleEnter);
      window.removeEventListener("dragover", handleOver);
      window.removeEventListener("dragleave", handleLeave);
      window.removeEventListener("drop", handleDrop);
      depth.current = 0;
      setVisible(false);
    };
  }, [isDisabled]);

  if (!isVisible) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-10 backdrop-blur-[2px]">
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-teal bg-teal-soft/80 text-center">
        <UploadCloud className="size-14 text-teal" aria-hidden />
        <p className="font-heading text-2xl font-semibold text-fg">Lepaskan untuk mengunggah</p>
        <p className="text-sm text-muted">
          ke <strong className="text-fg">{targetLabel}</strong> · PDF, DOCX, XLSX, JPG · maks. {MAX_FILE_SIZE_LABEL}/file
        </p>
      </div>
    </div>
  );
}
