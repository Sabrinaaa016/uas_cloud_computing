import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, handleError, parseParam } from "@/lib/api";
import { createSignedDownload } from "@/lib/storage";
import { idSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

/** GET /api/files/:id/download — alihkan ke signed URL (berlaku 60 detik). */
export async function GET(_request: Request, { params }: Context) {
  try {
    const id = parseParam((await params).id, idSchema);
    const file = await prisma.file.findUnique({
      where: { id },
      select: { name: true, storagePath: true, bucket: { select: { name: true } } },
    });
    if (!file) throw new ApiError(404, "File tidak ditemukan.");

    const url = await createSignedDownload(file.bucket.name, file.storagePath, file.name);
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return handleError(error);
  }
}
