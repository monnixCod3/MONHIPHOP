// Tiny offline beat generator so every demo track is playable without audio files.
// Real uploads (blob URLs) always take priority over this.

const cache = new Map();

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

export function synthTrack(seed = 'demo', seconds = 16) {
  if (cache.has(seed)) return cache.get(seed);
  const sr = 22050;
  const n = sr * seconds;
  const out = new Float32Array(n);
  const r = rng(hash(seed));
  const bpm = 78 + Math.floor(r() * 26);
  const step = 60 / bpm / 4; // 16th note
  const root = 41.2 * Math.pow(2, Math.floor(r() * 7) / 12);
  const scale = [0, 3, 5, 7, 10, 12, 15];
  const kicks = [
    [0, 6, 10],
    [0, 3, 8, 11],
    [0, 7, 10, 14],
  ][Math.floor(r() * 3)];
  const bassSeq = Array.from({ length: 16 }, () => (r() < 0.45 ? scale[Math.floor(r() * 5)] : -1));
  bassSeq[0] = 0;
  const leadSeq = Array.from({ length: 16 }, () => (r() < 0.3 ? scale[2 + Math.floor(r() * 5)] : -1));

  const add = (start, len, fn, gain) => {
    const i0 = Math.floor(start * sr);
    const m = Math.floor(len * sr);
    for (let i = 0; i < m && i0 + i < n; i++) out[i0 + i] += fn(i / sr) * gain;
  };

  let seedN = hash(seed + 'noise');
  const noise = () => {
    seedN = (Math.imul(seedN, 1664525) + 1013904223) >>> 0;
    return seedN / 2147483648 - 1;
  };

  const steps = Math.floor(seconds / step);
  for (let s = 0; s < steps; s++) {
    const t0 = s * step;
    const p = s % 16;
    if (kicks.includes(p)) {
      add(t0, 0.28, (t) => Math.sin(2 * Math.PI * (45 * t + 75 * (1 - Math.exp(-t * 28)) / 28)) * Math.exp(-t * 11), 0.9);
    }
    if (p === 4 || p === 12) {
      add(t0, 0.22, (t) => (noise() * 0.7 + Math.sin(2 * Math.PI * 185 * t) * 0.5) * Math.exp(-t * 20), 0.5);
    }
    if (p % 2 === 0) {
      const open = p === 14;
      add(t0, open ? 0.18 : 0.05, (t) => noise() * Math.exp(-t * (open ? 18 : 70)), open ? 0.16 : 0.12 + ((p % 4) / 4) * 0.05);
    }
    if (bassSeq[p] >= 0) {
      const f = root * Math.pow(2, bassSeq[p] / 12);
      add(t0, step * 2.2, (t) => (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * Math.exp(-t * 4.5), 0.42);
    }
    if (leadSeq[p] >= 0 && s >= 16) {
      const f = root * 4 * Math.pow(2, leadSeq[p] / 12);
      add(t0, step * 3, (t) => (Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(2 * Math.PI * f * 2.01 * t) * 0.2) * Math.exp(-t * 7), 0.16);
    }
  }

  // soft clip + fade out last 0.4s so the loop never clicks
  let peak = 0;
  for (let i = 0; i < n; i++) {
    out[i] = Math.tanh(out[i] * 1.1);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const g = peak > 0 ? 0.85 / peak : 1;
  const fade = Math.floor(sr * 0.4);
  for (let i = 0; i < n; i++) {
    let v = out[i] * g;
    if (i > n - fade) v *= (n - i) / fade;
    out[i] = v;
  }

  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  dv.setUint32(4, 36 + n * 2, true);
  w(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  w(36, 'data');
  dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, out[i])) * 32767, true);

  const url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  cache.set(seed, url);
  return url;
}
