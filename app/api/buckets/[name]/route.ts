import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseParam } from "@/lib/api";
import { deleteStorageBucket } from "@/lib/storage";
import { bucketNameSchema } from "@/lib/validation";

type Context = { params: Promise<{ name: string }> };

/** DELETE /api/buckets/:name — hapus bucket beserta seluruh folder & file. */
export async function DELETE(_request: Request, { params }: Context) {
  try {
    const name = parseParam((await params).name, bucketNameSchema);
    const bucket = await prisma.bucket.findUnique({ where: { name }, select: { id: true } });
    if (!bucket) throw new ApiError(404, "Bucket tidak ditemukan.");

    // Storage dulu: bila gagal, metadata tetap utuh sehingga data tetap konsisten.
    await deleteStorageBucket(name);
    await prisma.bucket.delete({ where: { id: bucket.id } }); // folder & file ikut terhapus (Cascade)
    return ok({ deleted: name });
  } catch (error) {
    return handleError(error);
  }
}
