import Icon from './Icon';
import { usePlayer } from '../lib/player';

// Play/pause for a list of playable tracks. `start` = index to begin with.
export default function PlayButton({ tracks, start = 0, label, className = '', size = 20 }) {
  const p = usePlayer();
  const key = tracks[start]?.key;
  const active = p.current && p.current.key === key;
  const on = () => {
    if (!tracks.length) return;
    if (active) p.toggle();
    else p.play(tracks, start);
  };
  const showPause = active && p.playing;
  return (
    <button type="button" className={'play-btn ' + className} onClick={on} aria-label={(showPause ? 'Pause ' : 'Play ') + (label || tracks[start]?.title || '')} disabled={!tracks.length}>
      <Icon name={showPause ? 'pause' : 'play'} size={size} />
    </button>
  );
}
