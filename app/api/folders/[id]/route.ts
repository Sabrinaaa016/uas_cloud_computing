import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseParam } from "@/lib/api";
import { removeObjects } from "@/lib/storage";
import { idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

/** DELETE /api/folders/:id — hapus folder beserta file di dalamnya. */
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const id = parseParam((await params).id, idSchema);
    const folder = await prisma.folder.findUnique({
      where: { id },
      select: { name: true, bucket: { select: { name: true } }, files: { select: { storagePath: true } } },
    });
    if (!folder) throw new ApiError(404, "Folder tidak ditemukan.");

    await removeObjects(
      folder.bucket.name,
      folder.files.map((f) => f.storagePath),
    );
    await prisma.folder.delete({ where: { id } }); // metadata file ikut terhapus (Cascade)
    return ok({ deleted: folder.name });
  } catch (error) {
    return handleError(error);
  }
}
