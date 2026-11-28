import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import Cover from '../components/Cover';
import Icon from '../components/Icon';
import PlayButton from '../components/PlayButton';
import { ReleaseCard, Verified } from '../components/Cards';
import { coverArt } from '../lib/art';
import { fmtNum } from '../lib/format';

export default function ArtistPage({ id }) {
  const { artistById, live, state, dispatch, playableRelease } = useStore();
  const artist = artistById(id);
  if (!artist)
    return (
      <div className="wrap page">
        <h1 className="h1-sm">Artist not found</h1>
        <Link to="/browse" className="btn solid">Browse artists</Link>
      </div>
    );

  const releases = live.filter((r) => r.artistId === id).sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  const tracks = releases.flatMap(playableRelease);
  const plays = releases.reduce((s, r) => s + r.plays, 0);
  const following = state.follows.includes(id);
  const cover = artist.coverUrl || coverArt('cover-' + id);

  return (
    <>
      <div className="a-cover" style={{ backgroundImage: `url("${cover}")` }} />
      <div className="wrap">
        <div className="a-head">
          <Cover artist={artist} className="a-av" />
          <div className="a-info">
            <h1 className="h1-sm">
              {artist.name} {artist.verified && <Verified />}
            </h1>
            <p className="muted">{artist.role}</p>
            <p className="muted small">
              {releases.length} releases · {fmtNum(plays)} plays
            </p>
          </div>
          <div className="a-actions">
            <PlayButton tracks={tracks} label={artist.name} className="play-solid" size={22} />
            <button type="button" className={'btn sm ' + (following ? 'solid' : 'ghost')} aria-pressed={following} onClick={() => dispatch({ type: 'follow', id })}>
              {following ? 'Following' : 'Follow'}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Copy profile link"
              onClick={() => navigator.clipboard?.writeText(location.href.split('#')[0] + '#/artist/' + id)}
            >
              <Icon name="share" />
            </button>
          </div>
        </div>

        {artist.bio && <p className="bio">{artist.bio}</p>}

        <section className="block-sm">
          <h2 className="h2-sm">Releases</h2>
          {releases.length ? (
            <div className="grid releases">
              {releases.map((r) => (
                <ReleaseCard key={r.id} release={r} />
              ))}
            </div>
          ) : (
            <p className="empty">No releases yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
