import { PrismaClient } from "@prisma/client";

// Satu instance PrismaClient per proses.
// Saat dev, hot-reload membuat ulang modul; simpan instance di globalThis
// agar tidak membuka koneksi baru setiap kali file berubah.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
