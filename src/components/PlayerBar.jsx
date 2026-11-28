import Icon from './Icon';
import Cover from './Cover';
import { Link } from '../lib/router';
import { usePlayer } from '../lib/player';
import { useStore } from '../lib/store';
import { fmtTime } from '../lib/format';

export default function PlayerBar() {
  const p = usePlayer();
  const { state, dispatch, releaseById } = useStore();
  const c = p.current;
  if (!c) return null;
  const liked = state.likes.includes(c.key);
  const rel = releaseById(c.releaseId);
  const pct = p.duration ? Math.min(100, (p.time / p.duration) * 100) : 0;

  return (
    <div id="player" role="region" aria-label="Player">
      <div className="pl-track">
        <Cover release={rel || { id: c.releaseId, coverUrl: c.coverUrl }} className="pl-art" />
        <div className="pl-meta">
          <Link to={`/release/${c.releaseId}`} className="pl-title">
            {c.title}
          </Link>
          <Link to={`/artist/${c.artistId}`} className="muted small">
            {c.artistName}
          </Link>
        </div>
        <button type="button" className={'icon-btn' + (liked ? ' liked' : '')} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'} onClick={() => dispatch({ type: 'like', id: c.key })}>
          <Icon name={liked ? 'heartFill' : 'heart'} size={20} />
        </button>
      </div>

      <div className="pl-ctrl">
        <button type="button" className="icon-btn" onClick={p.prev} aria-label="Previous">
          <Icon name="prev" size={20} />
        </button>
        <button type="button" className="pl-main" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          <Icon name={p.playing ? 'pause' : 'play'} size={22} />
        </button>
        <button type="button" className="icon-btn" onClick={p.next} aria-label="Next" disabled={p.index >= p.queue.length - 1}>
          <Icon name="next" size={20} />
        </button>
      </div>

      <div className="pl-seek">
        <span className="small muted tnum">{fmtTime(p.time)}</span>
        <input
          type="range"
          min="0"
          max={p.duration || 0}
          step="0.1"
          value={p.time}
          onChange={(e) => p.seek(Number(e.target.value))}
          aria-label="Seek"
          style={{ '--pct': pct + '%' }}
        />
        <span className="small muted tnum">{fmtTime(p.duration)}</span>
      </div>

      <div className="pl-vol">
        <Icon name="volume" size={18} />
        <input type="range" min="0" max="1" step="0.02" value={p.volume} onChange={(e) => p.setVolume(Number(e.target.value))} aria-label="Volume" style={{ '--pct': p.volume * 100 + '%' }} />
      </div>
    </div>
  );
}
