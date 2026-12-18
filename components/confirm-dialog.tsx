"use client";

import { Loader2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Modal } from "./modal";
import { Button } from "./ui";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  isPending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ isOpen, title, description, confirmLabel, isPending, onConfirm, onClose }: ConfirmDialogProps) {
  const descriptionId = useId();
  return (
    <Modal isOpen={isOpen} title={title} onClose={onClose} describedBy={descriptionId}>
      <div id={descriptionId} className="text-sm text-muted">
        {description}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} disabled={isPending} autoFocus>
          Batal
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
