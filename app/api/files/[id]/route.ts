import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseParam } from "@/lib/api";
import { removeObjects } from "@/lib/storage";
import { idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

/** DELETE /api/files/:id — hapus objek di Storage lalu metadatanya. */
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const id = parseParam((await params).id, idSchema);
    const file = await prisma.file.findUnique({
      where: { id },
      select: { name: true, storagePath: true, bucket: { select: { name: true } } },
    });
    if (!file) throw new ApiError(404, "File tidak ditemukan.");

    await removeObjects(file.bucket.name, [file.storagePath]);
    await prisma.file.delete({ where: { id } });
    return ok({ deleted: file.name });
  } catch (error) {
    return handleError(error);
  }
}
