import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Gamepad2, HelpCircle, LoaderCircle } from 'lucide-react';
import { api } from '../lib/api.js';
import { Button, Logo, Modal } from '../ui/Common.jsx';
import GoogleSignIn from '../ui/GoogleSignIn.jsx';
import { useReducedMotion } from '../lib/motion.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[A-Za-z0-9_]+$/;

export default function Auth({ mode, onAuthenticated, hasDraft }) {
  const register = mode === 'signup';
  const navigate = useNavigate();
  const here = useLocation();
  const reduce = useReducedMotion();

  const [values, setValues] = useState({ username: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  function validateField(name, val) {
    const trimmed = val.trim();
    if (name === 'username' && register) {
      if (!trimmed) return 'Choose a username.';
      if (trimmed.length < 3 || trimmed.length > 32) return 'Username must be 3–32 characters.';
      if (!USERNAME_RE.test(trimmed)) return 'Use only letters, numbers, or underscores.';
    }
    if (name === 'email') {
      if (!trimmed) return 'Enter your email address.';
      if (!EMAIL_RE.test(trimmed)) return 'Enter a valid email address (e.g. name@domain.com).';
    }
    if (name === 'password') {
      if (!val) return 'Enter your password.';
      if (register && val.length < 8) return 'Use at least 8 characters.';
      if (val.length > 72) return 'Password must be 72 characters or fewer.';
    }
    return '';
  }

  function validateAll(nextValues = values) {
    const errs = {};
    if (register) {
      const u = validateField('username', nextValues.username);
      if (u) errs.username = u;
    }
    const em = validateField('email', nextValues.email);
    if (em) errs.email = em;
    const pw = validateField('password', nextValues.password);
    if (pw) errs.password = pw;
    return errs;
  }

  function onChange(name, val) {
    const next = { ...values, [name]: val };
    setValues(next);
    if (error) setError('');
    if (touched[name]) {
      const msg = validateField(name, val);
      setFieldErrors(prev => ({ ...prev, [name]: msg }));
    }
  }

  function onBlur(name) {
    setTouched(prev => ({ ...prev, [name]: true }));
    const msg = validateField(name, values[name]);
    setFieldErrors(prev => ({ ...prev, [name]: msg }));
  }

  async function complete() {
    const destination = await onAuthenticated();
    navigate(destination || here.state?.from || '/projects', { replace: true });
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setTouched({ username: true, email: true, password: true });
    const errs = validateAll(values);
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    setError('');
    try {
      if (register) {
        await api.register(values.username.trim(), values.email.trim(), values.password);
      } else {
        await api.login(values.email.trim(), values.password);
      }
      await complete();
    } catch (err) {
      setError(err.message || 'Could not complete sign in. Check your credentials and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signInGoogle(credential) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.googleSignIn(credential);
      await complete();
    } catch (err) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-formside">
        <Logo />
        <section key={mode} className={reduce ? '' : 'gf-auth-enter'}>
          <Link className="back-text" to="/">‹ Back to GameForge</Link>
          <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            {hasDraft
              ? 'Sign in to save your open world to your project library.'
              : register
                ? 'Start building your first world in GameForge.'
                : 'Sign in to open your game projects.'}
          </p>

          <GoogleSignIn onCredential={signInGoogle} onError={setError} disabled={busy} />
          <div className="gf-auth-separator"><span>or use your email</span></div>

          <form className="gf-form" noValidate onSubmit={submit}>
            {register && (
              <div className="gf-field-group">
                <label htmlFor="auth-username">Username</label>
                <input
                  id="auth-username"
                  name="username"
                  autoComplete="username"
                  value={values.username}
                  onChange={e => onChange('username', e.target.value)}
                  onBlur={() => onBlur('username')}
                  aria-invalid={!!fieldErrors.username}
                  aria-describedby={fieldErrors.username ? 'err-username' : undefined}
                  placeholder="Your username"
                />
                {fieldErrors.username && <p id="err-username" className="gf-inline-error" role="alert">{fieldErrors.username}</p>}
              </div>
            )}

            <div className="gf-field-group">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={e => onChange('email', e.target.value)}
                onBlur={() => onBlur('email')}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'err-email' : undefined}
                placeholder="you@example.com"
              />
              {fieldErrors.email && <p id="err-email" className="gf-inline-error" role="alert">{fieldErrors.email}</p>}
            </div>

            <div className="gf-field-group">
              <div className="auth-label-row">
                <label htmlFor="auth-password">Password</label>
                {!register && (
                  <button
                    type="button"
                    className="auth-forgot-btn"
                    onClick={() => setForgotOpen(true)}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="password-field">
                <input
                  id="auth-password"
                  name="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  value={values.password}
                  onChange={e => onChange('password', e.target.value)}
                  onBlur={() => onBlur('password')}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'err-password' : undefined}
                  placeholder={register ? 'At least 8 characters' : 'Enter your password'}
                />
                <button
                  type="button"
                  className="gf-icon"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  title={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(v => !v)}
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && <p id="err-password" className="gf-inline-error" role="alert">{fieldErrors.password}</p>}
            </div>

            {error && (
              <div className="gf-error gf-error-box" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={16} className="gf-spin" aria-hidden="true" />
                  {register ? 'Creating account…' : 'Signing in…'}
                </>
              ) : (
                register ? 'Create account' : 'Sign in'
              )}
            </Button>
          </form>

          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to GameForge?'}{' '}
            <Link state={here.state} to={register ? '/signin' : '/signup'}>
              {register ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </section>
      </div>

      <aside className="auth-art">
        <div>
          <Gamepad2 size={24} />
          <h2>Mosslight Hollow</h2>
          <Link to="/editor/demo/platformer">Explore this playable template</Link>
        </div>
      </aside>

      {forgotOpen && (
        <Modal title="Password recovery" onClose={() => setForgotOpen(false)}>
          <div className="gf-forgot-modal">
            <div className="gf-forgot-head">
              <HelpCircle size={18} aria-hidden="true" />
              <strong>Need help getting back in?</strong>
            </div>
            <p>
              Email reset links are not configured on this instance yet. If your GameForge email matches a Google account, use <strong>Continue with Google</strong> to sign back in and set a new password under Settings.
            </p>
            <p>
              You can also keep building in <Link to="/editor/demo/platformer" onClick={() => setForgotOpen(false)}>guest editor mode</Link> without an account and export playable HTML5 builds anytime.
            </p>
            <div className="dialog-actions">
              <Button type="button" tone="secondary" onClick={() => setForgotOpen(false)}>Close</Button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
