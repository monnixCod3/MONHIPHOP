import { createContext, useContext, useEffect, useState } from 'react';

// Tiny hash router: works on any static host (GitHub Pages, Cloudflare Pages) with no server rewrites.
const parse = () => {
  const h = window.location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = h.split('?');
  return { path: p.replace(/\/+$/, '') || '/', query: Object.fromEntries(new URLSearchParams(q)) };
};

const Ctx = createContext({ path: '/', query: {} });

export function RouterProvider({ children }) {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return <Ctx.Provider value={route}>{children}</Ctx.Provider>;
}

export const useRoute = () => useContext(Ctx);

export function match(path, table) {
  const sp = path.split('/').filter(Boolean);
  for (const [pattern, comp] of table) {
    const pp = pattern.split('/').filter(Boolean);
    if (pp.length !== sp.length) continue;
    const params = {};
    let ok = true;
    pp.forEach((seg, i) => {
      if (seg[0] === ':') params[seg.slice(1)] = decodeURIComponent(sp[i]);
      else if (seg !== sp[i]) ok = false;
    });
    if (ok) return { comp, params };
  }
  return null;
}

export const go = (to) => {
  window.location.hash = to;
};

export function Link({ to, children, ...rest }) {
  return (
    <a href={'#' + to} {...rest}>
      {children}
    </a>
  );
}

export function NavLink({ to, exact = false, className = '', children, ...rest }) {
  const { path } = useRoute();
  const on = exact ? path === to : path === to || path.startsWith(to + '/');
  return (
    <a href={'#' + to} className={className + (on ? ' on' : '')} aria-current={on ? 'page' : undefined} {...rest}>
      {children}
    </a>
  );
}
