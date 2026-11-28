import { sb } from './supabase';
import { slug, uid } from './format';

// files picked in the wizard, keyed by their temporary blob: URL
const pending = new Map();
export const registerFile = (url, file) => pending.set(url, file);

const toArtist = (a) => ({
  id: a.id, name: a.name, role: a.role, bio: a.bio, avatarUrl: a.avatar_url, coverUrl: a.cover_url,
  verified: a.verified, kyc: a.kyc, email: a.email, links: a.links || {}, createdAt: a.created_at,
});
const toRelease = (r) => ({ ...r.data, id: r.id, artistId: r.artist_id, status: r.status, plays: Number(r.plays), upc: r.upc || '', rejectReason: r.reject_reason || '', createdAt: r.created_at?.slice(0, 10) });
const toPayout = (p) => ({ id: p.id, artistId: p.artist_id, amount: Number(p.amount), status: p.status, at: p.at });

const must = ({ data, error }) => { if (error) throw error; return data; };

async function upload(bucket, uidStr, file, ext) {
  const path = `${uidStr}/${uid('f')}.${ext}`;
  must(await sb.storage.from(bucket).upload(path, file, { contentType: file.type || undefined, upsert: false }));
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function dataUrlToBlob(d) { return (await fetch(d)).blob(); }

export async function load() {
  const { data: { session } } = await sb.auth.getSession();
  const user = session?.user || null;
  const [artists, releases, payouts] = await Promise.all([
    sb.from('artists').select('*').then(must),
    sb.from('releases').select('*').order('created_at', { ascending: false }).then(must),
    sb.from('payouts').select('*').order('at', { ascending: false }).then(must),
  ]);
  let me = artists.find((a) => a.user_id === user?.id);
  let admin = false;
  if (user) {
    admin = Boolean((await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()).data);
    if (!me && !admin) {
      // first sign-in after email confirmation: create the artist profile now
      const name = (user.user_metadata?.name || user.email.split('@')[0]).trim();
      let id = slug(name) || uid('artist');
      if (artists.some((a) => a.id === id)) id += '-' + Math.random().toString(36).slice(2, 5);
      me = must(await sb.from('artists').insert({ id, user_id: user.id, name, email: user.email }).select().single());
      artists.push(me);
    }
  }
  return {
    artists: artists.map(toArtist), releases: releases.map(toRelease), payouts: payouts.map(toPayout),
    session: !user ? null : admin ? { role: 'admin', name: 'MONSTATE Admin' } : { role: 'artist', artistId: me.id },
  };
}

export const signUp = async (name, email, password) => {
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
  if (error) throw error;
  return { needsConfirm: !data.session };
};
export const signIn = async (email, password) => must(await sb.auth.signInWithPassword({ email, password }));
export const signOut = () => sb.auth.signOut();

export async function updateArtist(id, patch) {
  const row = {};
  if ('name' in patch) row.name = patch.name;
  if ('role' in patch) row.role = patch.role;
  if ('bio' in patch) row.bio = patch.bio;
  if ('avatarUrl' in patch) row.avatar_url = patch.avatarUrl;
  if ('coverUrl' in patch) row.cover_url = patch.coverUrl;
  if ('links' in patch) row.links = patch.links;
  must(await sb.from('artists').update(row).eq('id', id));
}

// uploads cover + audio to Storage, then saves the release row. Returns the release with real URLs.
export async function saveRelease(release) {
  const { data: { user } } = await sb.auth.getUser();
  const r = structuredClone(release);
  if (r.coverUrl?.startsWith('data:')) {
    const blob = await dataUrlToBlob(r.coverUrl);
    r.coverUrl = await upload('covers', user.id, blob, blob.type === 'image/png' ? 'png' : 'jpg');
  }
  for (const t of r.tracks) {
    if (t.audioUrl?.startsWith('blob:')) {
      const f = pending.get(t.audioUrl);
      if (!f) throw new Error(`Re-select the audio file for “${t.title || 'track'}”.`);
      t.audioUrl = await upload('audio', user.id, f, (f.name.split('.').pop() || 'wav').toLowerCase());
    }
  }
  const { id, artistId, status, plays, upc, rejectReason, createdAt, ...data } = r;
  must(await sb.from('releases').upsert({ id, artist_id: artistId, status, data }));
  return r;
}

export const deleteRelease = async (id) => must(await sb.from('releases').delete().eq('id', id));
export const setStatus = async (id, status, reason = '') => must(await sb.rpc('admin_set_status', { rid: id, st: status, reason }));
export const requestPayout = async (artistId, amount) => must(await sb.from('payouts').insert({ id: uid('po'), artist_id: artistId, amount }));
export const countPlay = (id) => sb.rpc('count_play', { rid: id });

export const adminSetArtist = async (id, verified, kyc) => must(await sb.rpc('admin_set_artist', { aid: id, is_verified: verified, kyc_status: kyc }));
export const adminSetPayout = async (id, status) => must(await sb.rpc('admin_set_payout', { pid: id, st: status }));
