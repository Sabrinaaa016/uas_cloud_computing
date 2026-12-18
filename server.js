require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { initializeDatabase } = require('./src/db');
const { HttpError } = require('./src/utils');
const { registerBucketRoutes } = require('./src/routes/buckets');
const { createFoldersRouter } = require('./src/routes/folders');
const { createFilesRouter } = require('./src/routes/files');
const { createSearchRouter } = require('./src/routes/search');

const app = express();
const port = Number(process.env.PORT || 3000);
const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB || 25);
const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT tidak valid.');
if (!Number.isFinite(maxFileSizeMb) || maxFileSizeMb <= 0) {
  throw new Error('MAX_FILE_SIZE_MB harus berupa angka positif.');
}

fs.mkdirSync(dataDir, { recursive: true });
const bucketsDir = path.join(dataDir, 'buckets');
fs.mkdirSync(bucketsDir, { recursive: true });
const db = initializeDatabase(dataDir);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  db.prepare('SELECT 1').get();
  res.json({ status: 'ok' });
});
app.get('/api/stats', (_req, res) => {
  const stats = db.prepare(`
    SELECT COUNT(DISTINCT b.name) AS bucket_count,
      COALESCE(SUM(f.size), 0) AS total_size
    FROM buckets b LEFT JOIN files f ON f.bucket_name = b.name
  `).get();
  res.json(stats);
});

registerBucketRoutes(app, db, bucketsDir);
app.use('/api/buckets', createFoldersRouter(db, bucketsDir));
app.use('/api/buckets', createFilesRouter(db, bucketsDir, maxFileSizeMb * 1024 * 1024));
app.use('/api/buckets', createSearchRouter(db));
app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint API tidak ditemukan.' }));

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? `Ukuran file melebihi batas ${maxFileSizeMb} MB.`
      : 'Unggahan file tidak valid atau terlalu banyak.';
    return res.status(400).json({ error: message });
  }
  if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY' || error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'Nama sudah digunakan.' });
  }
  console.error(error);
  res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Bucket Storage berjalan pada port ${port}`);
});
