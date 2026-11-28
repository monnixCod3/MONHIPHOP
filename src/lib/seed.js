// Demo catalogue (fictional artists). Replace with your database; see README "Connect a backend".

const A = (id, name, role, bio, extra = {}) => ({
  id,
  name,
  role,
  bio,
  avatarUrl: null,
  coverUrl: null,
  verified: false,
  kyc: 'approved',
  email: null,
  links: {},
  createdAt: '2026-01-10',
  ...extra,
});

const T = (id, title, extra = {}) => ({ id, title, explicit: false, isrc: '', duration: null, audioName: '', audioUrl: '', ...extra });

const R = (id, artistId, title, type, genre, date, plays, tracks, extra = {}) => ({
  id,
  artistId,
  title,
  type,
  genre,
  releaseDate: date,
  coverUrl: '',
  coverW: 0,
  coverH: 0,
  tracks,
  stores: ['ytm', 'ytcid', 'spotify', 'apple'],
  splits: [{ id: id + '_s1', name: '', role: 'Artist', percent: 100 }],
  pOwner: 'MONSTATE',
  pYear: date.slice(0, 4),
  rightsConfirmed: true,
  status: 'live',
  rejectReason: '',
  plays,
  upc: '',
  createdAt: date,
  ...extra,
});

export const SEED = {
  v: 1,
  artists: [
    A('kyaikto-kid', 'Kyaikto Kid', 'Rapper · Mon State', 'Raised between the paddy fields and the pagoda lights. Heavy 808s, honest verses.', { verified: true }),
    A('salween-soul', 'Salween Soul', 'Singer · R&B', 'Late-night R&B from the river towns. Warm vocals over slow drums.', { verified: true }),
    A('mottama-wave', 'Mottama Wave', 'Producer · Electronic', 'Bass music built from field recordings of the Gulf of Mottama.'),
    A('thaton-tapes', 'Thaton Tapes', 'Beatmaker', 'Dusty loops, cassette hiss and boom-bap drums.'),
    A('golden-rock-crew', 'Golden Rock Crew', 'Collective · Hip-hop', 'Five voices, one balance. Cypher energy, studio polish.'),
    A('ye-town-flow', 'Ye Town Flow', 'Rapper', 'Fast, melodic and proudly local.'),
  ],
  releases: [
    R('night-market', 'kyaikto-kid', 'Night Market', 'EP', 'Hip-hop & Rap', '2026-09-12', 18420, [
      T('nm1', 'Night Market'), T('nm2', 'Paddy Lights'), T('nm3', 'No Brakes', { explicit: true }), T('nm4', 'Golden Hour'),
    ]),
    R('delta-dreams', 'salween-soul', 'Delta Dreams', 'Single', 'R&B & Soul', '2026-10-03', 12980, [T('dd1', 'Delta Dreams')]),
    R('tide-tables', 'mottama-wave', 'Tide Tables', 'EP', 'Electronic', '2026-08-21', 9640, [
      T('tt1', 'Low Tide'), T('tt2', 'Silt'), T('tt3', 'High Water'),
    ]),
    R('dusty-reels', 'thaton-tapes', 'Dusty Reels', 'Album', 'Hip-hop & Rap', '2026-07-04', 7310, [
      T('dr1', 'Reel One'), T('dr2', 'Cassette Rain'), T('dr3', 'Boom Street'), T('dr4', 'Needle Drop'), T('dr5', 'Closing Credits'),
    ]),
    R('five-voices', 'golden-rock-crew', 'Five Voices', 'Single', 'Hip-hop & Rap', '2026-10-24', 15210, [T('fv1', 'Five Voices', { explicit: true })]),
    R('ye-road', 'ye-town-flow', 'Ye Road', 'Single', 'Hip-hop & Rap', '2026-11-07', 6120, [T('yr1', 'Ye Road')]),
    R('river-letters', 'salween-soul', 'River Letters', 'EP', 'R&B & Soul', '2026-05-16', 8850, [
      T('rl1', 'Dear Salween'), T('rl2', 'Paper Boats'), T('rl3', 'Slow Current'),
    ]),
    R('pagoda-static', 'mottama-wave', 'Pagoda Static', 'Single', 'Electronic', '2026-11-14', 3980, [T('ps1', 'Pagoda Static')]),
    R('first-light', 'kyaikto-kid', 'First Light', 'Single', 'Hip-hop & Rap', '2026-03-02', 11300, [T('fl1', 'First Light')]),
    R('cypher-nights', 'golden-rock-crew', 'Cypher Nights', 'Mixtape', 'Hip-hop & Rap', '2026-02-14', 5440, [
      T('cn1', 'Cypher One'), T('cn2', 'Cypher Two', { explicit: true }), T('cn3', 'Cypher Three'),
    ]),
  ],
  likes: [],
  follows: [],
  history: [],
  payouts: [],
  session: null,
};
