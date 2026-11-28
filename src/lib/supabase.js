import { createClient } from '@supabase/supabase-js';

// Cloud mode is on when VITE_CLOUD=true and both Supabase values are present at build time.
// The anon key is public by design: Row-Level Security in supabase/schema.sql protects the data.
// Calling Supabase directly (no proxy) lets the database see each visitor's real IP address.
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isCloud = import.meta.env.VITE_CLOUD === 'true' && Boolean(url && key);

export const sb = isCloud
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
