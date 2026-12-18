import { z } from "zod";
import {
  BUCKET_NAME_HINT,
  BUCKET_NAME_PATTERN,
  FILE_TYPES,
  FOLDER_NAME_HINT,
  FOLDER_NAME_PATTERN,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_LABEL,
  getFileType,
} from "./constants";

export const bucketNameSchema = z
  .string()
  .trim()
  .regex(BUCKET_NAME_PATTERN, `Nama bucket tidak valid. ${BUCKET_NAME_HINT}`);

export const createBucketSchema = z.object({
  name: bucketNameSchema,
  description: z.string().trim().max(120, "Deskripsi maksimal 120 karakter.").optional().default(""),
});

export const createFolderSchema = z.object({
  name: z.string().trim().regex(FOLDER_NAME_PATTERN, `Nama folder tidak valid. ${FOLDER_NAME_HINT}`),
});

export const idSchema = z.string().uuid("ID tidak valid.");

const fileNameSchema = z
  .string()
  .trim()
  .min(1, "Nama file kosong.")
  .max(200, "Nama file terlalu panjang (maks. 200 karakter).")
  .refine((name) => getFileType(name) !== null, "Format tidak didukung. Gunakan PDF, DOCX, XLSX, atau JPG.");

const fileSizeSchema = z
  .number()
  .int()
  .positive("File kosong tidak dapat diunggah.")
  .max(MAX_FILE_SIZE, `Ukuran file melebihi batas ${MAX_FILE_SIZE_LABEL}.`);

export const signUploadSchema = z.object({
  bucket: bucketNameSchema,
  folderId: idSchema.nullable(),
  fileName: fileNameSchema,
  size: fileSizeSchema,
});

export const registerFileSchema = z.object({
  bucket: bucketNameSchema,
  folderId: idSchema.nullable(),
  name: fileNameSchema,
  size: fileSizeSchema,
  storagePath: z.string().min(1).max(400),
});

export const searchParamsSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  bucket: z.string().trim().max(63).catch(""),
  type: z.enum(FILE_TYPES).or(z.literal("")).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export type SearchParams = z.infer<typeof searchParamsSchema>;
