const express = require('express');
const fs = require('node:fs');
const { HttpError, normalizeRelativePath, safeJoin, sanitizeName } = require('../utils');
const { requireBucket } = require('./buckets');

function createFoldersRouter(db, bucketsDir) {
  const router = express.Router();

  router.post('/:bucket/folders', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const parentPath = normalizeRelativePath(req.body && req.body.path || '');
    const name = sanitizeName(req.body && req.body.name, 'Nama folder');
    const parentExists = parentPath === '' || db.prepare(
      'SELECT 1 FROM folders WHERE bucket_name = ? AND path = ?'
    ).get(bucket.name, parentPath);
    if (!parentExists) throw new HttpError(404, 'Folder induk tidak ditemukan.');

    const relativePath = parentPath ? `${parentPath}/${name}` : name;
    if (db.prepare('SELECT 1 FROM folders WHERE bucket_name = ? AND path = ?').get(bucket.name, relativePath)) {
      throw new HttpError(409, 'Folder dengan nama tersebut sudah ada.');
    }
    if (db.prepare('SELECT 1 FROM files WHERE bucket_name = ? AND path = ? AND name = ?')
      .get(bucket.name, parentPath, name)) {
      throw new HttpError(409, 'Nama tersebut sudah digunakan oleh file.');
    }

    const folderDir = safeJoin(bucketsDir, bucket.name, relativePath);
    fs.mkdirSync(folderDir);
    try {
      db.prepare(`
        INSERT INTO folders (bucket_name, path, name, parent_path)
        VALUES (?, ?, ?, ?)
      `).run(bucket.name, relativePath, name, parentPath);
    } catch (error) {
      fs.rmSync(folderDir, { recursive: true, force: true });
      throw error;
    }
    res.status(201).json({ folder: { name, path: relativePath } });
  });

  router.delete('/:bucket/folders', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const relativePath = normalizeRelativePath(req.query.path || '');
    if (!relativePath) throw new HttpError(400, 'Folder utama bucket tidak dapat dihapus.');
    const exists = db.prepare('SELECT 1 FROM folders WHERE bucket_name = ? AND path = ?')
      .get(bucket.name, relativePath);
    if (!exists) throw new HttpError(404, 'Folder tidak ditemukan.');

    fs.rmSync(safeJoin(bucketsDir, bucket.name, relativePath), { recursive: true, force: true });
    const descendantPrefix = `${relativePath}/`;
    const removeMetadata = db.transaction(() => {
      db.prepare(`DELETE FROM files WHERE bucket_name = ? AND
        (path = ? OR substr(path, 1, length(?)) = ?)`)
        .run(bucket.name, relativePath, descendantPrefix, descendantPrefix);
      db.prepare(`DELETE FROM folders WHERE bucket_name = ? AND
        (path = ? OR substr(path, 1, length(?)) = ?)`)
        .run(bucket.name, relativePath, descendantPrefix, descendantPrefix);
    });
    removeMetadata();
    res.json({ message: 'Folder dan seluruh isinya berhasil dihapus.' });
  });

  return router;
}

module.exports = { createFoldersRouter };
