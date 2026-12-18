/** Aturan bersama untuk server dan browser. */

export const FILE_TYPES = ["pdf", "docx", "xlsx", "jpg"] as const;
export type FileType = (typeof FILE_TYPES)[number];

/** Ekstensi yang diterima → tipe yang disimpan (.jpeg dianggap jpg). */
const EXTENSION_MAP: Record<string, FileType> = {
  pdf: "pdf",
  docx: "docx",
  xlsx: "xlsx",
  jpg: "jpg",
  jpeg: "jpg",
};

export const CONTENT_TYPES: Record<FileType, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg",
};

export const ACCEPT_ATTR = ".pdf,.docx,.xlsx,.jpg,.jpeg";

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const MAX_FILE_SIZE_LABEL = "10 MB";

export const PAGE_SIZE = 10;

/** Nama bucket: huruf kecil, angka, tanda hubung; 3–63 karakter; tidak diawali/diakhiri tanda hubung. */
export const BUCKET_NAME_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,61})[a-z0-9]$/;
export const BUCKET_NAME_HINT =
  "3–63 karakter: huruf kecil, angka, dan tanda hubung (-), tidak diawali/diakhiri tanda hubung.";

/** Nama folder: huruf, angka, garis bawah, tanda hubung; 1–63 karakter. */
export const FOLDER_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,62}$/;
export const FOLDER_NAME_HINT =
  "1–63 karakter: huruf, angka, garis bawah (_), dan tanda hubung (-), diawali huruf/angka.";

export function getFileType(fileName: string): FileType | null {
  const dot = fileName.lastIndexOf(".");
  if (dot === -1) return null;
  return EXTENSION_MAP[fileName.slice(dot + 1).toLowerCase()] ?? null;
}

export const FILE_TYPE_LABEL: Record<FileType, string> = {
  pdf: "Dokumen PDF",
  docx: "Dokumen Word",
  xlsx: "Lembar Excel",
  jpg: "Gambar JPG",
};
