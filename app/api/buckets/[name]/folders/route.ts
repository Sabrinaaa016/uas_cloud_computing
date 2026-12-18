import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseBody, parseParam } from "@/lib/api";
import { bucketNameSchema, createFolderSchema } from "@/lib/validation";

type Context = { params: Promise<{ name: string }> };

/** POST /api/buckets/:name/folders — buat folder di dalam bucket. */
export async function POST(request: Request, { params }: Context) {
  try {
    const bucketName = parseParam((await params).name, bucketNameSchema);
    const { name } = await parseBody(request, createFolderSchema);

    const bucket = await prisma.bucket.findUnique({ where: { name: bucketName }, select: { id: true } });
    if (!bucket) throw new ApiError(404, "Bucket tidak ditemukan.");

    // Tolak duplikat tanpa membedakan huruf besar/kecil (mis. "RPS" vs "rps").
    const duplicate = await prisma.folder.findFirst({
      where: { bucketId: bucket.id, name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    if (duplicate) throw new ApiError(409, `Folder "${name}" sudah ada di bucket ini.`);

    const folder = await prisma.folder.create({ data: { name, bucketId: bucket.id } });
    return ok({ folder: { id: folder.id, name: folder.name } }, 201);
  } catch (error) {
    return handleError(error);
  }
}
