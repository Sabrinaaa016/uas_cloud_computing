const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { HttpError, normalizeRelativePath, safeJoin, sanitizeName } = require('../utils');

const router = express.Router();
const BUCKET_PATTERN = /^[a-z0-9][a-z0-9-]{0,62}$/;

function requireBucket(db, name) {
  const bucket = db.prepare('SELECT name FROM buckets WHERE name = ?').get(name);
  if (!bucket) throw new HttpError(404, 'Bucket tidak ditemukan.');
  return bucket;
}

function registerBucketRoutes(app, db, bucketsDir) {
  router.get('/', (_req, res) => {
    const buckets = db.prepare(`
      SELECT b.name, b.created_at,
        COUNT(f.id) AS file_count,
        COALESCE(SUM(f.size), 0) AS total_size
      FROM buckets b
      LEFT JOIN files f ON f.bucket_name = b.name
      GROUP BY b.name
      ORDER BY b.name
    `).all();
    res.json({ buckets });
  });

  router.post('/', (req, res) => {
    const name = sanitizeName(req.body && req.body.name, 'Nama bucket');
    if (name !== name.toLowerCase() || !BUCKET_PATTERN.test(name)) {
      throw new HttpError(400, 'Nama bucket harus berupa huruf kecil, angka, dan tanda hubung.');
    }
    if (db.prepare('SELECT 1 FROM buckets WHERE name = ?').get(name)) {
      throw new HttpError(409, 'Nama bucket sudah digunakan.');
    }
    const bucketDir = safeJoin(bucketsDir, name);
    fs.mkdirSync(bucketDir, { recursive: true });
    try {
      db.prepare('INSERT INTO buckets (name) VALUES (?)').run(name);
    } catch (error) {
      fs.rmSync(bucketDir, { recursive: true, force: true });
      throw error;
    }
    res.status(201).json({ bucket: { name, file_count: 0, total_size: 0 } });
  });

  router.delete('/:bucket', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    fs.rmSync(safeJoin(bucketsDir, bucket.name), { recursive: true, force: true });
    db.prepare('DELETE FROM buckets WHERE name = ?').run(bucket.name);
    res.json({ message: 'Bucket dan seluruh isinya berhasil dihapus.' });
  });

  router.get('/:bucket/list', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const relativePath = normalizeRelativePath(req.query.path || '');
    const exists = relativePath === '' || db.prepare(
      'SELECT 1 FROM folders WHERE bucket_name = ? AND path = ?'
    ).get(bucket.name, relativePath);
    if (!exists) throw new HttpError(404, 'Folder tidak ditemukan.');

    const folders = db.prepare(`
      SELECT name, path, created_at FROM folders
      WHERE bucket_name = ? AND parent_path = ?
      ORDER BY name COLLATE NOCASE
    `).all(bucket.name, relativePath);
    const files = db.prepare(`
      SELECT name, path, size, mime_type, created_at FROM files
      WHERE bucket_name = ? AND path = ?
      ORDER BY name COLLATE NOCASE
    `).all(bucket.name, relativePath);
    res.json({ bucket: bucket.name, path: relativePath, folders, files });
  });

  app.use('/api/buckets', router);
}

module.exports = { registerBucketRoutes, requireBucket };
