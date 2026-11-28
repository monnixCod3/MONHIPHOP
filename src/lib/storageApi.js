import { sb } from './supabase';

export const BUCKETS = [
  { id: 'files', label: 'Site files', hint: 'Admin-managed assets' },
  { id: 'covers', label: 'Covers', hint: 'Artist cover art' },
  { id: 'audio', label: 'Audio', hint: 'Artist audio files' },
];
export const PLACEHOLDER = '.emptyFolderPlaceholder';

const join = (a, b) => (a ? a + '/' + b : b);
const store = (b) => sb.storage.from(b);

// Storage keys must be ASCII-safe: keep letters, digits, . _ - ( ) and turn the rest into "-".
export const safeName = (n) =>
  String(n).normalize('NFKD').replace(/[^\w.()\-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '') || 'file';

export async function list(bucket, prefix) {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await store(bucket).list(prefix, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error;
    out.push(...data);
    if (data.length < 100) break;
  }
  return out
    .filter((x) => x.name !== PLACEHOLDER)
    .map((x) => ({
      name: x.name,
      path: join(prefix, x.name),
      folder: x.id === null,
      size: x.metadata?.size ?? 0,
      type: x.metadata?.mimetype || '',
      updated: x.updated_at || x.created_at || null,
    }));
}

// every object path under a folder (including placeholders)
export async function walk(bucket, prefix) {
  const out = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await store(bucket).list(prefix, { limit: 100, offset });
    if (error) throw error;
    for (const x of data) {
      if (x.id === null) out.push(...(await walk(bucket, join(prefix, x.name))));
      else out.push(join(prefix, x.name));
    }
    if (data.length < 100) break;
  }
  return out;
}

export async function upload(bucket, path, file) {
  const { error } = await store(bucket).upload(path, file, { upsert: false, contentType: file.type || 'application/octet-stream', cacheControl: '3600' });
  if (error) throw error;
}

export async function makeFolder(bucket, path) {
  const { error } = await store(bucket).upload(join(path, PLACEHOLDER), new Blob([''], { type: 'text/plain' }), { upsert: true, contentType: 'text/plain' });
  if (error) throw error;
}

// remove files and/or whole folders; reports progress as (done, total)
export async function remove(bucket, items, onProgress = () => {}) {
  const paths = [];
  for (const it of items) {
    if (it.folder) paths.push(...(await walk(bucket, it.path)));
    else paths.push(it.path);
  }
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await store(bucket).remove(paths.slice(i, i + 100));
    if (error) throw error;
    onProgress(Math.min(i + 100, paths.length), paths.length);
  }
  return paths.length;
}

// move / rename a file or a folder (folders are moved object by object)
export async function move(bucket, item, destPath, onProgress = () => {}) {
  if (!item.folder) {
    const { error } = await store(bucket).move(item.path, destPath);
    if (error) throw error;
    return 1;
  }
  if (destPath === item.path || destPath.startsWith(item.path + '/')) throw new Error('Cannot move a folder into itself.');
  const paths = await walk(bucket, item.path);
  if (!paths.length) await makeFolder(bucket, destPath);
  for (const [i, p] of paths.entries()) {
    const { error } = await store(bucket).move(p, destPath + p.slice(item.path.length));
    if (error) throw error;
    onProgress(i + 1, paths.length);
  }
  return paths.length;
}

export const publicUrl = (bucket, path, download = false) =>
  store(bucket).getPublicUrl(path, download ? { download: true } : undefined).data.publicUrl;

export const exists = async (bucket, path) => {
  const i = path.lastIndexOf('/');
  const { data } = await store(bucket).list(i < 0 ? '' : path.slice(0, i), { limit: 1, search: path.slice(i + 1) });
  return Boolean(data?.some((x) => x.name === path.slice(i + 1)));
};

export const fmtSize = (n) => {
  n = Number(n) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
};

// Read a drop event, including whole dragged folders, into [{ file, rel }]
export async function filesFromDrop(dt) {
  const out = [];
  const walkEntry = async (entry, base) => {
    if (entry.isFile) {
      const file = await new Promise((res, rej) => entry.file(res, rej));
      out.push({ file, rel: base + entry.name });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const e of batch) await walkEntry(e, base + entry.name + '/');
      }
    }
  };
  const entries = [...(dt.items || [])].map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.length) for (const e of entries) await walkEntry(e, '');
  else for (const f of dt.files || []) out.push({ file: f, rel: f.name });
  return out;
}
