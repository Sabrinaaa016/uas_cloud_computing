import { prisma } from "@/lib/prisma";
import { ApiError, handleError, ok, parseBody } from "@/lib/api";
import { getBucketSummaries } from "@/lib/queries";
import { createStorageBucket } from "@/lib/storage";
import { createBucketSchema } from "@/lib/validation";

/** GET /api/buckets — daftar bucket beserta jumlah folder, file, dan ukuran. */
export async function GET() {
  try {
    return ok({ buckets: await getBucketSummaries() });
  } catch (error) {
    return handleError(error);
  }
}

/** POST /api/buckets — buat bucket baru (metadata + bucket Storage). */
export async function POST(request: Request) {
  try {
    const { name, description } = await parseBody(request, createBucketSchema);

    const existing = await prisma.bucket.findUnique({ where: { name }, select: { id: true } });
    if (existing) throw new ApiError(409, `Bucket "${name}" sudah ada.`);

    await createStorageBucket(name);
    const bucket = await prisma.bucket.create({ data: { name, description } });
    return ok({ bucket: { id: bucket.id, name: bucket.name } }, 201);
  } catch (error) {
    return handleError(error);
  }
}
