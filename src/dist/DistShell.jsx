import Brand from '../components/Brand';
import Icon from '../components/Icon';
import AuthForm from '../auth/AuthForm';
import { Link } from '../lib/router';
import { useStore } from '../lib/store';
import { isCloud } from '../lib/supabase';

const STEPS = [
  ['01', 'Create your artist profile', 'Set up your artist identity and keep your catalogue details in one place.'],
  ['02', 'Prepare your release', 'Add your release information, cover art and tracks before sending it for review.'],
  ['03', 'Submit for review', 'The MONSTATE team checks the release before it is made available to listeners.'],
];

function ArtistDashboard({ artist }) {
  const { state, dispatch, balanceFor, payoutsFor } = useStore();
  const releases = state.releases.filter((release) => release.artistId === artist.id);
  const live = releases.filter((release) => release.status === 'live').length;
  const review = releases.filter((release) => release.status === 'review').length;
  const balance = balanceFor(artist.id);
  const payouts = payoutsFor(artist.id);

  return (
    <main id="main" className="wrap admin">
      <div className="bar-end" style={{ justifyContent: 'flex-end', marginBottom: 20 }}>
        <Link to="/" className="btn ghost sm">View music</Link>
        <button className="btn sm" onClick={() => dispatch({ type: 'signOut' })}>Sign out</button>
      </div>
      <p className="kicker">Artist dashboard</p>
      <h1 className="h1-sm">Welcome, {artist.name}</h1>
      <p className="lead">Manage your MONSTATE releases and keep track of your catalogue.</p>

      <div className="stats">
        <div className="stat"><span>Total releases</span><b>{releases.length}</b></div>
        <div className="stat"><span>In review</span><b>{review}</b></div>
        <div className="stat"><span>Live</span><b>{live}</b></div>
        <div className="stat"><span>Balance</span><b>${balance.toFixed(2)}</b></div>
      </div>

      <section className="panel" style={{ marginTop: 22 }}>
        <h2 className="h2-sm">Your releases</h2>
        {releases.length === 0 ? (
          <div className="empty-card">
            <Icon name="disc" size={28} />
            <h3>Your catalogue is empty</h3>
            <p>Release submission tools are being restored. Your artist account is ready.</p>
          </div>
        ) : (
          <div className="queue">
            {releases.map((release) => (
              <div className="trow-d" key={release.id}>
                <div className="trow-main"><b>{release.title || 'Untitled release'}</b><div className="muted small">{release.type} · {release.genre}</div></div>
                <span className={'status st-' + release.status}>{release.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {payouts.length > 0 && (
        <section className="panel" style={{ marginTop: 18 }}>
          <h2 className="h2-sm">Payout history</h2>
          {payouts.map((payout) => <div className="trow-d" key={payout.id}><span className="trow-main">Payout request</span><b>${Number(payout.amount).toFixed(2)}</b><span className="status">{payout.status}</span></div>)}
        </section>
      )}
    </main>
  );
}

export default function DistShell() {
  const { state } = useStore();
  const artist = state.session?.role === 'artist' ? state.artists.find((item) => item.id === state.session.artistId) : null;

  if (artist) return <ArtistDashboard artist={artist} />;

  return (
    <>
      <header className="top top-dark">
        <div className="wrap bar">
          <Brand sub="DISTRIBUTION" to="/distribution" />
          <div className="bar-end"><Link to="/" className="btn ghost sm">Listen to music</Link></div>
        </div>
      </header>

      <main id="main">
        <section className="wrap hero-dist split" style={{ paddingTop: 56 }}>
          <div>
            <p className="kicker">MONSTATE Distribution</p>
            <h1 className="h1">Release your music with confidence.</h1>
            <p className="lead">A simple home for independent artists to prepare releases, submit them for review and grow their catalogue.</p>
            <div className="bar-end" style={{ marginTop: 22 }}><a className="btn solid" href="#artist-login">Start as an artist</a><Link className="btn ghost" to="/">Explore MONSTATE MUSIC</Link></div>
          </div>
          <div className="panel ytp"><div className="ytp-bar"><span className="ytp-dot" /> MONSTATE ARTIST WORKSPACE</div><div className="ytp-body"><b>One catalogue. One clear workflow.</b><span>Build your artist profile, prepare your release and send it to the team for review.</span><span className="muted small">No label gatekeeping. Your music, your account, your records.</span></div></div>
        </section>

        <section className="wrap" style={{ paddingBottom: 44 }}>
          <ul className="steps">{STEPS.map(([number, title, text]) => <li className="step" key={number}><span className="step-n">{number}</span><Icon className="step-ico" name="check" size={22} /><b>{title}</b><span className="muted small">{text}</span></li>)}</ul>
        </section>

        <section id="artist-login" className="wrap grid-2" style={{ paddingBottom: 60 }}>
          <div><p className="kicker">Artist access</p><h2 className="h2">Sign in to your workspace</h2><p className="muted">Use your artist account to view your catalogue. In demo mode, any valid email and an eight-character password will create a local artist account.</p>{!isCloud && <div className="banner info" style={{ marginTop: 18 }}><Icon name="info" size={18} /><span>Demo mode is active. Your data stays in this browser.</span></div>}</div>
          <AuthForm title="Artist sign in" />
        </section>
      </main>

      <footer className="foot-wrap"><div className="wrap foot"><p>© {new Date().getFullYear()} MONSTATE · Keep the culture alive.</p><p><Link to="/">Back to music</Link></p></div></footer>
    </>
  );
}
