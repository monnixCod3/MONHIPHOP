import Brand from '../components/Brand';
import Icon from '../components/Icon';
import PlayerBar from '../components/PlayerBar';
import { Link, NavLink, match, useRoute } from '../lib/router';
import Home from './Home';
import Browse from './Browse';
import ArtistPage from './ArtistPage';
import ReleasePage from './ReleasePage';
import Library from './Library';

const ROUTES = [
  ['/', Home],
  ['/browse', Browse],
  ['/library', Library],
  ['/artist/:id', ArtistPage],
  ['/release/:id', ReleasePage],
];

function NotFound() {
  return (
    <div className="wrap page-head">
      <h1 className="h1-sm">Page not found</h1>
      <p className="lead">That page doesn’t exist.</p>
      <Link to="/" className="btn solid">
        Back to home
      </Link>
    </div>
  );
}

export default function MusicShell() {
  const { path } = useRoute();
  const m = match(path, ROUTES);
  const Page = m ? m.comp : NotFound;

  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <Brand sub="MUSIC" />
          <nav className="menu" aria-label="Main">
            <NavLink to="/" exact>Home</NavLink>
            <NavLink to="/browse">Browse</NavLink>
            <NavLink to="/library">Library</NavLink>
          </nav>
          <div className="bar-end">
            <Link to="/browse" className="icon-btn on-red" aria-label="Search">
              <Icon name="search" />
            </Link>
            <Link to="/distribution" className="btn ghost sm for-artists">
              For artists
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        <Page {...(m ? m.params : {})} />
      </main>

      <footer className="foot-wrap">
        <div className="wrap foot">
          <p>© {new Date().getFullYear()} MONSTATE · Keep the culture alive.</p>
          <p>
            <Link to="/distribution">MONSTATE Distribution</Link> — release your music to every store.
          </p>
        </div>
      </footer>

      <PlayerBar />

      <nav className="tabbar" aria-label="Tabs">
        <NavLink to="/" exact><Icon name="home" size={24} /><span>Home</span></NavLink>
        <NavLink to="/browse"><Icon name="search" size={24} /><span>Browse</span></NavLink>
        <NavLink to="/library"><Icon name="library" size={24} /><span>Library</span></NavLink>
        <NavLink to="/distribution"><Icon name="upload" size={24} /><span>Artists</span></NavLink>
      </nav>
    </>
  );
}
