const path = require('node:path');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sanitizeName(value, label = 'Nama') {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${label} tidak valid.`);
  }

  const name = value.trim();
  if (
    !name ||
    name.length > 255 ||
    name === '.' ||
    name === '..' ||
    /[<>:"/\\|?*\x00-\x1f]/.test(name) ||
    /[. ]$/.test(name) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)
  ) {
    throw new HttpError(400, `${label} tidak valid.`);
  }

  return name;
}

function normalizeRelativePath(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || value.includes('\\') || value.includes('\0')) {
    throw new HttpError(400, 'Path tidak valid.');
  }
  if (path.posix.isAbsolute(value) || /^[a-zA-Z]:/.test(value)) {
    throw new HttpError(400, 'Path absolut tidak diizinkan.');
  }

  const trimmed = value.replace(/\/+$/, '');
  if (!trimmed) return '';
  const parts = trimmed.split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) {
    throw new HttpError(400, 'Path tidak valid.');
  }
  return parts.map((part) => sanitizeName(part, 'Nama folder')).join('/');
}

function safeJoin(root, ...segments) {
  const resolvedRoot = path.resolve(root);
  const target = path.resolve(resolvedRoot, ...segments);
  const relative = path.relative(resolvedRoot, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new HttpError(400, 'Path tidak valid.');
  }
  return target;
}

module.exports = { HttpError, normalizeRelativePath, safeJoin, sanitizeName };
