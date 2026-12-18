const state = { bucket: null, path: '', buckets: [], search: '', searchTimer: null };
const $ = (selector) => document.querySelector(selector);
const bucketList = $('#bucket-list');
const contentList = $('#content-list');
const searchInput = $('#search-input');
const modal = $('#modal-backdrop');
let modalResolver = null;

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Permintaan gagal.');
  return payload;
}

function showToast(message, isError = false) {
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' error' : ''}`;
  toast.textContent = message;
  $('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** index)).toLocaleString('id-ID', { maximumFractionDigits: 1 })} ${units[index]}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function appendHighlighted(container, text, keyword) {
  if (!keyword) {
    container.textContent = text;
    return;
  }
  const lower = text.toLocaleLowerCase();
  const index = lower.indexOf(keyword.toLocaleLowerCase());
  if (index < 0) {
    container.textContent = text;
    return;
  }
  container.append(document.createTextNode(text.slice(0, index)));
  const mark = makeElement('mark', '', text.slice(index, index + keyword.length));
  container.append(mark, document.createTextNode(text.slice(index + keyword.length)));
}

function renderBuckets() {
  bucketList.replaceChildren();
  for (const bucket of state.buckets) {
    const button = makeElement('button', `bucket-item${bucket.name === state.bucket ? ' active' : ''}`);
    button.type = 'button';
    const name = makeElement('span', 'bucket-name', bucket.name);
    const count = makeElement('span', 'bucket-count', `${bucket.file_count} file`);
    button.append(name, count);
    button.addEventListener('click', () => {
      state.bucket = bucket.name;
      state.path = '';
      clearSearch();
      refresh();
    });
    bucketList.append(button);
  }
}

function renderBreadcrumbs() {
  const container = $('#breadcrumbs');
  container.replaceChildren();
  if (!state.bucket) return;
  const parts = [state.bucket, ...state.path.split('/').filter(Boolean)];
  parts.forEach((part, index) => {
    if (index) container.append(makeElement('span', 'crumb-separator', '/'));
    const button = makeElement('button', `crumb${index === parts.length - 1 ? ' current' : ''}`, part);
    button.type = 'button';
    button.addEventListener('click', () => {
      state.path = parts.slice(1, index + 1).join('/');
      clearSearch();
      loadContent();
    });
    container.append(button);
  });
}

function makeIcon(kind, name) {
  if (kind === 'folder') return makeElement('span', 'file-icon folder', '▰');
  const extension = name.split('.').pop().toUpperCase();
  const icon = makeElement('span', 'file-icon', extension.slice(0, 4));
  return icon;
}

function addListHeader() {
  const header = makeElement('div', 'list-header');
  ['Nama', 'Ukuran', 'Tanggal diubah', 'Aksi'].forEach((label) => header.append(makeElement('span', '', label)));
  contentList.append(header);
}

function showEmpty(message, description = '') {
  contentList.replaceChildren();
  const empty = makeElement('div', 'empty-state');
  empty.append(makeElement('div', 'empty-symbol', '▱'));
  empty.append(makeElement('strong', '', message));
  if (description) empty.append(makeElement('p', '', description));
  contentList.append(empty);
}

function renderFolder(folder, searchResult = false, keyword = '') {
  const row = makeElement('div', 'item-row');
  const main = makeElement('div', 'item-main');
  main.append(makeIcon('folder', folder.name));
  const title = makeElement('button', 'item-name interactive');
  title.type = 'button';
  appendHighlighted(title, folder.name, keyword);
  title.addEventListener('click', () => {
    state.path = folder.path;
    clearSearch();
    loadContent();
  });
  const details = makeElement('div');
  details.append(title);
  if (searchResult) details.append(makeElement('div', 'item-subpath', `${state.bucket}/${folder.path}`));
  main.append(details);
  const size = makeElement('span', 'item-meta item-size', '—');
  const date = makeElement('span', 'item-meta item-date', formatDate(folder.created_at));
  const actions = makeElement('div', 'row-actions');
  if (!searchResult) {
    const remove = makeElement('button', 'icon-button delete', '⌫');
    remove.type = 'button';
    remove.title = 'Hapus folder';
    remove.addEventListener('click', async () => {
      if (!await askConfirmation('Hapus folder?', `Folder “${folder.name}” beserta seluruh isinya akan dihapus.`, 'Hapus')) return;
      try {
        await api(`/api/buckets/${encodeURIComponent(state.bucket)}/folders?path=${encodeURIComponent(folder.path)}`, { method: 'DELETE' });
        showToast('Folder berhasil dihapus.');
        await refresh();
      } catch (error) { showToast(error.message, true); }
    });
    actions.append(remove);
  }
  row.append(main, size, date, actions);
  return row;
}

function renderFile(file, searchResult = false, keyword = '') {
  const row = makeElement('div', 'item-row');
  const main = makeElement('div', 'item-main');
  main.append(makeIcon('file', file.name));
  const details = makeElement('div');
  const title = makeElement(searchResult ? 'button' : 'span', searchResult ? 'item-name interactive' : 'item-name');
  if (searchResult) {
    title.type = 'button';
    title.addEventListener('click', () => {
      state.path = file.path;
      clearSearch();
      loadContent();
    });
  }
  appendHighlighted(title, file.name, keyword);
  details.append(title);
  if (searchResult) {
    const fullPath = `${state.bucket}/${file.path ? `${file.path}/` : ''}${file.name}`;
    details.append(makeElement('div', 'item-subpath', fullPath));
  }
  main.append(details);
  const size = makeElement('span', 'item-meta item-size', formatBytes(file.size));
  const date = makeElement('span', 'item-meta item-date', formatDate(file.created_at));
  const actions = makeElement('div', 'row-actions');
  const download = makeElement('button', 'icon-button', '↓');
  download.type = 'button';
  download.title = 'Unduh file';
  download.addEventListener('click', () => {
    const fullPath = file.path ? `${file.path}/${file.name}` : file.name;
    window.location.href = `/api/buckets/${encodeURIComponent(state.bucket)}/download?path=${encodeURIComponent(fullPath)}`;
  });
  const remove = makeElement('button', 'icon-button delete', '⌫');
  remove.type = 'button';
  remove.title = 'Hapus file';
  remove.addEventListener('click', async () => {
    if (!await askConfirmation('Hapus file?', `File “${file.name}” akan dihapus permanen.`, 'Hapus')) return;
    const fullPath = file.path ? `${file.path}/${file.name}` : file.name;
    try {
      await api(`/api/buckets/${encodeURIComponent(state.bucket)}/files?path=${encodeURIComponent(fullPath)}`, { method: 'DELETE' });
      showToast('File berhasil dihapus.');
      await refresh();
    } catch (error) { showToast(error.message, true); }
  });
  actions.append(download, remove);
  row.append(main, size, date, actions);
  return row;
}

async function loadContent() {
  renderBreadcrumbs();
  const hint = `Seret file ke sini untuk mengunggah ke ${state.bucket || 'bucket'}/${state.path}`;
  $('#drop-hint').textContent = hint;
  $('#content-title').textContent = state.search ? `Hasil pencarian “${state.search}”` : (state.path.split('/').filter(Boolean).pop() || state.bucket || 'Pilih bucket');
  $('#location-label').textContent = state.search ? 'PENCARIAN' : 'PENYIMPANAN';
  if (!state.bucket) {
    $('#item-count').textContent = '';
    showEmpty('Pilih bucket', 'Pilih bucket di samping untuk melihat folder dan file.');
    return;
  }
  if (state.search) return loadSearchResults();
  try {
    const data = await api(`/api/buckets/${encodeURIComponent(state.bucket)}/list?path=${encodeURIComponent(state.path)}`);
    contentList.replaceChildren();
    $('#item-count').textContent = `${data.folders.length + data.files.length} item`;
    if (!data.folders.length && !data.files.length) {
      showEmpty('Folder ini kosong. Unggah file atau buat folder baru.');
      return;
    }
    addListHeader();
    for (const folder of data.folders) contentList.append(renderFolder(folder));
    for (const file of data.files) contentList.append(renderFile(file));
  } catch (error) {
    showToast(error.message, true);
    showEmpty('Konten tidak dapat dimuat.');
  }
}

async function loadSearchResults() {
  try {
    const result = await api(`/api/buckets/${encodeURIComponent(state.bucket)}/search?q=${encodeURIComponent(state.search)}`);
    contentList.replaceChildren();
    const total = result.files.length + result.folders.length;
    $('#item-count').textContent = `${total} hasil`;
    if (!total) {
      showEmpty(`Tidak ada hasil untuk '${state.search}'`);
      return;
    }
    addListHeader();
    for (const folder of result.folders) contentList.append(renderFolder(folder, true, state.search));
    for (const file of result.files) contentList.append(renderFile(file, true, state.search));
  } catch (error) {
    showToast(error.message, true);
    showEmpty('Pencarian tidak dapat dilakukan.');
  }
}

async function refresh() {
  try {
    const [bucketData, stats] = await Promise.all([api('/api/buckets'), api('/api/stats')]);
    state.buckets = bucketData.buckets;
    if (!state.buckets.some((bucket) => bucket.name === state.bucket)) {
      state.bucket = state.buckets[0] ? state.buckets[0].name : null;
      state.path = '';
    }
    renderBuckets();
    $('#storage-summary').textContent = `Total terpakai: ${formatBytes(stats.total_size)} di ${stats.bucket_count} bucket`;
    await loadContent();
  } catch (error) {
    showToast(error.message, true);
    showEmpty('Server tidak dapat dihubungi.', 'Pastikan layanan Bucket Storage sedang berjalan.');
  }
}

function clearSearch() {
  state.search = '';
  searchInput.value = '';
}

function openModal({ title, message, label = '', placeholder = '', submit = 'Lanjutkan', danger = false }) {
  $('#modal-title').textContent = title;
  $('#modal-message').textContent = message;
  $('#modal-input-label').textContent = label;
  $('#modal-input').value = '';
  $('#modal-input').placeholder = placeholder;
  $('#modal-input').disabled = !label;
  $('#modal-submit').textContent = submit;
  $('#modal-submit').classList.toggle('button-danger', danger);
  $('#modal-submit').classList.toggle('button-primary', !danger);
  modal.hidden = false;
  if (label) $('#modal-input').focus();
  else $('#modal-submit').focus();
  return new Promise((resolve) => { modalResolver = resolve; });
}

function closeModal(value = null) {
  modal.hidden = true;
  if (modalResolver) modalResolver(value);
  modalResolver = null;
}

function askConfirmation(title, message, submit = 'Hapus') {
  return openModal({ title, message, submit, danger: true });
}

$('#modal-form').addEventListener('submit', (event) => {
  event.preventDefault();
  closeModal($('#modal-input').disabled ? true : $('#modal-input').value.trim());
});
$('#modal-cancel').addEventListener('click', () => closeModal(null));
$('#modal-close').addEventListener('click', () => closeModal(null));
modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(null); });
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === 'Escape' && !modal.hidden) closeModal(null);
});

$('#create-bucket').addEventListener('click', async () => {
  const name = await openModal({
    title: 'Buat bucket baru',
    message: 'Gunakan huruf kecil, angka, dan tanda hubung. Nama tidak dapat diubah setelah dibuat.',
    label: 'Nama bucket',
    placeholder: 'contoh: bucket-penelitian',
    submit: 'Buat bucket'
  });
  if (name === null) return;
  if (!name) return showToast('Nama bucket wajib diisi.', true);
  try {
    const data = await api('/api/buckets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    state.bucket = data.bucket.name;
    state.path = '';
    showToast('Bucket berhasil dibuat.');
    await refresh();
  } catch (error) { showToast(error.message, true); }
});

$('#create-folder').addEventListener('click', async () => {
  if (!state.bucket) return showToast('Pilih bucket terlebih dahulu.', true);
  const name = await openModal({
    title: 'Buat folder baru',
    message: `Folder akan dibuat di ${state.bucket}/${state.path}`,
    label: 'Nama folder',
    placeholder: 'Nama folder',
    submit: 'Buat folder'
  });
  if (name === null) return;
  if (!name) return showToast('Nama folder wajib diisi.', true);
  try {
    await api(`/api/buckets/${encodeURIComponent(state.bucket)}/folders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: state.path, name })
    });
    showToast('Folder berhasil dibuat.');
    await refresh();
  } catch (error) { showToast(error.message, true); }
});

$('#delete-bucket').addEventListener('click', async () => {
  if (!state.bucket) return showToast('Pilih bucket terlebih dahulu.', true);
  if (!await askConfirmation('Hapus bucket?', `Bucket “${state.bucket}” dan seluruh isinya akan dihapus permanen.`, 'Hapus bucket')) return;
  try {
    await api(`/api/buckets/${encodeURIComponent(state.bucket)}`, { method: 'DELETE' });
    state.bucket = null;
    state.path = '';
    showToast('Bucket berhasil dihapus.');
    await refresh();
  } catch (error) { showToast(error.message, true); }
});

searchInput.addEventListener('input', () => {
  window.clearTimeout(state.searchTimer);
  state.searchTimer = window.setTimeout(() => {
    state.search = searchInput.value.trim();
    loadContent();
  }, 220);
});

function uploadFiles(files) {
  if (!files.length) return;
  if (!state.bucket) return showToast('Pilih bucket terlebih dahulu.', true);
  const formData = new FormData();
  for (const file of files) formData.append('files', file);
  const url = `/api/buckets/${encodeURIComponent(state.bucket)}/upload?path=${encodeURIComponent(state.path)}`;
  const progress = $('#upload-progress');
  progress.hidden = false;
  $('#progress-bar').style.width = '0%';
  $('#progress-label').textContent = `Mengunggah ${files.length} file…`;
  const request = new XMLHttpRequest();
  request.open('POST', url);
  request.upload.addEventListener('progress', (event) => {
    if (!event.lengthComputable) return;
    const percent = Math.round((event.loaded / event.total) * 100);
    $('#progress-bar').style.width = `${percent}%`;
    $('#progress-percent').textContent = `${percent}%`;
  });
  request.addEventListener('load', async () => {
    let payload = {};
    try { payload = JSON.parse(request.responseText); } catch {}
    progress.hidden = true;
    if (request.status < 200 || request.status >= 300) {
      showToast(payload.error || 'Unggahan gagal.', true);
      return;
    }
    showToast(payload.message || 'Unggahan berhasil.');
    await refresh();
  });
  request.addEventListener('error', () => {
    progress.hidden = true;
    showToast('Unggahan gagal karena koneksi terputus.', true);
  });
  request.send(formData);
}

$('#upload-trigger').addEventListener('click', () => $('#file-input').click());
$('#dropzone-browse').addEventListener('click', () => $('#file-input').click());
$('#file-input').addEventListener('change', (event) => {
  uploadFiles(Array.from(event.target.files));
  event.target.value = '';
});
const dropzone = $('#dropzone');
dropzone.addEventListener('dragover', (event) => { event.preventDefault(); dropzone.classList.add('drag-over'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
dropzone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropzone.classList.remove('drag-over');
  uploadFiles(Array.from(event.dataTransfer.files));
});
dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') $('#file-input').click();
});

refresh();
