import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertCircle, Gamepad2, LoaderCircle, MailCheck } from 'lucide-react';
import { api } from '../lib/api.js';
import { Button, Logo } from '../ui/Common.jsx';
import { useReducedMotion } from '../lib/motion.js';

function RecoveryShell({ children }) {
  const reduce = useReducedMotion();
  return (
    <main className="auth-page">
      <div className="auth-formside">
        <Logo />
        <section className={reduce ? '' : 'gf-auth-enter'}>
          <Link className="back-text" to="/signin">‹ Back to sign in</Link>
          {children}
        </section>
      </div>
      <aside className="auth-art">
        <div>
          <Gamepad2 size={24} aria-hidden="true" />
          <h2>Mosslight Hollow</h2>
          <Link to="/editor/demo/platformer">Explore this playable template</Link>
        </div>
      </aside>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [enabled, setEnabled] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.passwordResetStatus().then(status => {
      if (active) setEnabled(Boolean(status.enabled));
    }).catch(() => {
      if (active) setEnabled(false);
    });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not request a reset link. Try again shortly.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <RecoveryShell>
      <h1>Reset your password</h1>
      <p>We’ll email a one-time link if a password-based GameForge account uses that address.</p>
      {enabled === null && <p role="status">Checking email recovery availability…</p>}
      {enabled === false && (
        <div className="gf-error gf-error-box" role="status">
          <AlertCircle size={16} aria-hidden="true" />
          <span>Password recovery is not configured for this site. Sign in with Google or contact the site administrator.</span>
        </div>
      )}
      {enabled && !sent && (
        <form className="gf-form" onSubmit={submit}>
          <div className="gf-field-group">
            <label htmlFor="recovery-email">Email address</label>
            <input
              id="recovery-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={event => { setEmail(event.target.value); setError(''); }}
              aria-describedby={error ? 'recovery-error' : 'recovery-help'}
            />
            <small id="recovery-help" className="gf-field-help">The link expires after 20 minutes and can only be used once.</small>
          </div>
          {error && <div id="recovery-error" className="gf-error gf-error-box" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error}</span></div>}
          <Button type="submit" disabled={busy || !email.trim()}>
            {busy ? <><LoaderCircle size={16} className="gf-spin" aria-hidden="true" />Sending…</> : 'Send reset link'}
          </Button>
        </form>
      )}
      {enabled && sent && (
        <div className="gf-success" role="status">
          <MailCheck size={18} aria-hidden="true" />
          <span>If an account exists for that address, a reset link will arrive shortly. Check your inbox.</span>
        </div>
      )}
      <p className="auth-switch"><Link to="/signin">Return to sign in</Link></p>
    </RecoveryShell>
  );
}

export function ResetPasswordPage() {
  const location = useLocation();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setToken(new URLSearchParams(location.search).get('token') || '');
  }, [location.search]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must be no more than 72 UTF-8 bytes.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.resetPassword(token, password, confirmPassword);
      setComplete(true);
    } catch (err) {
      setError(err.message || 'This reset link is invalid or expired. Request a new one.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <RecoveryShell>
      <h1>Choose a new password</h1>
      <p>Use at least 8 characters. The reset link is single-use and expires after 20 minutes.</p>
      {!token && <div className="gf-error gf-error-box" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>This reset link is missing its token. <Link to="/forgot-password">Request another link</Link>.</span></div>}
      {error && <div className="gf-error gf-error-box" role="alert"><AlertCircle size={16} aria-hidden="true" /><span>{error} <Link to="/forgot-password">Request another link</Link>.</span></div>}
      {complete ? (
        <div className="gf-success" role="status">
          <MailCheck size={18} aria-hidden="true" />
          <span>Password updated. Other sessions have been signed out. <Link to="/signin">Sign in with your new password</Link>.</span>
        </div>
      ) : token && (
        <form className="gf-form" noValidate onSubmit={submit}>
          <div className="gf-field-group">
            <label htmlFor="reset-password">New password</label>
            <input id="reset-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={event => { setPassword(event.target.value); setError(''); }} />
          </div>
          <div className="gf-field-group">
            <label htmlFor="reset-password-confirm">Confirm new password</label>
            <input id="reset-password-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); setError(''); }} />
          </div>
          <Button type="submit" disabled={busy || password.length < 8 || !confirmPassword}>
            {busy ? <><LoaderCircle size={16} className="gf-spin" aria-hidden="true" />Updating…</> : 'Set new password'}
          </Button>
        </form>
      )}
      <p className="auth-switch"><Link to="/signin">Return to sign in</Link></p>
    </RecoveryShell>
  );
}
