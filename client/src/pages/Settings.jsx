import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Sparkles } from 'lucide-react';
import AppHeader from '../ui/AppHeader.jsx';
import { api } from '../lib/api.js';
import { Button, Feedback, Modal } from '../ui/Common.jsx';
import { applyTheme } from '../lib/theme.js';

const ACCENT_PRESETS = [
  { hex: '#b493ff', name: 'Amethyst' },
  { hex: '#77cced', name: 'Sky' },
  { hex: '#85d6ba', name: 'Mint' },
  { hex: '#eba57f', name: 'Ember' },
  { hex: '#f48c99', name: 'Rose' },
  { hex: '#fde047', name: 'Sun' }
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export default function Settings({ user }) {
  const [prefs, setPrefs] = useState(null);
  const [hexInput, setHexInput] = useState('#b493ff');
  const [hexError, setHexError] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [del, setDel] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [busy, setBusy] = useState(false);

  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showDelPw, setShowDelPw] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    api.getPrefs()
      .then(p => {
        const next = { theme: p.theme || 'dark', accent: p.accent || '#b493ff', ...p };
        setPrefs(next);
        setHexInput(next.accent);
      })
      .catch(e => setError(e.message));
  }, []);

  async function run(fn) {
    if (busy) return;
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateAndPersistTheme(nextTheme, nextAccent, message) {
    const cleanAccent = HEX_RE.test(nextAccent) ? nextAccent.toLowerCase() : (prefs?.accent || '#b493ff');
    const nextPrefs = { ...(prefs || {}), theme: nextTheme, accent: cleanAccent };
    setPrefs(nextPrefs);
    setHexInput(cleanAccent);
    setHexError('');
    applyTheme(nextPrefs);
    try {
      const saved = await api.setPrefs({ theme: nextPrefs.theme, accent: nextPrefs.accent });
      setPrefs(saved);
      if (message) setInfo(message);
    } catch (e) {
      setError(e.message);
    }
  }

  function handleHexChange(val) {
    setHexInput(val);
    const normalized = val.startsWith('#') ? val : '#' + val;
    if (HEX_RE.test(normalized)) {
      updateAndPersistTheme(prefs?.theme || 'dark', normalized, 'Accent color applied.');
    } else {
      setHexError('Enter a valid 6-digit hex color (e.g. #b493ff).');
    }
  }

  async function saveAppearance(e) {
    e.preventDefault();
    const normalized = hexInput.startsWith('#') ? hexInput : '#' + hexInput;
    if (!HEX_RE.test(normalized)) {
      setHexError('Enter a valid 6-digit hex color before saving.');
      return;
    }
    await run(async () => {
      const saved = await api.setPrefs({ theme: prefs.theme || 'dark', accent: normalized.toLowerCase() });
      setPrefs(saved);
      setHexInput(saved.accent || normalized.toLowerCase());
      applyTheme(saved);
      setInfo('Appearance saved.');
    });
  }

  async function savePassword(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    await run(async () => {
      await api.changePassword(data.get('current'), data.get('next'));
      form.reset();
      setInfo('Password updated.');
    });
  }

  async function deleteAccount(e) {
    e.preventDefault();
    if (deleteText.trim() !== 'DELETE') return;
    const data = new FormData(e.currentTarget);
    await run(async () => {
      await api.deleteAccount(data.get('password') || '');
      applyTheme();
      navigate('/');
    });
  }

  const activeAccent = (prefs?.accent || '#b493ff').toLowerCase();

  return (
    <div className="gf-site">
      <AppHeader user={user} section="Settings" />
      <main className="site-main interior settings-page">
        <Link to="/projects" className="back-text">‹ Project library</Link>
        <h1>Account settings<span>.</span></h1>
        <p>{user.username} · {user.email}</p>

        <Feedback error={error} />
        {info && <p role="status" className="gf-success">{info}</p>}

        <section>
          <h2>Appearance</h2>
          {prefs && (
            <form className="gf-form settings-appearance-form" onSubmit={saveAppearance}>
              <label>
                Theme
                <select
                  value={prefs.theme || 'dark'}
                  onChange={e => updateAndPersistTheme(e.target.value, activeAccent, 'Theme updated.')}
                >
                  <option value="dark">Dark</option>
                  <option value="light">Light</option>
                  <option value="contrast">High contrast</option>
                </select>
              </label>

              <div className="settings-accent-block">
                <span className="settings-field-label">Accent color</span>
                <div className="settings-accent-row">
                  <label className="settings-swatch-input" title="Pick custom accent color">
                    <span className="sr-only">Color picker</span>
                    <input
                      type="color"
                      aria-label="Pick custom accent color"
                      value={HEX_RE.test(activeAccent) ? activeAccent : '#b493ff'}
                      onChange={e => updateAndPersistTheme(prefs.theme || 'dark', e.target.value, 'Accent color applied.')}
                    />
                  </label>
                  <input
                    type="text"
                    className="settings-hex-input"
                    aria-label="Accent hex code"
                    value={hexInput}
                    maxLength={7}
                    onChange={e => handleHexChange(e.target.value)}
                    placeholder="#b493ff"
                  />
                  <div className="settings-presets" role="group" aria-label="Preset accent colors">
                    {ACCENT_PRESETS.map(preset => {
                      const selected = activeAccent === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          className={'settings-preset-btn' + (selected ? ' is-selected' : '')}
                          style={{ '--preset-color': preset.hex }}
                          title={`${preset.name} (${preset.hex})`}
                          aria-label={`Use ${preset.name} accent ${preset.hex}`}
                          aria-pressed={selected}
                          onClick={() => updateAndPersistTheme(prefs.theme || 'dark', preset.hex, `${preset.name} accent applied.`)}
                        >
                          {selected && <Check size={13} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {hexError && <p className="gf-inline-error" role="alert">{hexError}</p>}

                <div className="settings-accent-preview" aria-label="Live accent preview">
                  <span className="settings-preview-badge"><Sparkles size={13} aria-hidden="true" /> Live preview</span>
                  <span className="settings-preview-chip">Active rule</span>
                  <span className="settings-preview-btn">Primary action</span>
                </div>
              </div>

              <Button disabled={busy}>Save appearance</Button>
            </form>
          )}
        </section>

        <section>
          <h2>Change password</h2>
          {!user.hasPassword && (
            <p>You signed in with Google. Set a password to also sign in with email.</p>
          )}
          <form className="gf-form" onSubmit={savePassword}>
            <label>
              Current password
              <div className="password-field">
                <input
                  name="current"
                  autoComplete="current-password"
                  type={showCurrentPw ? 'text' : 'password'}
                  required={!!user.hasPassword}
                  placeholder={user.hasPassword ? 'Enter current password' : 'Leave blank if adding a password'}
                />
                <button
                  type="button"
                  className="gf-icon"
                  aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                  title={showCurrentPw ? 'Hide current password' : 'Show current password'}
                  onClick={() => setShowCurrentPw(v => !v)}
                >
                  {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label>
              New password
              <div className="password-field">
                <input
                  name="next"
                  autoComplete="new-password"
                  type={showNewPw ? 'text' : 'password'}
                  minLength={8}
                  maxLength={72}
                  required
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  className="gf-icon"
                  aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                  title={showNewPw ? 'Hide new password' : 'Show new password'}
                  onClick={() => setShowNewPw(v => !v)}
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <Button tone="secondary" disabled={busy}>Update password</Button>
          </form>
        </section>

        <section>
          <h2>Delete account</h2>
          <p>Deletes your account, projects, versions, and uploaded assets permanently.</p>
          <Button
            tone="danger"
            onClick={() => {
              setError('');
              setDeleteText('');
              setDel(true);
            }}
          >
            Delete account
          </Button>
        </section>
      </main>

      {del && (
        <Modal title="Permanently delete account" onClose={() => setDel(false)}>
          <form className="gf-form" onSubmit={deleteAccount}>
            <div className="gf-error gf-error-box">
              <AlertCircle size={16} aria-hidden="true" />
              <span>This deletes all saved projects, version snapshots, and uploaded assets. It cannot be undone.</span>
            </div>
            {user.hasPassword && (
              <label>
                Password
                <div className="password-field">
                  <input
                    required
                    name="password"
                    type={showDelPw ? 'text' : 'password'}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="gf-icon"
                    aria-label={showDelPw ? 'Hide password' : 'Show password'}
                    title={showDelPw ? 'Hide password' : 'Show password'}
                    onClick={() => setShowDelPw(v => !v)}
                  >
                    {showDelPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            )}
            <label>
              Type <code>DELETE</code> to confirm
              <input
                type="text"
                value={deleteText}
                onChange={e => setDeleteText(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                required
              />
            </label>
            <Feedback error={error} />
            <div className="dialog-actions">
              <Button tone="secondary" type="button" onClick={() => setDel(false)}>Cancel</Button>
              <Button tone="danger" disabled={busy || deleteText.trim() !== 'DELETE'}>Delete permanently</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
