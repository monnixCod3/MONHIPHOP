import { useCallback, useEffect, useState } from 'react';
import Brand from '../components/Brand';
import Icon from '../components/Icon';
import Cover from '../components/Cover';
import AuthForm from '../auth/AuthForm';
import FileManager from './FileManager';
import Visitors from './Visitors';
import { Link, useRoute } from '../lib/router';
import { useStore } from '../lib/store';
import { isCloud } from '../lib/supabase';
import * as cloud from '../lib/cloud';
import { visitStats } from '../lib/admin';
import { exportReleasePackage } from '../lib/exportPackage';
import { fmtDate, fmtNum, money } from '../lib/format';

const TABS = [
  ['overview', 'Overview', 'chart'],
  ['visitors', 'Visitors', 'globe'],
  ['releases', 'Releases', 'disc'],
  ['artists', 'Artists', 'user'],
  ['files', 'Files', 'upload'],
];

export default function AdminShell() {
  const { state, dispatch } = useStore();
  const { query } = useRoute();
  const tab = TABS.some((t) => t[0] === query.tab) ? query.tab : 'overview';
  const isAdmin = state.session?.role === 'admin';

  return (
    <>
      <header className="top top-dark">
        <div className="wrap bar">
          <Brand sub="ADMIN" to="/admin" />
          <div className="bar-end">
            <Link to="/" className="btn ghost sm">View site</Link>
            {isAdmin && <button className="btn sm" onClick={() => dispatch({ type: 'signOut' })}>Sign out</button>}
          </div>
        </div>
      </header>

      <main id="main" className="wrap admin">
        {!isAdmin ? (
          <div className="narrow-wrap" style={{ paddingTop: 40 }}>
            <p className="kicker">Admin panel</p>
            <h1 className="h1-sm" style={{ marginBottom: 18 }}>Sign in as administrator</h1>
            <AuthForm allowSignUp={false} title="Administrator login" />
            {state.session && <div className="banner warn"><Icon name="alert" size={18} /> <span>This account is not an administrator. Add it to the <code>admins</code> table (last statement of <code>supabase/schema.sql</code>).</span></div>}
            {!isCloud && <div className="banner info"><Icon name="info" size={18} /> <span>Demo mode: <button className="linkbtn" onClick={() => dispatch({ type: 'signIn', admin: true })}>enter as demo admin</button>. Visitors and Files need Supabase.</span></div>}
          </div>
        ) : (
          <>
            <nav className="admin-tabs" aria-label="Admin sections">
              {TABS.map(([id, label, ico]) => (
                <a key={id} href={'#/admin?tab=' + id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined}>
                  <Icon name={ico} size={17} /> {label}
                </a>
              ))}
            </nav>
            {tab === 'overview' && <Overview />}
            {tab === 'visitors' && (isCloud ? <Visitors /> : <NeedCloud what="Visitor tracking" />)}
            {tab === 'releases' && <Releases />}
            {tab === 'artists' && <Artists />}
            {tab === 'files' && (isCloud ? <FileManager /> : <NeedCloud what="The file manager" />)}
          </>
        )}
      </main>
    </>
  );
}

const NeedCloud = ({ what }) => (
  <div className="empty-card"><Icon name="info" size={28} /><h3>{what} needs Supabase</h3><p>Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see README), then reload.</p></div>
);

function Overview() {
  const { state } = useStore();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => (isCloud ? visitStats(14).then(setS).catch((e) => setErr(e.message)) : undefined), []);
  useEffect(() => {
    load();
  }, [load]);

  const review = state.releases.filter((r) => r.status === 'review').length;
  const live = state.releases.filter((r) => r.status === 'live').length;
  const reqs = state.payouts.filter((p) => p.status === 'requested');
  const max = Math.max(1, ...(s?.daily || []).map((d) => Number(d.views)));

  return (
    <>
      <div className="stats">
        <Stat l="Views today" v={s ? fmtNum(s.today) : '—'} />
        <Stat l="Unique IPs today" v={s ? fmtNum(s.today_unique) : '—'} />
        <Stat l="Online now (5 min)" v={s ? fmtNum(s.online_now) : '—'} />
        <Stat l="All-time IPs" v={s ? fmtNum(s.unique_ips) : '—'} />
        <Stat l="Waiting for review" v={review} />
        <Stat l="Live releases" v={live} />
        <Stat l="Artists" v={state.artists.length} />
        <Stat l="Payout requests" v={reqs.length} />
      </div>
      {err && <div className="banner warn" role="alert"><Icon name="alert" size={18} /> <span>{err}. Did you run <code>supabase/schema.sql</code> and add your account to <code>admins</code>?</span></div>}
      {s && (
        <div className="grid-3">
          <section className="panel span-2">
            <h3 className="h2-sm">Last 14 days</h3>
            <svg viewBox="0 0 420 150" className="bars" role="img" aria-label="Daily page views and unique IP addresses">
              {s.daily.map((d, i) => {
                const w = 420 / s.daily.length;
                const h = (Number(d.views) / max) * 110;
                const h2 = (Number(d.ips) / max) * 110;
                return (
                  <g key={d.day}>
                    <title>{`${d.day}: ${d.views} views, ${d.ips} IPs`}</title>
                    <rect x={i * w + 4} y={120 - h} width={w - 8} height={h} rx="3" fill="var(--red)" opacity=".85" />
                    <rect x={i * w + 4} y={120 - h2} width={w - 8} height={h2} rx="3" fill="var(--gold)" />
                    <text x={i * w + w / 2} y="140" textAnchor="middle" fontSize="9" fill="var(--mute)">{d.day.slice(8)}</text>
                  </g>
                );
              })}
            </svg>
            <p className="muted small"><span className="dot r" /> page views <span className="dot g" /> unique IP addresses</p>
          </section>
          <section className="panel">
            <h3 className="h2-sm">Top pages</h3>
            <ul className="rank">{s.top_paths.map((p) => <li key={p.path}><span className="clip">{p.path}</span><b className="tnum">{p.views}</b></li>)}</ul>
            <h3 className="h2-sm" style={{ marginTop: 18 }}>Top IP addresses</h3>
            <ul className="rank">{s.top_ips.map((p) => <li key={p.ip}><code className="ip">{p.ip}</code><b className="tnum">{p.views}</b></li>)}</ul>
          </section>
        </div>
      )}
      {!isCloud && <NeedCloud what="Visitor statistics" />}
      {reqs.length > 0 && <Payouts />}
    </>
  );
}

const Stat = ({ l, v }) => (
  <div className="stat"><span>{l}</span><b>{v}</b></div>
);

function Releases() {
  const { state, dispatch, artistById } = useStore();
  const [f, setF] = useState('review');
  const [reason, setReason] = useState({});
  const list = state.releases.filter((r) => f === 'all' || r.status === f);

  return (
    <>
      <div className="fm-actions">
        {['review', 'live', 'rejected', 'draft', 'all'].map((x) => (
          <button key={x} className={'chip' + (f === x ? ' on' : '')} onClick={() => setF(x)}>{x === 'review' ? 'Needs review' : x}</button>
        ))}
      </div>
      {!list.length && <div className="empty-card"><Icon name="check" size={28} /><h3>Nothing here</h3></div>}
      <div className="queue">
        {list.map((r) => {
          const a = artistById(r.artistId);
          return (
            <article key={r.id} className="panel qitem">
              <div className="qitem-head">
                <Cover release={r} className="cover-sm" />
                <div style={{ flex: 1 }}>
                  <h3>{r.title || 'Untitled'}</h3>
                  <p className="muted small">{a?.name} · {r.type} · {r.genre} · {fmtDate(r.releaseDate)}</p>
                </div>
                <span className={'status st-' + r.status}>{r.status}</span>
              </div>
              <div className="qitem-tracks">
                {r.tracks.map((t, i) => (
                  <div className="qtrack" key={t.id}><span className="tedit-n">{i + 1}</span><span>{t.title}</span>{t.audioUrl && !t.audioUrl.startsWith('blob:') && <audio controls preload="none" src={t.audioUrl} />}<span className="muted small">{t.isrc || 'no ISRC'}</span></div>
                ))}
              </div>
              {r.rejectReason && <p className="reason">Feedback sent: {r.rejectReason}</p>}
              <div className="qitem-actions">
                {r.status !== 'live' && <button className="btn solid sm" onClick={() => dispatch({ type: 'setStatus', id: r.id, status: 'live' })}><Icon name="check" size={15} /> Approve</button>}
                {r.status === 'live' && <span className="muted small">UPC {r.upc}</span>}
                <input placeholder="Reason to send back…" value={reason[r.id] || ''} onChange={(e) => setReason({ ...reason, [r.id]: e.target.value })} />
                <button className="btn sm" disabled={!(reason[r.id] || '').trim()} onClick={() => dispatch({ type: 'setStatus', id: r.id, status: 'rejected', reason: reason[r.id].trim() })}>Send back</button>
                <button className="btn sm" onClick={() => exportReleasePackage(r, a).catch((e) => window.alert(e.message))}>Export ZIP</button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Artists() {
  const { state, refresh, dispatch } = useStore();
  const [err, setErr] = useState('');
  const set = async (a, verified, kyc) => {
    try {
      if (isCloud) {
        await cloud.adminSetArtist(a.id, verified, kyc);
        await refresh();
      } else dispatch({ type: 'updateArtist', id: a.id, patch: { verified, kyc } });
    } catch (e) {
      setErr(e.message);
    }
  };
  return (
    <>
      {err && <div className="banner warn"><Icon name="alert" size={18} /> <span>{err}</span></div>}
      <div className="table scroll-x">
        <table className="dt">
          <thead><tr><th>Artist</th><th>Email</th><th>Joined</th><th>Releases</th><th>Verified</th><th>KYC</th></tr></thead>
          <tbody>
            {state.artists.map((a) => (
              <tr key={a.id}>
                <td><Link to={'/artist/' + a.id}>{a.name}</Link></td>
                <td className="muted">{a.email || '—'}</td>
                <td className="muted">{fmtDate(a.createdAt)}</td>
                <td className="tnum">{state.releases.filter((r) => r.artistId === a.id).length}</td>
                <td><label className="check"><input type="checkbox" checked={a.verified} onChange={(e) => set(a, e.target.checked, a.kyc)} /></label></td>
                <td>
                  <select value={a.kyc} onChange={(e) => set(a, a.verified, e.target.value)} aria-label={'KYC for ' + a.name}>
                    <option value="pending">pending</option><option value="approved">approved</option><option value="rejected">rejected</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!state.artists.length && <div className="empty-card" style={{ margin: 18 }}><Icon name="user" size={28} /><h3>No artists yet</h3></div>}
      </div>
      <h2 className="h2-sm" style={{ marginTop: 28 }}>Payouts</h2>
      <Payouts />
    </>
  );
}

function Payouts() {
  const { state, refresh, dispatch, artistById } = useStore();
  const set = async (p, status) => {
    try {
      if (isCloud) {
        await cloud.adminSetPayout(p.id, status);
        await refresh();
      } else dispatch({ type: 'setPayout', id: p.id, status });
    } catch (e) {
      window.alert(e.message);
    }
  };
  if (!state.payouts.length) return <p className="muted">No payout requests.</p>;
  return (
    <div className="table">
      {state.payouts.map((p) => (
        <div className="trow-d" key={p.id}>
          <div className="trow-main"><b>{artistById(p.artistId)?.name || p.artistId}</b><div className="muted small">{fmtDate(p.at)}</div></div>
          <b className="tnum">{money(p.amount)}</b>
          <span className={'status st-' + (p.status === 'paid' ? 'live' : p.status === 'rejected' ? 'rejected' : 'review')}>{p.status}</span>
          {p.status === 'requested' && (
            <span className="row-acts"><button className="btn sm solid" onClick={() => set(p, 'paid')}>Mark paid</button><button className="btn sm" onClick={() => set(p, 'rejected')}>Reject</button></span>
          )}
        </div>
      ))}
    </div>
  );
}
