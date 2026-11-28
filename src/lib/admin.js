import { sb } from './supabase';

const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const visitStats = (days = 14) => sb.rpc('admin_visit_stats', { p_days: days }).then(must);
export const ipSummary = (q = '', limit = 300) => sb.rpc('admin_ip_summary', { p_limit: limit, p_q: q }).then(must);
export const visitLog = (q = '', offset = 0, limit = 50) => sb.rpc('admin_visits', { p_limit: limit, p_offset: offset, p_q: q }).then(must);
export const purgeVisits = (days) => sb.rpc('admin_purge_visits', { older_than_days: days }).then(must);

export const toCsv = (rows, cols) =>
  [cols.join(','), ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');

export function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// "Mozilla/5.0 (iPhone…) Safari" -> "iPhone · Safari"
export function agent(ua = '') {
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iOS/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : /bot|crawl|spider/i.test(ua) ? 'Bot' : 'Other';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : /bot|crawl|spider/i.test(ua) ? 'Crawler' : '—';
  return `${os} · ${br}`;
}
