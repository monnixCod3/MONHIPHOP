import { BRAND } from '../config';

// ---- tiny store-only ZIP writer (no dependency) ----
const T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = ~0; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };

function zip(files) {
  const enc = new TextEncoder(); const parts = []; const central = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name); const crc = crc32(f.data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true);
    parts.push(h.buffer, name, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, name);
    off += 30 + name.length + f.data.length;
  }
  const csize = central.reduce((s, p) => s + (p.byteLength ?? p.length), 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, e.buffer], { type: 'application/zip' });
}

const safe = (s) => String(s || 'untitled').replace(/[^\w.-]+/g, '_').slice(0, 60);
const ext = (url, fallback) => (url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i)?.[1] || fallback).toLowerCase();
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

async function bytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not download ' + url);
  return new Uint8Array(await res.arrayBuffer());
}

// Builds <release>.zip: cover, audio (01-title.ext), metadata.json, tracks.csv
export async function exportReleasePackage(release, artist) {
  const enc = new TextEncoder();
  const dir = safe(`${artist?.name}-${release.title}`) + '/';
  const files = [];
  if (release.coverUrl) files.push({ name: dir + 'cover.' + (release.coverUrl.startsWith('data:image/png') ? 'png' : ext(release.coverUrl, 'jpg')), data: await bytes(release.coverUrl) });
  const rows = [['track_no', 'title', 'isrc', 'explicit', 'duration_sec', 'audio_file']];
  for (const [i, t] of release.tracks.entries()) {
    const n = String(i + 1).padStart(2, '0');
    let file = '';
    if (t.audioUrl && !t.audioUrl.startsWith('blob:')) {
      file = `audio/${n}-${safe(t.title)}.${ext(t.audioUrl, 'wav')}`;
      files.push({ name: dir + file, data: await bytes(t.audioUrl) });
    }
    rows.push([n, t.title, t.isrc, t.explicit ? 'yes' : 'no', Math.round(t.duration || 0), file]);
  }
  files.push({ name: dir + 'tracks.csv', data: enc.encode(rows.map((r) => r.map(csvCell).join(',')).join('\n')) });
  const meta = {
    label: BRAND.label, artist: artist?.name, title: release.title, type: release.type, genre: release.genre,
    releaseDate: release.releaseDate, upc: release.upc, pLine: `${release.pYear} ${release.pOwner}`,
    stores: release.stores, splits: release.splits,
    tracks: release.tracks.map(({ id, title, isrc, explicit, duration }) => ({ id, title, isrc, explicit, duration })),
    exportedAt: new Date().toISOString(),
  };
  files.push({ name: dir + 'metadata.json', data: enc.encode(JSON.stringify(meta, null, 2)) });
  const blob = zip(files);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = safe(dir) + '.zip'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
