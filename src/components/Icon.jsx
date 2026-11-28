const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

const PATHS = {
  play: { fill: true, d: <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" /> },
  pause: { fill: true, d: <><rect x="6" y="5" width="4.2" height="14" rx="1" /><rect x="13.8" y="5" width="4.2" height="14" rx="1" /></> },
  next: { fill: true, d: <><path d="M6 6.2v11.6a.8.8 0 0 0 1.2.7l8.4-5.8a.8.8 0 0 0 0-1.4L7.2 5.5A.8.8 0 0 0 6 6.2z" /><rect x="16.5" y="5.5" width="2.5" height="13" rx="1" /></> },
  prev: { fill: true, d: <><path d="M18 6.2v11.6a.8.8 0 0 1-1.2.7l-8.4-5.8a.8.8 0 0 1 0-1.4l8.4-5.8A.8.8 0 0 1 18 6.2z" /><rect x="5" y="5.5" width="2.5" height="13" rx="1" /></> },
  heart: { d: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /> },
  heartFill: { fill: true, d: <path d="M12 20.5s-7.5-4.6-7.5-10.5a4.3 4.3 0 0 1 7.5-2.8A4.3 4.3 0 0 1 19.5 10c0 5.9-7.5 10.5-7.5 10.5z" /> },
  search: { d: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></> },
  home: { d: <path d="M4 11 12 4l8 7v8.5a.5.5 0 0 1-.5.5H15v-6H9v6H4.5a.5.5 0 0 1-.5-.5z" /> },
  library: { d: <><path d="M5 4v16M10 4v16" /><path d="m14.5 5.5 4.6-1 1.9 14.3-4.6 1z" /></> },
  upload: { d: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M5 20h14" /></> },
  check: { d: <path d="m5 12.5 4.5 4.5L19 7.5" /> },
  plus: { d: <path d="M12 5v14M5 12h14" /> },
  trash: { d: <><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" /></> },
  up: { d: <path d="m6 14 6-6 6 6" /> },
  down: { d: <path d="m6 10 6 6 6-6" /> },
  menu: { d: <path d="M4 7h16M4 12h16M4 17h16" /> },
  volume: { d: <><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></> },
  share: { d: <><circle cx="6" cy="12" r="2.4" /><circle cx="17.5" cy="6" r="2.4" /><circle cx="17.5" cy="18" r="2.4" /><path d="m8.2 10.9 7.2-3.8M8.2 13.1l7.2 3.8" /></> },
  music: { d: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></> },
  chart: { d: <><path d="M4 20V5M4 20h16" /><path d="m8 15 3.5-4 3 2.5L19 7" /></> },
  wallet: { d: <><rect x="3.5" y="6" width="17" height="13" rx="2.5" /><path d="M16 12.5h4.5v3H16a1.5 1.5 0 0 1 0-3zM6.5 6l9-2.5" /></> },
  x: { d: <path d="m6 6 12 12M18 6 6 18" /> },
  edit: { d: <><path d="m4 20 1-4L16.5 4.5a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8 19z" /></> },
  globe: { d: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.4 3.5 5.2 3.5 8.5s-1 6.1-3.5 8.5C9.5 18.1 8.5 15.3 8.5 12s1-6.1 3.5-8.5z" /></> },
  shield: { d: <><path d="M12 3.5 5 6v6c0 4.4 3 7.4 7 8.5 4-1.1 7-4.1 7-8.5V6z" /><path d="m9 12 2.2 2.2L15.2 10" /></> },
  disc: { d: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2.3" /></> },
  user: { d: <><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5" /></> },
  arrow: { d: <path d="M5 12h14M13 6l6 6-6 6" /> },
  clock: { d: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></> },
  info: { d: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8v.1" /></> },
  alert: { d: <><path d="M12 4 3 19h18z" /><path d="M12 10v4.5M12 17v.1" /></> },
};

export default function Icon({ name, size = 20, className = '', title }) {
  const p = PATHS[name];
  if (!p) return null;
  const props = p.fill ? { fill: 'currentColor', stroke: 'none' } : S;
  return (
    <svg className={'ico ' + className} width={size} height={size} viewBox="0 0 24 24" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} {...props}>
      {title && <title>{title}</title>}
      {p.d}
    </svg>
  );
}
