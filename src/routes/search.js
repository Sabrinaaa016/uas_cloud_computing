const express = require('express');
const { HttpError } = require('../utils');
const { requireBucket } = require('./buckets');

function createSearchRouter(db) {
  const router = express.Router();
  router.get('/:bucket/search', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query) throw new HttpError(400, 'Masukkan kata kunci pencarian.');
    if (query.length > 200) throw new HttpError(400, 'Kata kunci terlalu panjang.');

    const files = db.prepare(`
      SELECT name, path, size, mime_type, created_at FROM files
      WHERE bucket_name = ? AND instr(lower(name), lower(?)) > 0
      ORDER BY name COLLATE NOCASE
      LIMIT 200
    `).all(bucket.name, query);
    const folders = db.prepare(`
      SELECT name, path, created_at FROM folders
      WHERE bucket_name = ? AND instr(lower(name), lower(?)) > 0
      ORDER BY path COLLATE NOCASE
      LIMIT 200
    `).all(bucket.name, query);
    res.json({ query, files, folders });
  });
  return router;
}

module.exports = { createSearchRouter };
