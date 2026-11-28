// One place for brand + business settings. Edit these, not the components.

export const SITE = { url: 'https://monhiphop.de5.net', domain: 'monhiphop.de5.net' };

export const BRAND = {
  name: 'MONSTATE',
  music: 'MONSTATE MUSIC',
  dist: 'MONSTATE Distribution',
  // This exact string is what a delivery partner must send as the "label" so that
  // YouTube auto-generates:  "Provided to YouTube by MONSTATE"
  label: 'MONSTATE',
};

// PLACEHOLDER commercial terms: replace with the real contract numbers.
export const TERMS = {
  artistShare: 80, // % of net revenue paid to the artist
  ratePerStream: 0.003, // demo estimate only (USD per stream)
  minPayout: 25, // USD
  currency: 'USD',
};

export const COVER = { recommended: 3000, minimum: 1400 };

export const STORES = [
  { id: 'ytm', name: 'YouTube Music & Art Tracks', note: 'Shows “Provided to YouTube by MONSTATE”', on: true },
  { id: 'ytcid', name: 'YouTube Content ID', note: 'Claim videos that use your music', on: true },
  { id: 'spotify', name: 'Spotify', on: true },
  { id: 'apple', name: 'Apple Music', on: true },
  { id: 'amazon', name: 'Amazon Music', on: false },
  { id: 'deezer', name: 'Deezer', on: false },
  { id: 'tiktok', name: 'TikTok & Meta', note: 'Short-video libraries', on: false },
  { id: 'joox', name: 'JOOX / Asia stores', on: false },
];

export const GENRES = [
  'Hip-hop & Rap',
  'R&B & Soul',
  'Pop',
  'Electronic',
  'Alternative',
  'Folk',
  'Reggae',
  'Rock',
  'Traditional Mon',
  'Other',
];

export const RELEASE_TYPES = ['Single', 'EP', 'Album', 'Mixtape'];

export const CONTRIBUTOR_ROLES = ['Artist', 'Songwriter', 'Producer', 'Composer', 'Featured artist', 'Label share'];

export const SOCIALS = {
  youtube: '',
  instagram: '',
  facebook: '',
  tiktok: '',
  x: '',
};
