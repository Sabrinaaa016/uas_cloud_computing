# Bucket Storage

Simulasi konsol penyimpanan dokumen akademik berbasis Node.js, Express, SQLite, dan penyimpanan file lokal. Antarmuka dan pesan aplikasi menggunakan Bahasa Indonesia.

## Fitur

- Lima bucket akademik dan folder awal otomatis dibuat saat database pertama kali dibuat.
- Unggah banyak file PDF, DOCX, XLSX, JPG/JPEG, pencarian nama file/folder, unduh, dan penghapusan.
- SQLite menyimpan metadata pada `DATA_DIR/db/storage.db`; konten file berada di `DATA_DIR/buckets/<bucket>/...`.
- Batas ukuran per file dikonfigurasi melalui `MAX_FILE_SIZE_MB` (default 25 MB).

## Komponen dan arsitektur

### Komponen

1. **Browser**: `public/index.html`, `public/style.css`, dan `public/app.js` menyajikan konsol dua kolom, navigasi folder, pencarian, modal konfirmasi, notifikasi, dan progres unggah.
2. **Nginx (opsional)**: terminasi TLS dan reverse proxy dari internet ke port aplikasi Node.js.
3. **Express (`server.js`)**: menyajikan aset web statis, mengaktifkan Helmet dan CORS, memeriksa kesehatan layanan, serta menghubungkan route API.
4. **Route API (`src/routes/`)**: `buckets.js` mengelola bucket dan daftar isi; `folders.js` mengelola folder; `files.js` memvalidasi/menyimpan/mengunduh file; `search.js` mencari metadata secara rekursif.
5. **SQLite (`src/db.js`)**: menyimpan bucket, folder, metadata file, dan menjalankan seed awal.
6. **Penyimpanan lokal**: `DATA_DIR/buckets/` menyimpan konten; `DATA_DIR/db/storage.db` menyimpan metadata. Direktori harus persisten dan dapat ditulis oleh proses aplikasi.
7. **PM2 atau Docker Compose**: menjaga proses tetap berjalan dan mempertahankan data pada volume.

### Alur permintaan

```text
Pengguna / Browser
        |
        | HTTPS / HTTP: halaman web dan /api/*
        v
  Nginx (opsional)
        |
        | reverse proxy :3000
        v
Express (server.js) -----> Helmet, CORS, aset /public
        |
        +----> Route bucket/folder/file/search
                   |                 |
                   v                 v
             SQLite metadata   DATA_DIR/buckets/
             db/storage.db     dokumen akademik
```

Alur unggah: browser mengirim `multipart/form-data` ke Express, Multer memeriksa ukuran serta pasangan ekstensi/MIME, route membuat nama unik dan menulis file ke bucket, lalu metadata dicatat ke SQLite. Daftar dan pencarian membaca metadata; unduhan mengirim file dari disk.

> **Penting untuk produksi:** aplikasi ini tidak memiliki autentikasi atau otorisasi pengguna. Jangan menyimpan data mahasiswa/dosen yang sensitif atau membuka endpoint tulis ke publik sebelum menambahkan autentikasi dan kontrol akses yang sesuai (misalnya SSO/VPN atau autentikasi di reverse proxy). HTTPS saja tidak mencegah akses tanpa izin.

## Menjalankan lokal

Memerlukan Node.js 20 atau lebih baru.

```bash
npm install
cp .env.example .env
npm start
```

Di Windows, salin `.env.example` sebagai `.env` secara manual bila `cp` tidak tersedia. Ubah `DATA_DIR` ke direktori tulis lokal, misalnya `C:\bucket-storage-data`. Aplikasi tersedia di `http://localhost:3000`. Data yang dibuat lokal tidak ikut terhapus ketika aplikasi dihentikan.

Konfigurasi `.env`:

| Variabel | Default | Keterangan |
|---|---:|---|
| `PORT` | `3000` | Port HTTP aplikasi |
| `MAX_FILE_SIZE_MB` | `25` | Maksimum ukuran setiap file |
| `DATA_DIR` | `./data` | Direktori data; di server Linux gunakan `/data` |

## API

Semua respons kesalahan menggunakan bentuk `{ "error": "pesan Bahasa Indonesia" }`.

| Metode | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/buckets` | Daftar bucket, jumlah file, total ukuran |
| `POST` | `/api/buckets` | Buat bucket dengan body `{"name":"bucket-baru"}` |
| `DELETE` | `/api/buckets/:bucket` | Hapus bucket beserta seluruh isinya |
| `GET` | `/api/buckets/:bucket/list?path=` | Daftar folder dan file pada path |
| `POST` | `/api/buckets/:bucket/folders` | Buat folder dengan body `{"path":"","name":"Nama_Folder"}` |
| `DELETE` | `/api/buckets/:bucket/folders?path=folder` | Hapus folder dan turunannya |
| `POST` | `/api/buckets/:bucket/upload?path=` | Unggah banyak file; field multipart `files` |
| `GET` | `/api/buckets/:bucket/download?path=folder/file.pdf` | Unduh file |
| `DELETE` | `/api/buckets/:bucket/files?path=folder/file.pdf` | Hapus file |
| `GET` | `/api/buckets/:bucket/search?q=kata` | Cari nama file/folder tanpa membedakan kapital |
| `GET` | `/api/stats` | Total ukuran dan jumlah bucket |
| `GET` | `/api/health` | Pemeriksaan kesehatan |

Bucket hanya menerima huruf kecil, angka, dan tanda hubung. File yang diizinkan harus memiliki ekstensi **dan** MIME yang cocok: PDF, DOCX, XLSX, JPG/JPEG. Path absolut dan traversal ditolak. Nama file duplikat diberi akhiran `(1)`, `(2)`, dan seterusnya.

## Deploy ke VPS Linux (Sumopod / Alibaba ECS / Google Compute Engine)

Contoh berikut untuk Ubuntu 22.04/24.04; sesuaikan nama domain, direktori, dan aturan firewall dengan penyedia VPS.

1. Buat VM/VPS, arahkan DNS `A` domain ke alamat IP publik, dan izinkan TCP 22, 80, serta 443 pada firewall cloud. Batasi SSH ke alamat IP administrator bila memungkinkan.
2. Masuk melalui SSH dan pasang Node.js 20, Nginx, serta utilitas:

   ```bash
   sudo apt update
   sudo apt install -y ca-certificates curl gnupg nginx
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   sudo npm install -g pm2
   node --version
   ```

3. Unggah proyek melalui `scp`/Git ke `/opt/bucket-storage`, lalu pasang dependensi produksi:

   ```bash
   sudo mkdir -p /opt/bucket-storage /data
   sudo chown -R "$USER":"$USER" /opt/bucket-storage
   # Dari komputer lokal, unggah folder proyek dengan scp -r bucket-storage user@IP:/opt/
   cd /opt/bucket-storage
   npm install --omit=dev
   cp .env.example .env
   ```

   Atur `.env` untuk `PORT=3000`, `MAX_FILE_SIZE_MB=25`, dan `DATA_DIR=/data`. Pastikan direktori data hanya dapat ditulis oleh akun layanan yang menjalankan Node. Contoh bila menjalankan PM2 sebagai akun saat ini:

   ```bash
   sudo chown -R "$USER":"$USER" /data
   chmod 750 /data
   ```

4. Jalankan aplikasi dengan PM2 dan aktifkan saat reboot:

   ```bash
   pm2 start ecosystem.config.js --env production
   pm2 save
   pm2 startup
   ```

   Jalankan perintah `sudo ...` yang dicetak oleh `pm2 startup`, lalu verifikasi `pm2 status` dan `curl http://127.0.0.1:3000/api/health`.

5. Salin `nginx.conf` ke `/etc/nginx/sites-available/bucket-storage`, ganti `storage.contoh.ac.id` dengan domain sendiri, lalu aktifkan:

   ```bash
   sudo ln -s /etc/nginx/sites-available/bucket-storage /etc/nginx/sites-enabled/bucket-storage
   sudo nginx -t
   sudo systemctl reload nginx
   ```

   Buka firewall host: `sudo ufw allow 80/tcp` dan `sudo ufw allow 443/tcp` (serta aktifkan UFW sesuai kebijakan server). Batasi port `3000` agar tidak terbuka langsung ke internet; trafik publik melewati Nginx.

6. Pasang sertifikat TLS, misalnya dengan Certbot dari repositori Ubuntu:

   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d storage.contoh.ac.id
   ```

   Pastikan port 80/443 juga dibuka di firewall penyedia cloud dan uji pembaruan sertifikat otomatis.

7. **Verifikasi publik:** buka `https://storage.contoh.ac.id`, lalu akses `https://storage.contoh.ac.id/api/health` dan pastikan respons berisi `{"status":"ok"}`. Uji pembuatan bucket dan unggah file percobaan yang tidak sensitif. Jika gagal, periksa `pm2 logs bucket-storage`, `/var/log/nginx/error.log`, DNS, dan firewall.

## Deploy dengan Docker

Pasang Docker Engine dan plugin Docker Compose pada server. Salin proyek, buat `.env` (opsional; nilai default port 3000 dan ukuran 25 MB), kemudian:

```bash
docker compose up -d --build
docker compose ps
curl http://localhost:3000/api/health
```

Compose membuat volume persisten bernama `bucket-data` untuk `/data` sehingga file dan database bertahan saat container dibuat ulang. Publikasikan port melalui firewall/proxy TLS; jangan menaruh database di filesystem container. Lihat log dengan `docker compose logs -f bucket-storage`, dan hentikan dengan `docker compose down` (volume tetap ada).

## Deploy di Cloudways

Ketersediaan runtime Node.js dan akses port/proses berbeda menurut produk, paket, dan wilayah Cloudways. Periksa dahulu apakah akun menyediakan aplikasi Node.js atau mengizinkan proses Node.js persisten, port aplikasi, dan direktori penyimpanan persisten. Paket hosting PHP biasa tidak otomatis dapat menjalankan proyek Express ini.

1. Jika tersedia, buat server/aplikasi Node.js dan tetapkan versi runtime Node 20; jika tidak, gunakan VPS pada penyedia yang memberi akses root/SSH atau jalankan backend pada VPS terpisah.
2. Unggah proyek ke direktori aplikasi melalui Git/SSH, jalankan `npm install --omit=dev`, dan atur `PORT`, `MAX_FILE_SIZE_MB`, serta `DATA_DIR` melalui konfigurasi aplikasi.
3. Gunakan port internal yang ditetapkan platform. Pastikan proses dijalankan oleh supervisor yang didukung Cloudways (atau PM2 hanya jika proses persisten diperbolehkan).
4. Pastikan lokasi `DATA_DIR` persisten, dapat ditulis oleh pengguna aplikasi, dan termasuk dalam cadangan. Jangan mengandalkan filesystem sementara.
5. Hubungkan domain dan aktifkan sertifikat TLS melalui panel Cloudways. Jika platform tidak menyediakan reverse proxy untuk port Node, pasang Nginx pada VPS terpisah dan proxy ke backend melalui jaringan privat.
6. Verifikasi domain HTTPS serta endpoint `/api/health`, kemudian uji unggah/unduh dengan dokumen non-sensitif. Jika runtime Node, port, atau penyimpanan persisten tidak tersedia pada paket akun, Cloudways bukan target deploy langsung yang cocok untuk aplikasi ini.

## Bucket dan folder awal

Pada database pertama yang masih kosong, aplikasi membuat tepat lima bucket berikut:

- `bucket-akademik`: `Data_Mahasiswa`, `Data_Nilai`, `Kartu_Rencana_Studi`, `Transkrip_Nilai`
- `bucket-dosen`: `Data_Dosen`, `RPS`, `Materi_Pengajaran`
- `bucket-materi`: `Materi_Kuliah`, `Modul_Praktikum`, `Video_Pembelajaran`
- `bucket-administrasi`: `Surat_Masuk`, `Surat_Keluar`, `Keuangan`
- `bucket-arsip`: `Arsip_2024`, `Arsip_2025`, `Arsip_2026`

Jalankan pencadangan teratur atas keseluruhan `/data` (database beserta file), dan uji proses pemulihan cadangan.
