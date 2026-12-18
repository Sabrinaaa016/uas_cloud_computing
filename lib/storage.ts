import "server-only";
import { randomUUID } from "node:crypto";
import { getSupabaseAdmin } from "./supabase-admin";
import { ApiError } from "./api";

/**
 * Operasi Supabase Storage. Setiap bucket aplikasi = satu bucket Storage (privat)
 * dengan nama yang sama. Path objek: "<folder|_root>/<uuid>-<nama-aman>".
 */

const NOT_FOUND = /not.?found/i;

export async function createStorageBucket(name: string): Promise<void> {
  const { error } = await getSupabaseAdmin().storage.createBucket(name, { public: false });
  // Bucket Storage yang sudah ada (mis. sisa sebelumnya) boleh dipakai ulang.
  if (error && !/already exists/i.test(error.message)) {
    throw new ApiError(502, "Gagal membuat bucket di Storage.");
  }
}

export async function deleteStorageBucket(name: string): Promise<void> {
  const storage = getSupabaseAdmin().storage;
  const emptied = await storage.emptyBucket(name);
  if (emptied.error && !NOT_FOUND.test(emptied.error.message)) {
    throw new ApiError(502, "Gagal mengosongkan bucket di Storage.");
  }
  const deleted = await storage.deleteBucket(name);
  if (deleted.error && !NOT_FOUND.test(deleted.error.message)) {
    throw new ApiError(502, "Gagal menghapus bucket di Storage.");
  }
}

export async function removeObjects(bucket: string, paths: string[]): Promise<void> {
  const storage = getSupabaseAdmin().storage.from(bucket);
  for (let i = 0; i < paths.length; i += 1000) {
    const { error } = await storage.remove(paths.slice(i, i + 1000));
    if (error && !NOT_FOUND.test(error.message)) {
      throw new ApiError(502, "Gagal menghapus file di Storage.");
    }
  }
}

export function buildStoragePath(folderName: string | null, fileName: string): string {
  const safe = fileName
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .slice(-120);
  return `${folderName ?? "_root"}/${randomUUID()}-${safe}`;
}

export async function createSignedUpload(bucket: string, path: string): Promise<string> {
  const { data, error } = await getSupabaseAdmin().storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) throw new ApiError(502, "Gagal menyiapkan URL unggah.");
  return data.token;
}

export async function objectExists(bucket: string, path: string): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().storage.from(bucket).exists(path);
  if (error) return false;
  return data;
}

export async function createSignedDownload(bucket: string, path: string, fileName: string): Promise<string> {
  const { data, error } = await getSupabaseAdmin()
    .storage.from(bucket)
    .createSignedUrl(path, 60, { download: fileName });
  if (error || !data) throw new ApiError(502, "Gagal membuat tautan unduhan.");
  return data.signedUrl;
}
