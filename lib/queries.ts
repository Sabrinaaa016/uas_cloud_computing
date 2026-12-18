import "server-only";
import type { Prisma } from "@prisma/client";
import { cache } from "react";
import { prisma } from "./prisma";
import { PAGE_SIZE, type FileType } from "./constants";
import type { SearchParams } from "./validation";

/** Bentuk data yang dikirim ke komponen client (tanpa objek Date agar mudah diserialisasi). */
export interface BucketSummary {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  folderCount: number;
  fileCount: number;
  totalSize: number;
}

export interface FolderItem {
  id: string;
  name: string;
  createdAt: string;
  fileCount: number;
  totalSize: number;
}

export interface FileItem {
  id: string;
  name: string;
  type: FileType;
  size: number;
  createdAt: string;
}

export interface SearchResultItem extends FileItem {
  bucketName: string;
  folderName: string | null;
}

export async function getBucketNames(): Promise<string[]> {
  const rows = await prisma.bucket.findMany({ select: { name: true }, orderBy: { createdAt: "asc" } });
  return rows.map((r) => r.name);
}

/** Dibungkus cache() agar layout + halaman dalam satu request hanya query sekali. */
export const getBucketSummaries = cache(async (): Promise<BucketSummary[]> => {
  const [buckets, sizes] = await Promise.all([
    prisma.bucket.findMany({
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { folders: true, files: true } } },
    }),
    prisma.file.groupBy({ by: ["bucketId"], _sum: { size: true } }),
  ]);
  const sizeByBucket = new Map(sizes.map((s) => [s.bucketId, s._sum.size ?? 0]));
  return buckets.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    createdAt: b.createdAt.toISOString(),
    folderCount: b._count.folders,
    fileCount: b._count.files,
    totalSize: sizeByBucket.get(b.id) ?? 0,
  }));
});

export interface BucketContents {
  bucket: { id: string; name: string; description: string };
  folder: { id: string; name: string } | null;
  folders: FolderItem[];
  files: FileItem[];
}

/** Isi bucket: di root tampil folder + file root; di dalam folder tampil file folder itu. */
export async function getBucketContents(bucketName: string, folderName: string | null): Promise<BucketContents | null> {
  const bucket = await prisma.bucket.findUnique({
    where: { name: bucketName },
    select: { id: true, name: true, description: true },
  });
  if (!bucket) return null;

  let folder: { id: string; name: string } | null = null;
  if (folderName) {
    folder = await prisma.folder.findUnique({
      where: { bucketId_name: { bucketId: bucket.id, name: folderName } },
      select: { id: true, name: true },
    });
    if (!folder) return null;
  }

  const [folderRows, folderSizes, files] = await Promise.all([
    folder
      ? Promise.resolve([])
      : prisma.folder.findMany({
          where: { bucketId: bucket.id },
          orderBy: { name: "asc" },
          include: { _count: { select: { files: true } } },
        }),
    folder
      ? Promise.resolve([])
      : prisma.file.groupBy({ by: ["folderId"], where: { bucketId: bucket.id }, _sum: { size: true } }),
    prisma.file.findMany({
      where: { bucketId: bucket.id, folderId: folder?.id ?? null },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const sizeByFolder = new Map(folderSizes.map((s) => [s.folderId, s._sum.size ?? 0]));

  return {
    bucket,
    folder,
    folders: folderRows.map((f) => ({
      id: f.id,
      name: f.name,
      createdAt: f.createdAt.toISOString(),
      fileCount: f._count.files,
      totalSize: sizeByFolder.get(f.id) ?? 0,
    })),
    files: files.map(toFileItem),
  };
}

export interface SearchResult {
  items: SearchResultItem[];
  total: number;
  page: number;
  pageCount: number;
}

/**
 * Pencarian nama file: tidak peka huruf besar/kecil (mode "insensitive" → ILIKE),
 * setiap kata harus ada di nama file (AND), plus filter bucket & tipe, dengan paginasi.
 */
export async function searchFiles(params: SearchParams): Promise<SearchResult> {
  const terms = params.q.split(/\s+/).filter(Boolean).slice(0, 8);
  const where: Prisma.FileWhereInput = {
    AND: terms.map((term) => ({ name: { contains: term, mode: "insensitive" as const } })),
    ...(params.bucket ? { bucket: { name: params.bucket } } : {}),
    ...(params.type ? { type: params.type } : {}),
  };

  const total = await prisma.file.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  const rows = await prisma.file.findMany({
    where,
    orderBy: [{ name: "asc" }, { createdAt: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { bucket: { select: { name: true } }, folder: { select: { name: true } } },
  });

  return {
    items: rows.map((r) => ({ ...toFileItem(r), bucketName: r.bucket.name, folderName: r.folder?.name ?? null })),
    total,
    page,
    pageCount,
  };
}

function toFileItem(f: { id: string; name: string; type: string; size: number; createdAt: Date }): FileItem {
  return {
    id: f.id,
    name: f.name,
    type: f.type as FileType,
    size: f.size,
    createdAt: f.createdAt.toISOString(),
  };
}
