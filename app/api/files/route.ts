import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseBody } from "@/lib/api";
import { getFileType } from "@/lib/constants";
import { objectExists } from "@/lib/storage";
import { registerFileSchema } from "@/lib/validation";

/**
 * POST /api/files — langkah 2 upload: simpan metadata setelah file
 * benar-benar ada di Storage.
 */
export async function POST(request: Request) {
  try {
    const { bucket, folderId, name, size, storagePath } = await parseBody(request, registerFileSchema);

    const target = await prisma.bucket.findUnique({ where: { name: bucket }, select: { id: true } });
    if (!target) throw new ApiError(404, "Bucket tidak ditemukan.");

    let folderName: string | null = null;
    if (folderId) {
      const folder = await prisma.folder.findFirst({ where: { id: folderId, bucketId: target.id }, select: { name: true } });
      if (!folder) throw new ApiError(404, "Folder tidak ditemukan.");
      folderName = folder.name;
    }

    // Path harus berada di folder tujuan dan objeknya harus sudah terunggah.
    if (!storagePath.startsWith(`${folderName ?? "_root"}/`) || !(await objectExists(bucket, storagePath))) {
      throw new ApiError(400, "File belum terunggah ke Storage.");
    }

    const file = await prisma.file.create({
      data: {
        name,
        type: getFileType(name) ?? "pdf", // sudah divalidasi oleh schema
        size,
        storagePath,
        bucketId: target.id,
        folderId,
      },
    });
    return ok({ file: { id: file.id, name: file.name } }, 201);
  } catch (error) {
    return handleError(error);
  }
}
