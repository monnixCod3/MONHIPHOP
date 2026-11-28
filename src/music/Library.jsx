import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { usePlayer } from '../lib/player';
import Cover from '../components/Cover';
import Icon from '../components/Icon';
import PlayButton from '../components/PlayButton';
import { ArtistCard } from '../components/Cards';

function TrackList({ tracks, empty }) {
  const { state, dispatch, releaseById } = useStore();
  const p = usePlayer();
  if (!tracks.length) return <p className="empty">{empty}</p>;
  return (
    <ol className="tracklist">
      {tracks.map((t, i) => {
        const rel = releaseById(t.releaseId);
        const liked = state.likes.includes(t.key);
        return (
          <li key={t.key} className={'trow' + (p.current?.key === t.key ? ' active' : '')}>
            <PlayButton tracks={tracks} start={i} className="play-sm" size={16} />
            <Cover release={rel} className="trow-art" />
            <div className="trow-main">
              <Link to={`/release/${t.releaseId}`} className="trow-title">{t.title}</Link>
              <Link to={`/artist/${t.artistId}`} className="muted small">{t.artistName}</Link>
            </div>
            <button type="button" className={'icon-btn' + (liked ? ' liked' : '')} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'} onClick={() => dispatch({ type: 'like', id: t.key })}>
              <Icon name={liked ? 'heartFill' : 'heart'} size={18} />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function Library() {
  const { state, allPlayable, playableByKey, artistById } = useStore();
  const liked = state.likes.map(playableByKey).filter(Boolean);
  const history = state.history.map(playableByKey).filter(Boolean);
  const following = state.follows.map(artistById).filter(Boolean);

  return (
    <div className="wrap page">
      <h1 className="h1-sm">Library</h1>
      <p className="muted small">Saved on this device. Sign-in for listeners is on the roadmap.</p>

      <section className="block-sm">
        <h2 className="h2-sm">Liked tracks <span className="muted small">({liked.length})</span></h2>
        <TrackList tracks={liked} empty="Tap the heart on any track to keep it here." />
      </section>

      <section className="block-sm">
        <h2 className="h2-sm">Following</h2>
        {following.length ? (
          <div className="grid artists">
            {following.map((a) => <ArtistCard key={a.id} artist={a} />)}
          </div>
        ) : (
          <p className="empty">You aren’t following anyone yet.</p>
        )}
      </section>

      <section className="block-sm">
        <h2 className="h2-sm">Recently played</h2>
        <TrackList tracks={history} empty={allPlayable.length ? 'Play something and it will show up here.' : 'No music yet.'} />
      </section>
    </div>
  );
}
