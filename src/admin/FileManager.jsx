import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon';
import * as fs from '../lib/storageApi';
import { fmtDate } from '../lib/format';

const kindOf = (it) => {
  if (it.folder) return 'folder';
  const t = it.type || '';
  const n = it.name.toLowerCase();
  if (t.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|avif|ico)$/.test(n)) return 'image';
  if (t.startsWith('audio/') || /\.(mp3|wav|flac|m4a|ogg|aac)$/.test(n)) return 'audio';
  if (t.startsWith('video/') || /\.(mp4|webm|mov)$/.test(n)) return 'video';
  if (/\.(pdf)$/.test(n)) return 'pdf';
  return 'file';
};
const GLYPH = { folder: '📁', image: '🖼️', audio: '🎵', video: '🎬', pdf: '📕', file: '📄' };

export default function FileManager() {
  const [bucket, setBucket] = useState('files');
  const [prefix, setPrefix] = useState('');
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState(() => new Set());
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('name');
  const [drag, setDrag] = useState(false);
  const [jobs, setJobs] = useState([]); // upload / task log
  const [dlg, setDlg] = useState(null); // modal
  const [view, setView] = useState(null); // preview item
  const [toast, setToast] = useState('');
  const fileIn = useRef(null);
  const dirIn = useRef(null);

  const flash = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 2200);
  };

  const refresh = useCallback(async () => {
    setBusy(true);
    setErr('');
    try {
      setItems(await fs.list(bucket, prefix));
      setSel(new Set());
    } catch (e) {
      setErr(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }, [bucket, prefix]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const shown = useMemo(() => {
    const f = items.filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()));
    const cmp = {
      name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
      size: (a, b) => b.size - a.size,
      date: (a, b) => String(b.updated || '').localeCompare(String(a.updated || '')),
    }[sort];
    return [...f].sort((a, b) => (a.folder === b.folder ? cmp(a, b) : a.folder ? -1 : 1));
  }, [items, q, sort]);

  const crumbs = prefix ? prefix.split('/') : [];
  const open = (it) => (it.folder ? (setPrefix(it.path), setQ('')) : setView(it));
  const toggle = (p) =>
    setSel((s) => {
      const n = new Set(s);
      n.has(p) ? n.delete(p) : n.add(p);
      return n;
    });
  const chosen = shown.filter((i) => sel.has(i.path));
  const totalSize = items.filter((i) => !i.folder).reduce((s, i) => s + i.size, 0);

  // ---------- modal helper ----------
  const ask = (cfg) => new Promise((resolve) => setDlg({ ...cfg, resolve }));
  const closeDlg = (v) => {
    dlg?.resolve(v);
    setDlg(null);
  };

  // ---------- actions ----------
  const upload = async (entries) => {
    if (!entries.length) return;
    const jobId = Date.now();
    const rows = entries.map((e, i) => ({ id: jobId + ':' + i, name: e.rel, state: 'wait' }));
    setJobs((j) => [...rows, ...j].slice(0, 40));
    const set = (id, state, msg = '') => setJobs((j) => j.map((r) => (r.id === id ? { ...r, state, msg } : r)));
    for (const [i, { file, rel }] of entries.entries()) {
      const id = rows[i].id;
      set(id, 'run');
      const clean = rel.split('/').map(fs.safeName).join('/');
      try {
        await fs.upload(bucket, prefix ? prefix + '/' + clean : clean, file);
        set(id, 'ok');
      } catch (e) {
        set(id, 'err', /exist|duplicate/i.test(e.message) ? 'Already exists' : e.message);
      }
    }
    await refresh();
  };

  const newFolder = async () => {
    const name = await ask({ title: 'New folder', label: 'Folder name', value: '', ok: 'Create' });
    if (!name) return;
    try {
      await fs.makeFolder(bucket, (prefix ? prefix + '/' : '') + name.split('/').map(fs.safeName).join('/'));
      flash('Folder created');
      refresh();
    } catch (e) {
      setErr(e.message);
    }
  };

  const rename = async (it) => {
    const name = await ask({ title: `Rename ${it.folder ? 'folder' : 'file'}`, label: 'New name', value: it.name, ok: 'Rename' });
    if (!name || name === it.name) return;
    await run(`Renaming ${it.name}`, () => fs.move(bucket, it, (prefix ? prefix + '/' : '') + fs.safeName(name), progress));
  };

  const moveTo = async (list) => {
    const dest = await ask({
      title: `Move ${list.length} item${list.length > 1 ? 's' : ''}`,
      label: 'Destination folder (blank = bucket root)',
      value: prefix,
      ok: 'Move',
    });
    if (dest === null || dest === undefined) return;
    const base = dest.split('/').filter(Boolean).map(fs.safeName).join('/');
    await run('Moving', async () => {
      for (const it of list) await fs.move(bucket, it, (base ? base + '/' : '') + it.name, progress);
    });
  };

  const del = async (list) => {
    const folders = list.filter((i) => i.folder).length;
    const ok = await ask({
      title: 'Delete permanently?',
      body: `${list.length} item${list.length > 1 ? 's' : ''} will be deleted${folders ? ', including everything inside the folder' + (folders > 1 ? 's' : '') : ''}. This cannot be undone.`,
      ok: 'Delete',
      danger: true,
    });
    if (!ok) return;
    await run('Deleting', () => fs.remove(bucket, list, progress));
  };

  const [prog, setProg] = useState(null);
  const progress = (d, t) => setProg(`${d}/${t}`);
  const run = async (label, fn) => {
    setBusy(true);
    setErr('');
    setProg('…');
    try {
      await fn();
      flash(label + ' — done');
    } catch (e) {
      setErr(e.message || String(e));
    }
    setProg(null);
    await refresh();
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      flash('Link copied');
    } catch {
      window.prompt('Copy link', text);
    }
  };

  const onDrop = async (e) => {
    e.preventDefault();
    setDrag(false);
    upload(await fs.filesFromDrop(e.dataTransfer));
  };
  const picked = (e, dir) => {
    const list = [...e.target.files].map((f) => ({ file: f, rel: dir ? f.webkitRelativePath || f.name : f.name }));
    e.target.value = '';
    upload(list);
  };

  return (
    <div className={'fm' + (drag ? ' drag' : '')} onDragOver={(e) => (e.preventDefault(), setDrag(true))} onDragLeave={(e) => e.currentTarget === e.target && setDrag(false)} onDrop={onDrop}>
      <div className="fm-buckets" role="tablist">
        {fs.BUCKETS.map((b) => (
          <button key={b.id} role="tab" aria-selected={bucket === b.id} className={'chip' + (bucket === b.id ? ' on' : '')} onClick={() => (setBucket(b.id), setPrefix(''), setQ(''))} title={b.hint}>
            {b.label}
          </button>
        ))}
      </div>

      <div className="fm-bar">
        <nav className="crumbs" aria-label="Path">
          <button className="linkbtn" onClick={() => setPrefix('')}>{bucket}</button>
          {crumbs.map((c, i) => (
            <span key={i}>
              <i>/</i>
              <button className="linkbtn" onClick={() => setPrefix(crumbs.slice(0, i + 1).join('/'))}>{c}</button>
            </span>
          ))}
        </nav>
        <div className="fm-tools">
          <input className="fm-search" placeholder="Search in this folder" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="date">Newest</option>
          </select>
        </div>
      </div>

      <div className="fm-actions">
        <button className="btn solid sm" onClick={() => fileIn.current.click()}><Icon name="upload" size={16} /> Upload files</button>
        <button className="btn sm" onClick={() => dirIn.current.click()}>Upload folder</button>
        <button className="btn sm" onClick={newFolder}><Icon name="plus" size={16} /> New folder</button>
        <button className="btn sm" onClick={refresh} disabled={busy}>Refresh</button>
        <span className="muted small fm-sum tnum">
          {items.filter((i) => i.folder).length} folders · {items.filter((i) => !i.folder).length} files · {fs.fmtSize(totalSize)}
        </span>
        <input ref={fileIn} type="file" multiple hidden onChange={(e) => picked(e, false)} />
        <input ref={dirIn} type="file" multiple hidden webkitdirectory="" directory="" onChange={(e) => picked(e, true)} />
      </div>

      {chosen.length > 0 && (
        <div className="fm-sel">
          <b>{chosen.length} selected</b>
          <button className="btn sm" onClick={() => moveTo(chosen)}>Move</button>
          <button className="btn sm danger" onClick={() => del(chosen)}><Icon name="trash" size={15} /> Delete</button>
          <button className="linkbtn" onClick={() => setSel(new Set())}>Clear</button>
        </div>
      )}

      {err && <div className="banner warn" role="alert"><Icon name="alert" size={18} /> <span>{err}</span></div>}
      {prog && <div className="banner info"><Icon name="clock" size={18} /> <span>Working… {prog}</span></div>}

      <div className="table fm-list" aria-busy={busy}>
        <div className="trow-d thead fm-row">
          <label className="fm-ck"><input type="checkbox" aria-label="Select all" checked={shown.length > 0 && chosen.length === shown.length} onChange={(e) => setSel(e.target.checked ? new Set(shown.map((i) => i.path)) : new Set())} /></label>
          <span className="fm-name">Name</span>
          <span className="fm-size hide-sm">Size</span>
          <span className="fm-date hide-sm">Modified</span>
          <span className="fm-acts" />
        </div>
        {prefix && (
          <button className="trow-d fm-row fm-up" onClick={() => setPrefix(crumbs.slice(0, -1).join('/'))}>
            <span className="fm-ck" /><span className="fm-name">⬆️ ..</span>
          </button>
        )}
        {shown.map((it) => {
          const k = kindOf(it);
          return (
            <div key={it.path} className={'trow-d fm-row' + (sel.has(it.path) ? ' picked' : '')}>
              <label className="fm-ck"><input type="checkbox" aria-label={'Select ' + it.name} checked={sel.has(it.path)} onChange={() => toggle(it.path)} /></label>
              <button className="fm-name linkish" onClick={() => open(it)}>
                {k === 'image' ? <img className="fm-thumb" loading="lazy" src={fs.publicUrl(bucket, it.path)} alt="" /> : <span className="fm-glyph" aria-hidden>{GLYPH[k]}</span>}
                <span className="fm-text">{it.name}</span>
              </button>
              <span className="fm-size hide-sm tnum muted small">{it.folder ? '—' : fs.fmtSize(it.size)}</span>
              <span className="fm-date hide-sm muted small">{it.updated ? fmtDate(it.updated) : '—'}</span>
              <span className="fm-acts row-acts">
                {!it.folder && <button className="icon-btn" title="Copy public link" onClick={() => copy(fs.publicUrl(bucket, it.path))}><Icon name="share" size={17} /></button>}
                <button className="icon-btn" title="Rename" onClick={() => rename(it)}><Icon name="edit" size={17} /></button>
                <button className="icon-btn" title="Move" onClick={() => moveTo([it])}><Icon name="arrow" size={17} /></button>
                <button className="icon-btn" title="Delete" onClick={() => del([it])}><Icon name="trash" size={17} /></button>
              </span>
            </div>
          );
        })}
        {!shown.length && !busy && (
          <div className="empty-card" style={{ margin: 18 }}>
            <Icon name="upload" size={28} />
            <h3>{q ? 'No matches' : 'This folder is empty'}</h3>
            <p>Drag files or whole folders here, or use Upload.</p>
          </div>
        )}
      </div>

      {jobs.length > 0 && (
        <details className="fm-jobs" open>
          <summary>Uploads ({jobs.filter((j) => j.state === 'ok').length}/{jobs.length})<button className="linkbtn" onClick={(e) => (e.preventDefault(), setJobs([]))}>Clear</button></summary>
          <ul>
            {jobs.map((j) => (
              <li key={j.id} className={'job-' + j.state}>
                <span>{{ wait: '⏳', run: '⬆️', ok: '✅', err: '❌' }[j.state]}</span>
                <span className="fm-text">{j.name}</span>
                {j.msg && <small className="errc">{j.msg}</small>}
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="muted small">Tip: file names are made URL-safe (letters, digits, <code>. _ - ( )</code>); Thai or special characters become “-”. Folders are created with a hidden placeholder file.</p>

      {drag && <div className="fm-drop">Drop files or folders to upload to <b>/{prefix}</b></div>}
      {toast && <div className="toast" role="status">{toast}</div>}

      {dlg && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={dlg.title} onMouseDown={(e) => e.target === e.currentTarget && closeDlg(null)}>
          <form className="modal-card" onSubmit={(e) => (e.preventDefault(), closeDlg(dlg.label ? new FormData(e.target).get('v').trim() : true))}>
            <h3>{dlg.title}</h3>
            {dlg.body && <p className="muted">{dlg.body}</p>}
            {dlg.label && (
              <label className="fld"><span>{dlg.label}</span><input name="v" autoFocus defaultValue={dlg.value} /></label>
            )}
            <div className="modal-acts">
              <button type="button" className="btn" onClick={() => closeDlg(null)}>Cancel</button>
              <button className={'btn ' + (dlg.danger ? 'danger' : 'solid')} autoFocus={!dlg.label}>{dlg.ok}</button>
            </div>
          </form>
        </div>
      )}

      {view && <Preview bucket={bucket} item={view} onClose={() => setView(null)} onCopy={copy} onRename={() => (setView(null), rename(view))} onDelete={() => (setView(null), del([view]))} />}
    </div>
  );
}

function Preview({ bucket, item, onClose, onCopy, onRename, onDelete }) {
  const url = fs.publicUrl(bucket, item.path);
  const k = kindOf(item);
  useEffect(() => {
    const on = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={item.name} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card wide">
        <div className="pv">
          {k === 'image' && <img src={url} alt={item.name} />}
          {k === 'audio' && <audio controls src={url} style={{ width: '100%' }} />}
          {k === 'video' && <video controls src={url} style={{ width: '100%', maxHeight: 360 }} />}
          {k === 'pdf' && <iframe title={item.name} src={url} />}
          {k === 'file' && <div className="pv-glyph">{GLYPH.file}</div>}
        </div>
        <h3 className="pv-name">{item.name}</h3>
        <dl className="pv-meta">
          <dt>Size</dt><dd>{fs.fmtSize(item.size)}</dd>
          <dt>Type</dt><dd>{item.type || '—'}</dd>
          <dt>Path</dt><dd>{bucket}/{item.path}</dd>
          <dt>URL</dt><dd className="pv-url">{url}</dd>
        </dl>
        <div className="modal-acts wrap-acts">
          <button className="btn solid sm" onClick={() => onCopy(url)}>Copy link</button>
          <a className="btn sm" href={fs.publicUrl(bucket, item.path, true)}>Download</a>
          <a className="btn sm" href={url} target="_blank" rel="noreferrer">Open</a>
          <button className="btn sm" onClick={onRename}>Rename</button>
          <button className="btn sm danger" onClick={onDelete}>Delete</button>
          <button className="btn sm" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
