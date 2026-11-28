import { useState } from 'react';
import { useStore } from '../lib/store';
import { isCloud } from '../lib/supabase';
import * as cloud from '../lib/cloud';
import Icon from '../components/Icon';

// Shared sign-in / sign-up form (artists and admins use the same Supabase Auth account).
export default function AuthForm({ onDone, allowSignUp = true, title }) {
  const { dispatch, refresh } = useStore();
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    setBusy(true);
    try {
      if (isCloud) {
        if (mode === 'up') {
          const { needsConfirm } = await cloud.signUp(f.name.trim(), f.email.trim(), f.password);
          if (needsConfirm) {
            setMsg('Check your email and confirm your address, then sign in.');
            setMode('in');
            return;
          }
        } else await cloud.signIn(f.email.trim(), f.password);
        await refresh();
      } else {
        dispatch({ type: 'signIn', name: f.name || f.email.split('@')[0], email: f.email });
      }
      onDone?.();
    } catch (er) {
      setMsg(er.message || String(er));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel form auth" onSubmit={submit}>
      <h2 className="h2-sm">{title || (mode === 'in' ? 'Sign in' : 'Create your account')}</h2>
      {mode === 'up' && (
        <label className="fld"><span>Artist name</span><input required value={f.name} onChange={set('name')} autoComplete="nickname" /></label>
      )}
      <label className="fld"><span>Email</span><input required type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
      <label className="fld"><span>Password</span><input required type="password" minLength={8} value={f.password} onChange={set('password')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
      {msg && <div className="banner warn" role="alert"><Icon name="info" size={18} /> <span>{msg}</span></div>}
      <button className="btn solid" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Sign up'}</button>
      {allowSignUp && (
        <p className="muted small">
          {mode === 'in' ? 'No account yet? ' : 'Already registered? '}
          <button type="button" className="linkbtn" onClick={() => (setMode(mode === 'in' ? 'up' : 'in'), setMsg(''))}>{mode === 'in' ? 'Sign up' : 'Sign in'}</button>
        </p>
      )}
      {!isCloud && <p className="muted small">Demo mode: any email works and data stays in this browser.</p>}
    </form>
  );
}
