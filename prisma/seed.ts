/**
 * Seed: membuat 5 bucket wajib (metadata di Postgres + bucket di Supabase Storage).
 * Idempoten: aman dijalankan berulang (dipanggil saat build Vercel).
 * Folder contoh hanya dibuat ketika bucket baru pertama kali dibuat.
 */
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_BUCKETS } from "../lib/default-buckets";

const prisma = new PrismaClient();

async function ensureStorageBuckets(): Promise<string> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return "storage dilewati (SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY kosong)";

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data: existing, error } = await supabase.storage.listBuckets();
  if (error) throw new Error(`Gagal membaca Storage: ${error.message}`);
  const names = new Set(existing.map((b) => b.name));

  let created = 0;
  for (const bucket of DEFAULT_BUCKETS) {
    if (names.has(bucket.name)) continue;
    const { error: createError } = await supabase.storage.createBucket(bucket.name, { public: false });
    if (createError) throw new Error(`Gagal membuat storage ${bucket.name}: ${createError.message}`);
    created++;
  }
  return `storage: ${created} bucket baru`;
}

async function main(): Promise<void> {
  let createdBuckets = 0;
  for (const bucket of DEFAULT_BUCKETS) {
    const found = await prisma.bucket.findUnique({ where: { name: bucket.name } });
    if (found) continue;
    await prisma.bucket.create({
      data: {
        name: bucket.name,
        description: bucket.description,
        folders: { create: bucket.folders.map((name) => ({ name })) },
      },
    });
    createdBuckets++;
  }
  const storage = await ensureStorageBuckets();
  process.stdout.write(`Seed selesai: ${createdBuckets} bucket baru, ${storage}\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed gagal: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
