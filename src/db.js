const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const SEED_BUCKETS = {
  'bucket-akademik': ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  'bucket-dosen': ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  'bucket-materi': ['Materi_Kuliah', 'Modul_Praktikum', 'Video_Pembelajaran'],
  'bucket-administrasi': ['Surat_Masuk', 'Surat_Keluar', 'Keuangan'],
  'bucket-arsip': ['Arsip_2024', 'Arsip_2025', 'Arsip_2026']
};

function initializeDatabase(dataDir) {
  const dbDir = path.join(dataDir, 'db');
  fs.mkdirSync(dbDir, { recursive: true });
  const db = new Database(path.join(dbDir, 'storage.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS buckets (
      name TEXT PRIMARY KEY,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS folders (
      bucket_name TEXT NOT NULL REFERENCES buckets(name) ON DELETE CASCADE,
      path TEXT NOT NULL,
      name TEXT NOT NULL,
      parent_path TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (bucket_name, path)
    );
    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bucket_name TEXT NOT NULL REFERENCES buckets(name) ON DELETE CASCADE,
      path TEXT NOT NULL,
      name TEXT NOT NULL,
      size INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (bucket_name, path, name)
    );
    CREATE INDEX IF NOT EXISTS idx_folders_parent
      ON folders(bucket_name, parent_path);
    CREATE INDEX IF NOT EXISTS idx_files_parent
      ON files(bucket_name, path);
  `);

  if (db.pragma('user_version', { simple: true }) === 0) {
    if (db.prepare('SELECT COUNT(*) AS count FROM buckets').get().count === 0) {
      const seed = db.transaction(() => {
        const addBucket = db.prepare('INSERT INTO buckets (name) VALUES (?)');
        const addFolder = db.prepare(
          'INSERT INTO folders (bucket_name, path, name, parent_path) VALUES (?, ?, ?, ?)'
        );
        for (const [bucket, folders] of Object.entries(SEED_BUCKETS)) {
          addBucket.run(bucket);
          for (const folder of folders) addFolder.run(bucket, folder, folder, '');
        }
      });
      seed();
    }
    db.pragma('user_version = 1');
  }

  const bucketsDir = path.join(dataDir, 'buckets');
  fs.mkdirSync(bucketsDir, { recursive: true });
  const bucketRows = db.prepare('SELECT name FROM buckets').all();
  const folderRows = db.prepare('SELECT bucket_name, path FROM folders').all();
  for (const bucket of bucketRows) {
    fs.mkdirSync(path.join(bucketsDir, bucket.name), { recursive: true });
  }
  for (const folder of folderRows) {
    fs.mkdirSync(path.join(bucketsDir, folder.bucket_name, ...folder.path.split('/')), { recursive: true });
  }

  return db;
}

module.exports = { initializeDatabase };
