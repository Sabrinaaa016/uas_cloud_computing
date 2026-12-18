import "server-only";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

/** Error yang pesannya aman ditampilkan ke pengguna. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

/** Baca body JSON lalu validasi dengan zod; lempar ApiError 400 bila tidak valid. */
export async function parseBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw new ApiError(400, "Body permintaan harus berupa JSON.");
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new ApiError(400, result.error.issues[0]?.message ?? "Input tidak valid.");
  }
  return result.data;
}

export function parseParam<T extends z.ZodType>(value: unknown, schema: T): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, result.error.issues[0]?.message ?? "Parameter tidak valid.");
  return result.data;
}

/** Ubah error apa pun menjadi respons JSON { error } tanpa membocorkan detail internal. */
export function handleError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Nama sudah digunakan." }, { status: 409 });
    }
    if (error.code === "P2025") {
      return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
    }
  }
  return NextResponse.json({ error: "Terjadi kesalahan pada server. Coba lagi." }, { status: 500 });
}
