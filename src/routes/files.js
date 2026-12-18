const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');
const { HttpError, normalizeRelativePath, safeJoin, sanitizeName } = require('../utils');
const { requireBucket } = require('./buckets');

const ALLOWED_TYPES = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg'
};

function createFilesRouter(db, bucketsDir, maxFileSize) {
  const router = express.Router();
  const tempDir = path.join(path.dirname(bucketsDir), 'tmp');
  fs.mkdirSync(tempDir, { recursive: true });
  const upload = multer({
    storage: multer.diskStorage({
      destination: tempDir,
      filename: (_req, _file, callback) => callback(null, crypto.randomUUID())
    }),
    limits: { fileSize: maxFileSize, files: 30 },
    fileFilter: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_TYPES[extension] || file.mimetype.toLowerCase() !== ALLOWED_TYPES[extension]) {
        return callback(new HttpError(400, 'Jenis file tidak diizinkan. Gunakan PDF, DOCX, XLSX, atau JPG.'));
      }
      callback(null, true);
    }
  });

  router.post('/:bucket/upload', upload.array('files', 30), (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const relativePath = normalizeRelativePath(req.query.path || '');
    const folderExists = relativePath === '' || db.prepare(
      'SELECT 1 FROM folders WHERE bucket_name = ? AND path = ?'
    ).get(bucket.name, relativePath);
    if (!folderExists) throw new HttpError(404, 'Folder tujuan tidak ditemukan.');
    if (!req.files || req.files.length === 0) throw new HttpError(400, 'Pilih setidaknya satu file untuk diunggah.');

    const directory = safeJoin(bucketsDir, bucket.name, relativePath);
    fs.mkdirSync(directory, { recursive: true });
    const existing = new Set([
      ...db.prepare('SELECT name FROM files WHERE bucket_name = ? AND path = ?')
        .all(bucket.name, relativePath).map((row) => row.name.toLowerCase()),
      ...fs.readdirSync(directory).map((name) => name.toLowerCase())
    ]);
    const saved = [];
    const createdPaths = [];

    try {
      for (const file of req.files) {
        const originalName = sanitizeName(file.originalname, 'Nama file');
        const extension = path.extname(originalName);
        const stem = originalName.slice(0, -extension.length);
        let candidate = originalName;
        let suffix = 1;
        while (existing.has(candidate.toLowerCase())) {
          candidate = `${stem} (${suffix})${extension}`;
          suffix += 1;
        }
        existing.add(candidate.toLowerCase());

        const destination = safeJoin(directory, candidate);
        fs.renameSync(file.path, destination);
        createdPaths.push(destination);
        db.prepare(`
          INSERT INTO files (bucket_name, path, name, size, mime_type)
          VALUES (?, ?, ?, ?, ?)
        `).run(bucket.name, relativePath, candidate, file.size, file.mimetype);
        saved.push({
          name: candidate,
          path: relativePath,
          size: file.size,
          mime_type: file.mimetype
        });
      }
    } catch (error) {
      for (const destination of createdPaths) fs.rmSync(destination, { force: true });
      for (const file of req.files) {
        if (file.path) fs.rmSync(file.path, { force: true });
      }
      for (const file of saved) {
        db.prepare('DELETE FROM files WHERE bucket_name = ? AND path = ? AND name = ?')
          .run(bucket.name, relativePath, file.name);
      }
      throw error;
    }
    res.status(201).json({ message: `${saved.length} file berhasil diunggah.`, files: saved });
  });

  router.get('/:bucket/download', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const filePath = normalizeRelativePath(req.query.path || '');
    const separator = filePath.lastIndexOf('/');
    const parentPath = separator < 0 ? '' : filePath.slice(0, separator);
    const name = separator < 0 ? filePath : filePath.slice(separator + 1);
    if (!name) throw new HttpError(400, 'Path file tidak valid.');
    const file = db.prepare(`
      SELECT name FROM files WHERE bucket_name = ? AND path = ? AND name = ?
    `).get(bucket.name, parentPath, name);
    if (!file) throw new HttpError(404, 'File tidak ditemukan.');
    const fileOnDisk = safeJoin(bucketsDir, bucket.name, parentPath, name);
    res.download(fileOnDisk, name, (error) => {
      if (error && !res.headersSent) res.status(500).json({ error: 'File gagal diunduh.' });
    });
  });

  router.delete('/:bucket/files', (req, res) => {
    const bucket = requireBucket(db, req.params.bucket);
    const filePath = normalizeRelativePath(req.query.path || '');
    const separator = filePath.lastIndexOf('/');
    const parentPath = separator < 0 ? '' : filePath.slice(0, separator);
    const name = separator < 0 ? filePath : filePath.slice(separator + 1);
    if (!name) throw new HttpError(400, 'Path file tidak valid.');
    const file = db.prepare(`
      SELECT name FROM files WHERE bucket_name = ? AND path = ? AND name = ?
    `).get(bucket.name, parentPath, name);
    if (!file) throw new HttpError(404, 'File tidak ditemukan.');
    fs.rmSync(safeJoin(bucketsDir, bucket.name, parentPath, name), { force: true });
    db.prepare('DELETE FROM files WHERE bucket_name = ? AND path = ? AND name = ?')
      .run(bucket.name, parentPath, name);
    res.json({ message: 'File berhasil dihapus.' });
  });

  return router;
}

module.exports = { createFilesRouter };
