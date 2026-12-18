"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { IconButton } from "./ui";

interface ModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** id elemen deskripsi untuk aria-describedby */
  describedBy?: string;
}

/**
 * Modal berbasis <dialog> bawaan browser: showModal() memberi focus trap,
 * tombol Esc, dan mengembalikan fokus ke pemicu saat ditutup.
 */
export function Modal({ isOpen, title, onClose, children, describedBy }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      onClose={onClose}
      className="m-auto w-[420px] rounded-lg border border-line bg-elev p-0 text-fg shadow-xl"
    >
      {isOpen && (
        <div className="p-5">
          <div className="mb-3 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-heading text-lg font-semibold">
              {title}
            </h2>
            <IconButton aria-label="Tutup" onClick={onClose}>
              <X className="size-4" aria-hidden />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
