import { useMemo, useState } from 'react';
import { useStore } from '../lib/store';
import { ArtistCard, ReleaseCard } from '../components/Cards';
import Icon from '../components/Icon';
import { GENRES } from '../config';

const SORTS = { new: 'Newest', top: 'Most played' };

export default function Browse() {
  const { live, state, artistById } = useStore();
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [sort, setSort] = useState('new');

  const genres = useMemo(() => GENRES.filter((g) => live.some((r) => r.genre === g)), [live]);

  const releases = useMemo(() => {
    const s = q.trim().toLowerCase();
    return live
      .filter((r) => !genre || r.genre === genre)
      .filter((r) => {
        if (!s) return true;
        const a = artistById(r.artistId)?.name || '';
        return (r.title + ' ' + a + ' ' + r.tracks.map((t) => t.title).join(' ')).toLowerCase().includes(s);
      })
      .sort((a, b) => (sort === 'top' ? b.plays - a.plays : b.releaseDate.localeCompare(a.releaseDate)));
  }, [live, q, genre, sort, artistById]);

  const artists = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return state.artists.filter((a) => a.name.toLowerCase().includes(s) && live.some((r) => r.artistId === a.id));
  }, [state.artists, live, q]);

  return (
    <div className="wrap page">
      <h1 className="h1-sm">Browse</h1>
      <label className="search">
        <Icon name="search" size={18} />
        <input type="search" placeholder="Search tracks, releases, artists" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      </label>

      <div className="filters">
        <div className="chips" role="group" aria-label="Genre">
          <button type="button" className={'chip' + (!genre ? ' on' : '')} onClick={() => setGenre('')}>All</button>
          {genres.map((g) => (
            <button key={g} type="button" className={'chip' + (genre === g ? ' on' : '')} onClick={() => setGenre(g)}>
              {g}
            </button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className="sort">
          {Object.entries(SORTS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {artists.length > 0 && (
        <section className="block-sm">
          <h2 className="h2-sm">Artists</h2>
          <div className="grid artists">
            {artists.map((a) => (
              <ArtistCard key={a.id} artist={a} />
            ))}
          </div>
        </section>
      )}

      <section className="block-sm">
        <h2 className="h2-sm">Releases <span className="muted small">({releases.length})</span></h2>
        {releases.length ? (
          <div className="grid releases">
            {releases.map((r) => (
              <ReleaseCard key={r.id} release={r} />
            ))}
          </div>
        ) : (
          <p className="empty">Nothing matches “{q}”.</p>
        )}
      </section>
    </div>
  );
}
