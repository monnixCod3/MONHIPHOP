import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { agent, download, ipSummary, purgeVisits, toCsv, visitLog } from '../lib/admin';

const when = (t) => (t ? new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
const PAGE = 50;

export default function Visitors() {
  const [mode, setMode] = useState('ip'); // ip | log
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [rows, setRows] = useState([]);
  const [off, setOff] = useState(0);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setErr('');
    try {
      if (mode === 'ip') {
        const d = await ipSummary(term);
        setRows(d);
        setTotal(d.length);
      } else {
        const d = await visitLog(term, off, PAGE);
        setRows(d);
        setTotal(d[0] ? Number(d[0].total) : 0);
      }
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }, [mode, term, off]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [auto, load]);

  const purge = async () => {
    const d = window.prompt('Delete visit records older than how many days?', '90');
    if (!d || isNaN(+d)) return;
    if (!window.confirm(`Delete all records older than ${d} days? This cannot be undone.`)) return;
    try {
      const n = await purgeVisits(Number(d));
      window.alert(`${n} records deleted.`);
      load();
    } catch (e) {
      setErr(e.message);
    }
  };

  const exportCsv = () =>
    download(`visitors-${mode}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, mode === 'ip' ? ['ip', 'hits', 'pages', 'sessions', 'first_seen', 'last_seen', 'last_path', 'last_agent'] : ['created_at', 'ip', 'path', 'referrer', 'user_agent', 'session_id']));

  return (
    <div>
      <div className="fm-actions">
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={mode === 'ip'} className={mode === 'ip' ? 'on' : ''} onClick={() => (setMode('ip'), setOff(0))}>By IP address</button>
          <button role="tab" aria-selected={mode === 'log'} className={mode === 'log' ? 'on' : ''} onClick={() => (setMode('log'), setOff(0))}>Full log</button>
        </div>
        <form className="inline-search" onSubmit={(e) => (e.preventDefault(), setOff(0), setTerm(q.trim()))}>
          <input placeholder={mode === 'ip' ? 'Filter by IP' : 'Filter by IP or page'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter" />
          <button className="btn sm">Search</button>
        </form>
        <label className="check small"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Live (15 s)</label>
        <button className="btn sm" onClick={load} disabled={busy}>Refresh</button>
        <button className="btn sm" onClick={exportCsv} disabled={!rows.length}>Export CSV</button>
        <button className="btn sm danger" onClick={purge}><Icon name="trash" size={15} /> Purge old</button>
      </div>

      {err && <div className="banner warn" role="alert"><Icon name="alert" size={18} /> <span>{err}</span></div>}

      <div className="table scroll-x">
        {mode === 'ip' ? (
          <table className="dt">
            <thead><tr><th>IP address</th><th>Hits</th><th>Pages</th><th>Last seen</th><th>First seen</th><th>Last page</th><th>Device</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.ip || 'unknown'}>
                  <td><code className="ip">{r.ip || 'unknown'}</code></td>
                  <td className="tnum">{r.hits}</td>
                  <td className="tnum">{r.pages}</td>
                  <td>{when(r.last_seen)}</td>
                  <td className="muted">{when(r.first_seen)}</td>
                  <td className="clip">{r.last_path}</td>
                  <td className="muted">{agent(r.last_agent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="dt">
            <thead><tr><th>Time</th><th>IP address</th><th>Page</th><th>Referrer</th><th>Device</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{when(r.created_at)}</td>
                  <td><code className="ip">{r.ip || 'unknown'}</code></td>
                  <td className="clip">{r.path}</td>
                  <td className="clip muted">{r.referrer || '—'}</td>
                  <td className="muted">{agent(r.user_agent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!rows.length && !busy && !err && (
          <div className="empty-card" style={{ margin: 18 }}><Icon name="globe" size={28} /><h3>No visits recorded yet</h3><p>Open the public site in another tab, then refresh.</p></div>
        )}
      </div>

      {mode === 'log' && total > PAGE && (
        <div className="wiz-nav">
          <button className="btn sm" disabled={off === 0} onClick={() => setOff(Math.max(0, off - PAGE))}>← Newer</button>
          <span className="muted small tnum">{off + 1}–{Math.min(off + PAGE, total)} of {total}</span>
          <button className="btn sm" disabled={off + PAGE >= total} onClick={() => setOff(off + PAGE)}>Older →</button>
        </div>
      )}
      <p className="muted small" style={{ marginTop: 12 }}>
        IP addresses are personal data. Tell visitors you collect them (see the privacy note in README) and purge old records regularly.
      </p>
    </div>
  );
}
