import { coverArt, initials } from '../lib/art';

// Release cover (square) or artist avatar. Falls back to generated art.
export default function Cover({ release, artist, className = '' }) {
  if (artist) {
    const src = artist.avatarUrl || coverArt('artist-' + artist.id, initials(artist.name));
    return <img className={'cover ' + className} src={src} alt="" loading="lazy" />;
  }
  const src = release?.coverUrl || coverArt(release?.id || 'x');
  return <img className={'cover ' + className} src={src} alt="" loading="lazy" />;
}
