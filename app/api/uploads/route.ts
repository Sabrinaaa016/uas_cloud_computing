import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseBody } from "@/lib/api";
import { buildStoragePath, createSignedUpload } from "@/lib/storage";
import { signUploadSchema } from "@/lib/validation";

/**
 * POST /api/uploads — langkah 1 upload.
 * Validasi format & ukuran, lalu buat signed upload URL agar browser
 * mengunggah langsung ke Supabase Storage (tidak lewat server Vercel).
 */
export async function POST(request: Request) {
  try {
    const { bucket, folderId, fileName } = await parseBody(request, signUploadSchema);

    const target = await prisma.bucket.findUnique({ where: { name: bucket }, select: { id: true } });
    if (!target) throw new ApiError(404, "Bucket tidak ditemukan.");

    let folderName: string | null = null;
    if (folderId) {
      const folder = await prisma.folder.findFirst({ where: { id: folderId, bucketId: target.id }, select: { name: true } });
      if (!folder) throw new ApiError(404, "Folder tidak ditemukan.");
      folderName = folder.name;
    }

    const storagePath = buildStoragePath(folderName, fileName);
    const token = await createSignedUpload(bucket, storagePath);
    return ok({ storagePath, token }, 201);
  } catch (error) {
    return handleError(error);
  }
}
