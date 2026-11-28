// Deterministic generated artwork (SVG data URI) so the demo needs no image files.

const hash = (s) => {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
};

const rng = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const PALETTES = [
  ['#ff2a45', '#5c0b1a', '#d4a64a'],
  ['#d4a64a', '#2a1d08', '#ff2a45'],
  ['#1b1b22', '#ff2a45', '#f2f0ea'],
  ['#2b1b3a', '#ff2a45', '#d4a64a'],
  ['#0e0e10', '#d4a64a', '#ff2a45'],
  ['#3a0f1a', '#f2f0ea', '#d4a64a'],
  ['#142a2a', '#d4a64a', '#ff2a45'],
];

const cache = new Map();

export function coverArt(seed = 'x', glyph = '') {
  const key = seed + '|' + glyph;
  if (cache.has(key)) return cache.get(key);
  const r = rng(hash(seed));
  const [bg, a, b] = PALETTES[Math.floor(r() * PALETTES.length)];
  const kind = Math.floor(r() * 4);
  let shapes = '';
  if (kind === 0) {
    shapes = `<circle cx="${180 + r() * 240}" cy="${180 + r() * 240}" r="${150 + r() * 120}" fill="${a}" opacity=".9"/>
      <circle cx="${300 + r() * 200}" cy="${300 + r() * 200}" r="${60 + r() * 90}" fill="${b}"/>`;
  } else if (kind === 1) {
    for (let i = 0; i < 9; i++) {
      shapes += `<rect x="${i * 70 - 20}" y="-50" width="34" height="700" fill="${i % 2 ? a : b}" opacity=".85" transform="rotate(${18 + r() * 8} 300 300)"/>`;
    }
  } else if (kind === 2) {
    for (let i = 0; i < 6; i++) {
      shapes += `<circle cx="300" cy="300" r="${40 + i * 48}" fill="none" stroke="${i % 2 ? a : b}" stroke-width="${10 + r() * 14}" opacity=".9"/>`;
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const h = 60 + r() * 380;
      shapes += `<rect x="${i * 50}" y="${600 - h}" width="38" height="${h}" fill="${i % 3 ? a : b}" opacity=".9"/>`;
    }
  }
  const letter = glyph
    ? `<text x="300" y="390" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="260" fill="#fff" opacity=".92">${glyph
        .slice(0, 2)
        .toUpperCase()
        .replace(/[<>&]/g, '')}</text>`
    : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="${bg}"/>${shapes}<rect width="600" height="600" fill="url(#g)"/>${letter}<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs></svg>`;
  const uri = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  cache.set(key, uri);
  return uri;
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

// Reads an image File, returns a small JPEG data URL (fits in localStorage) + original size.
export function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const max = 640;
      const k = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve({ dataUrl: c.toDataURL('image/jpeg', 0.86), width: w, height: h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file is not a readable image.'));
    };
    img.src = url;
  });
}
