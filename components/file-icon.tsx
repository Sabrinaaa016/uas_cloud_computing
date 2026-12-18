import { FileImage, FileSpreadsheet, FileText, Folder, type LucideIcon } from "lucide-react";
import type { FileType } from "@/lib/constants";
import { cn } from "@/lib/cn";

/** Warna ikon per tipe: PDF merah, DOCX biru, XLSX hijau, JPG ungu. */
const FILE_ICONS: Record<FileType, { Icon: LucideIcon; className: string }> = {
  pdf: { Icon: FileText, className: "text-red-500" },
  docx: { Icon: FileText, className: "text-blue-500" },
  xlsx: { Icon: FileSpreadsheet, className: "text-green-500" },
  jpg: { Icon: FileImage, className: "text-purple-500" },
};

export function FileIcon({ type, large = false }: { type: FileType; large?: boolean }) {
  const { Icon, className } = FILE_ICONS[type];
  return <Icon aria-hidden className={cn(large ? "size-10" : "size-4", "shrink-0", className)} strokeWidth={1.75} />;
}

export function FolderIcon({ large = false }: { large?: boolean }) {
  return (
    <Folder
      aria-hidden
      className={cn(large ? "size-10" : "size-4", "shrink-0 fill-amber/25 text-amber")}
      strokeWidth={1.75}
    />
  );
}
