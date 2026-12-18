# Bucket Storage Kampus — UAS Cloud Computing

Aplikasi web simulasi **Bucket Storage** (mirip Google Cloud Storage / Amazon S3) untuk institusi pendidikan:
kelola bucket, folder, unggah/unduh/hapus file, dan cari file berdasarkan nama.

**Stack:** Node.js 22 · Next.js 15 (App Router) · TypeScript strict · Tailwind CSS 4 · Prisma 6 ·
Supabase (PostgreSQL untuk metadata, Storage untuk file asli) · Vercel.

## Arsitektur

```
Browser ──► Vercel (Next.js: halaman Server Component + Route Handler /api/*)
   │              │  Prisma (pooler 6543)          │ supabase-js (service role, server saja)
   │              ▼                                 ▼
   │        Supabase Postgres (schema bucket_app)   Supabase Storage (1 bucket privat per bucket aplikasi)
   └──── upload langsung ke Storage memakai signed upload URL ───────────────▲
```

Alur upload: `POST /api/uploads` (validasi + signed upload URL) → browser mengunggah langsung ke Storage →
`POST /api/files` (server memastikan objek ada, lalu menyimpan metadata). Unduhan lewat `GET /api/files/:id/download`
yang mengalihkan ke signed URL berumur 60 detik.

| Halaman | Fungsi |
| --- | --- |
| `/` | Daftar bucket, buat bucket baru, hapus bucket (konfirmasi) |
| `/b/[name]` | Folder & file dalam bucket (`?folder=Nama` untuk isi folder), upload drag & drop / tombol |
| `/search` | Cari nama file (tidak peka huruf besar/kecil, multi-kata), filter bucket & tipe, paginasi |

| API | Keterangan |
| --- | --- |
| `GET/POST /api/buckets` | Daftar / buat bucket |
| `DELETE /api/buckets/:name` | Hapus bucket + isi Storage |
| `POST /api/buckets/:name/folders` | Buat folder |
| `DELETE /api/folders/:id` | Hapus folder + file di dalamnya |
| `POST /api/uploads` | Signed upload URL |
| `POST /api/files` | Simpan metadata file |
| `GET /api/files/:id/download` · `DELETE /api/files/:id` | Unduh / hapus file |

## Menjalankan secara lokal

1. `npm install` (otomatis menjalankan `prisma generate`)
2. Salin `.env.example` menjadi `.env`, isi nilainya dari dashboard Supabase.
3. `npm run db:migrate` (prisma migrate dev) lalu `npm run db:seed` (5 bucket + folder contoh + bucket Storage).
4. `npm run dev` → http://localhost:3000

## Deploy (Vercel)

1. Import repo ke Vercel, Node.js **22.x**.
2. Isi Environment Variables: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (lihat `.env.example`).
3. Vercel menjalankan `vercel-build`: `prisma generate && prisma migrate deploy && prisma db seed && next build`,
   sehingga migrasi production dan seed (idempoten) berjalan otomatis setiap deploy.

## Aturan file

Format: PDF, DOCX, XLSX, JPG/JPEG · Ukuran maks. 10 MB per file · Nama bucket: huruf kecil, angka, tanda hubung (3–63) ·
Nama folder: huruf, angka, `_`, `-` (1–63), unik per bucket (tidak peka huruf besar/kecil).
