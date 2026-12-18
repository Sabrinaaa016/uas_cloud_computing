"use client";

import { Loader2 } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Modal } from "./modal";
import { Button } from "./ui";

interface NameDialogProps {
  isOpen: boolean;
  title: string;
  label: string;
  hint: string;
  placeholder: string;
  pattern: RegExp;
  submitLabel: string;
  /** Tampilkan kolom deskripsi opsional (untuk bucket). */
  hasDescription?: boolean;
  isPending: boolean;
  serverError: string | null;
  onSubmit: (values: { name: string; description: string }) => void;
  onClose: () => void;
}

export function NameDialog(props: NameDialogProps) {
  return (
    <Modal isOpen={props.isOpen} title={props.title} onClose={props.onClose}>
      {/* Form di-mount ulang setiap dialog dibuka sehingga isian selalu bersih. */}
      {props.isOpen && <NameForm {...props} />}
    </Modal>
  );
}

function NameForm({
  label,
  hint,
  placeholder,
  pattern,
  submitLabel,
  hasDescription = false,
  isPending,
  serverError,
  onSubmit,
  onClose,
}: NameDialogProps) {
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [clientError, setClientError] = useState<string | null>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const error = clientError ?? serverError;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!pattern.test(trimmed)) {
      setClientError(`Nama tidak valid. ${hint}`);
      return;
    }
    setClientError(null);
    onSubmit({ name: trimmed, description: description.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setClientError(null);
        }}
        placeholder={placeholder}
        autoFocus
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        className="h-9 w-full rounded-md border border-line bg-panel px-3 font-mono text-sm focus:border-teal focus:outline-none aria-[invalid]:border-danger"
      />
      <p id={hintId} className="mt-1 text-xs text-muted">
        {hint}
      </p>
      {hasDescription && (
        <>
          <label htmlFor={`${inputId}-desc`} className="mt-3 mb-1 block text-sm font-medium">
            Deskripsi <span className="font-normal text-muted">(opsional)</span>
          </label>
          <input
            id={`${inputId}-desc`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={120}
            placeholder="Mis. Penyimpanan dokumen penelitian"
            className="h-9 w-full rounded-md border border-line bg-panel px-3 text-sm focus:border-teal focus:outline-none"
          />
        </>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-3 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={onClose} disabled={isPending}>
          Batal
        </Button>
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
