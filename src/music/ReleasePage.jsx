import { useState } from 'react';
import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { usePlayer } from '../lib/player';
import Cover from '../components/Cover';
import Icon from '../components/Icon';
import PlayButton from '../components/PlayButton';
import { fmtDate, fmtNum, fmtTime } from '../lib/format';
import { BRAND } from '../config';

export default function ReleasePage({ id }) {
  const { releaseById, artistById, state, dispatch, playableRelease } = useStore();
  const p = usePlayer();
  const [copied, setCopied] = useState(false);
  const r = releaseById(id);

  if (!r || (r.status !== 'live' && r.status !== 'review'))
    return (
      <div className="wrap page">
        <h1 className="h1-sm">Release not found</h1>
        <Link to="/browse" className="btn solid">Browse releases</Link>
      </div>
    );

  const artist = artistById(r.artistId);
  const tracks = playableRelease(r);
  const share = () => {
    navigator.clipboard?.writeText(location.href.split('#')[0] + '#/release/' + id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="wrap page">
      <div className="r-head">
        <Cover release={r} className="r-art" />
        <div className="r-info">
          <p className="kicker">{r.type} · {r.genre}</p>
          <h1 className="h1-sm">{r.title}</h1>
          <p>
            <Link to={`/artist/${r.artistId}`} className="r-artist">{artist?.name}</Link>
          </p>
          <p className="muted small">
            {fmtDate(r.releaseDate)} · {r.tracks.length} {r.tracks.length === 1 ? 'track' : 'tracks'} · {fmtNum(r.plays)} plays
          </p>
          <div className="r-actions">
            <PlayButton tracks={tracks} label={r.title} className="play-solid play-lg" size={26} />
            <button type="button" className="btn ghost sm" onClick={share}>
              <Icon name="share" size={16} /> {copied ? 'Link copied' : 'Share'}
            </button>
          </div>
        </div>
      </div>

      <ol className="tracklist">
        {tracks.map((t, i) => {
          const liked = state.likes.includes(t.key);
          const active = p.current?.key === t.key;
          return (
            <li key={t.key} className={'trow' + (active ? ' active' : '')}>
              <PlayButton tracks={tracks} start={i} className="play-sm" size={16} />
              <span className="trow-n tnum">{i + 1}</span>
              <div className="trow-main">
                <span className="trow-title">
                  {t.title} {t.explicit && <span className="tag" title="Explicit">E</span>}
                </span>
                <span className="muted small">{artist?.name}</span>
              </div>
              {r.tracks[i].duration ? <span className="muted small tnum">{fmtTime(r.tracks[i].duration)}</span> : null}
              <button type="button" className={'icon-btn' + (liked ? ' liked' : '')} aria-pressed={liked} aria-label={(liked ? 'Unlike ' : 'Like ') + t.title} onClick={() => dispatch({ type: 'like', id: t.key })}>
                <Icon name={liked ? 'heartFill' : 'heart'} size={18} />
              </button>
            </li>
          );
        })}
      </ol>

      <p className="credit small muted">
        ℗ {r.pYear} {r.pOwner || BRAND.label} · Distributed by {BRAND.label}
      </p>
    </div>
  );
}
