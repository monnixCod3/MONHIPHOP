import { sb, isCloud } from './supabase';

// First-party page-view log. The server (Postgres log_visit) records the visitor IP address.
const sid = () => {
  try {
    let s = sessionStorage.getItem('mh_sid');
    if (!s) {
      s = (crypto.randomUUID && crypto.randomUUID()) || String(Math.random()).slice(2) + Date.now();
      sessionStorage.setItem('mh_sid', s);
    }
    return s;
  } catch {
    return 'no-storage';
  }
};

export function trackVisit(path) {
  if (!isCloud || path.startsWith('/admin')) return; // never log the admin's own browsing
  sb.rpc('log_visit', { p_path: path.slice(0, 300), p_ref: (document.referrer || '').slice(0, 300), p_sid: sid() }).then(
    () => {},
    () => {},
  );
}
