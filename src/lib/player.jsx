import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { synthTrack } from './synth';
import { useStore } from './store';

const Ctx = createContext(null);

export function PlayerProvider({ children }) {
  const { dispatch } = useStore();
  const audio = useRef(null);
  if (!audio.current && typeof Audio !== 'undefined') audio.current = new Audio();

  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.9);
  const counted = useRef(new Set());

  const current = queue[index] || null;

  // load + play when the current track changes
  useEffect(() => {
    const a = audio.current;
    if (!current) return;
    a.src = current.audioUrl || synthTrack(current.seed);
    a.currentTime = 0;
    setTime(0);
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    const first = !counted.current.has(current.releaseId);
    counted.current.add(current.releaseId);
    dispatch({ type: 'played', key: current.key, releaseId: current.releaseId, count: first });
    document.body.classList.add('has-player');
  }, [current?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // audio element events
  useEffect(() => {
    const a = audio.current;
    const onTime = () => setTime(a.currentTime);
    const onMeta = () => setDuration(a.duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnd = () => {
      if (index < queue.length - 1) setIndex(index + 1);
      else setPlaying(false);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('durationchange', onMeta);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('durationchange', onMeta);
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('ended', onEnd);
    };
  }, [index, queue.length]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  const play = useCallback((tracks, start = 0) => {
    setQueue(tracks);
    setIndex(start);
  }, []);

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a.src) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  }, []);

  const next = useCallback(() => setIndex((i) => (i < queue.length - 1 ? i + 1 : i)), [queue.length]);
  const prev = useCallback(() => {
    const a = audio.current;
    if (a.currentTime > 3 || index <= 0) a.currentTime = 0;
    else setIndex(index - 1);
  }, [index]);
  const seek = useCallback((t) => {
    audio.current.currentTime = t;
    setTime(t);
  }, []);

  // lock-screen / headset controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !current) return;
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: current.title,
      artist: current.artistName,
      album: current.releaseTitle,
    });
    navigator.mediaSession.setActionHandler('play', toggle);
    navigator.mediaSession.setActionHandler('pause', toggle);
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', prev);
  }, [current, toggle, next, prev]);

  const value = useMemo(
    () => ({ queue, index, current, playing, time, duration, volume, setVolume: setVolumeState, play, toggle, next, prev, seek }),
    [queue, index, current, playing, time, duration, volume, play, toggle, next, prev, seek],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePlayer = () => useContext(Ctx);
