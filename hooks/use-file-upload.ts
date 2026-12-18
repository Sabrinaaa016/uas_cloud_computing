"use client";

import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { CONTENT_TYPES, MAX_FILE_SIZE, MAX_FILE_SIZE_LABEL, getFileType } from "@/lib/constants";

export interface UploadResult {
  name: string;
  size: number;
  isSuccess: boolean;
  message: string;
}

interface UploadTarget {
  bucket: string;
  folderId: string | null;
}

/** Validasi di browser agar pengguna langsung mendapat pesan jelas (server tetap memvalidasi ulang). */
function validate(file: File): string | null {
  if (!getFileType(file.name)) return "Format tidak didukung. Hanya PDF, DOCX, XLSX, atau JPG.";
  if (file.size === 0) return "File kosong.";
  if (file.size > MAX_FILE_SIZE) return `Ukuran melebihi batas ${MAX_FILE_SIZE_LABEL}.`;
  return null;
}

/**
 * Alur upload per file:
 * 1) POST /api/uploads → signed upload URL (token) dari server,
 * 2) browser mengunggah langsung ke Supabase Storage,
 * 3) POST /api/files → server menyimpan metadata.
 */
async function uploadOne(file: File, target: UploadTarget): Promise<void> {
  const type = getFileType(file.name);
  if (!type) throw new Error("Format tidak didukung.");

  const { storagePath, token } = await apiRequest<{ storagePath: string; token: string }>("/api/uploads", {
    method: "POST",
    body: { bucket: target.bucket, folderId: target.folderId, fileName: file.name, size: file.size },
  });

  // Dimuat saat dibutuhkan agar supabase-js tidak membebani muatan awal halaman.
  const { getSupabaseBrowser } = await import("@/lib/supabase-browser");
  const { error } = await getSupabaseBrowser()
    .storage.from(target.bucket)
    .uploadToSignedUrl(storagePath, token, file, { contentType: CONTENT_TYPES[type] });
  if (error) throw new Error("Gagal mengunggah ke Storage.");

  await apiRequest("/api/files", {
    method: "POST",
    body: { bucket: target.bucket, folderId: target.folderId, name: file.name, size: file.size, storagePath },
  });
}

export function useFileUpload(target: UploadTarget, onFinished: (results: UploadResult[]) => void) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  async function upload(files: File[]): Promise<void> {
    if (files.length === 0 || progress) return;
    const results: UploadResult[] = [];
    setProgress({ done: 0, total: files.length });

    for (const file of files) {
      const invalid = validate(file);
      if (invalid) {
        results.push({ name: file.name, size: file.size, isSuccess: false, message: invalid });
      } else {
        try {
          await uploadOne(file, target);
          results.push({ name: file.name, size: file.size, isSuccess: true, message: "Berhasil diunggah" });
        } catch (error) {
          results.push({ name: file.name, size: file.size, isSuccess: false, message: errorMessage(error) });
        }
      }
      setProgress({ done: results.length, total: files.length });
    }

    setProgress(null);
    onFinished(results);
  }

  return { upload, progress, isUploading: progress !== null };
}
