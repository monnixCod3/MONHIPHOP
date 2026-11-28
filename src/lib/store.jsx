import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { isCloud, sb } from './supabase';
import * as cloud from './cloud';
import { SEED } from './seed';
import { TERMS } from '../config';
import { slug, uid } from './format';

// One store shared by MONSTATE MUSIC and MONSTATE Distribution.
// Distribution writes releases; a submitted release (status "review") appears on Music immediately,
// and an admin approval (status "live") releases it for store delivery. Sending it back hides it again.
// Persistence is localStorage for this first version. Swap `load`/`save` for your API (see README).

const KEY = 'monstate.v1';

const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return s;
  } catch {}
  const seed = structuredClone(SEED);
  // cloud mode: catalogue comes from Supabase, not the demo seed
  return isCloud ? { ...seed, artists: [], releases: [], payouts: [], session: null } : seed;
};

const save = (state) => {
  try {
    // blob: URLs die with the page, so don't persist them
    const clean = {
      ...state,
      releases: state.releases.map((r) => ({
        ...r,
        tracks: r.tracks.map((t) => ({ ...t, audioUrl: t.audioUrl?.startsWith('blob:') ? '' : t.audioUrl })),
      })),
    };
    localStorage.setItem(KEY, JSON.stringify(clean));
  } catch {}
};

const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

function reducer(s, a) {
  switch (a.type) {
    case 'hydrate':
      return { ...s, artists: a.artists, releases: a.releases, payouts: a.payouts, session: a.session };
    case 'like':
      return { ...s, likes: toggle(s.likes, a.id) };
    case 'follow':
      return { ...s, follows: toggle(s.follows, a.id) };
    case 'played': {
      const releases = a.count
        ? s.releases.map((r) => (r.id === a.releaseId ? { ...r, plays: r.plays + 1 } : r))
        : s.releases;
      const history = [a.key, ...s.history.filter((k) => k !== a.key)].slice(0, 30);
      return { ...s, releases, history };
    }
    case 'signIn': {
      if (a.admin) return { ...s, session: { role: 'admin', name: a.name || 'MONSTATE Admin' } };
      const email = a.email.trim().toLowerCase();
      let artist = s.artists.find((x) => x.email === email);
      let artists = s.artists;
      if (!artist) {
        let id = slug(a.name) || uid('artist');
        if (s.artists.some((x) => x.id === id)) id += '-' + Math.random().toString(36).slice(2, 5);
        artist = {
          id, name: a.name.trim(), role: 'Artist', bio: '', avatarUrl: null, coverUrl: null,
          verified: false, kyc: 'pending', email, links: {}, createdAt: new Date().toISOString().slice(0, 10),
        };
        artists = [...s.artists, artist];
      }
      return { ...s, artists, session: { role: 'artist', artistId: artist.id } };
    }
    case 'signOut':
      return { ...s, session: null };
    case 'updateArtist':
      return { ...s, artists: s.artists.map((x) => (x.id === a.id ? { ...x, ...a.patch } : x)) };
    case 'saveRelease': {
      const exists = s.releases.some((r) => r.id === a.release.id);
      return {
        ...s,
        releases: exists ? s.releases.map((r) => (r.id === a.release.id ? a.release : r)) : [a.release, ...s.releases],
      };
    }
    case 'deleteRelease':
      return { ...s, releases: s.releases.filter((r) => r.id !== a.id) };
    case 'setStatus':
      return {
        ...s,
        releases: s.releases.map((r) =>
          r.id === a.id ? { ...r, status: a.status, rejectReason: a.reason || '', upc: r.upc || (a.status === 'live' ? makeUpc() : r.upc) } : r,
        ),
      };
    case 'requestPayout':
      return { ...s, payouts: [{ id: uid('po'), artistId: a.artistId, amount: a.amount, status: 'requested', at: new Date().toISOString() }, ...s.payouts] };
    case 'setPayout':
      return { ...s, payouts: s.payouts.map((p) => (p.id === a.id ? { ...p, status: a.status } : p)) };
    case 'reset':
      return structuredClone(SEED);
    default:
      return s;
  }
}

const makeUpc = () => '8' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0');

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, localDispatch] = useReducer(reducer, null, load);
  useEffect(() => save(state), [state]);
  const ref = useRef(state);
  ref.current = state;

  const refresh = useCallback(async () => {
    const d = await cloud.load();
    localDispatch({ type: 'hydrate', ...d });
    return d.session;
  }, []);

  useEffect(() => {
    if (!isCloud) return;
    refresh().catch(console.error);
    const { data } = sb.auth.onAuthStateChange((ev) => {
      if (ev === 'SIGNED_OUT') localDispatch({ type: 'hydrate', artists: ref.current.artists, releases: ref.current.releases.filter((r) => r.status === 'live' || r.status === 'review'), payouts: [], session: null });
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  // same dispatch API as before; in cloud mode it also writes to Supabase
  const dispatch = useCallback((a) => {
    localDispatch(a);
    if (!isCloud) return;
    const fail = (e) => { console.error(e); window.alert('Cloud error: ' + (e.message || e)); refresh().catch(() => {}); };
    switch (a.type) {
      case 'saveRelease':
        cloud.saveRelease(a.release).then((r) => localDispatch({ type: 'saveRelease', release: r })).catch(fail); break;
      case 'deleteRelease': cloud.deleteRelease(a.id).catch(fail); break;
      case 'updateArtist': cloud.updateArtist(a.id, a.patch).catch(fail); break;
      case 'setStatus': cloud.setStatus(a.id, a.status, a.reason).then(refresh).catch(fail); break;
      case 'requestPayout': cloud.requestPayout(a.artistId, a.amount).then(refresh).catch(fail); break;
      case 'played': if (a.count) cloud.countPlay(a.releaseId); break;
      case 'signOut': cloud.signOut(); break;
    }
  }, [refresh]);

  const api = useMemo(() => {
    const artistById = (id) => state.artists.find((a) => a.id === id);
    const releaseById = (id) => state.releases.find((r) => r.id === id);
    // Shown on MONSTATE MUSIC: submitted (in review) + approved. Sent-back / draft releases stay hidden.
    const live = state.releases.filter((r) => r.status === 'live' || r.status === 'review');
    const me = state.session?.role === 'artist' ? artistById(state.session.artistId) : null;

    // flat playable track with display info
    const playable = (release, track) => {
      const artist = artistById(release.artistId);
      return {
        key: release.id + ':' + track.id,
        trackId: track.id,
        releaseId: release.id,
        title: track.title,
        artistId: release.artistId,
        artistName: artist?.name || 'Unknown artist',
        releaseTitle: release.title,
        coverUrl: release.coverUrl,
        explicit: track.explicit,
        audioUrl: track.audioUrl,
        seed: release.id + track.id,
      };
    };
    const playableRelease = (r) => r.tracks.map((t) => playable(r, t));
    const allPlayable = live.flatMap(playableRelease);
    const playableByKey = (key) => allPlayable.find((p) => p.key === key);

    // money
    const earnedFor = (artistId) =>
      state.releases
        .filter((r) => r.artistId === artistId && r.status === 'live')
        .reduce((sum, r) => sum + r.plays * TERMS.ratePerStream * (TERMS.artistShare / 100), 0);
    const payoutsFor = (artistId) => state.payouts.filter((p) => p.artistId === artistId);
    const balanceFor = (artistId) => earnedFor(artistId) - payoutsFor(artistId).reduce((s, p) => s + p.amount, 0);

    return { state, dispatch, refresh, me, live, artistById, releaseById, playable, playableRelease, allPlayable, playableByKey, earnedFor, payoutsFor, balanceFor };
  }, [state]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
