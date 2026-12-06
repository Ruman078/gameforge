import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronDown, FolderKanban, LogOut, Settings as SettingsIcon } from 'lucide-react';
import { api } from '../lib/api.js';
import { Logo } from './Common.jsx';

export function AccountControls({ user, compact = false, onNavigate, onSignOut }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = e => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false);
    };
    const onKeyDown = e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const focusFirst = window.requestAnimationFrame(() => menuRef.current?.querySelector('[role="menuitem"]')?.focus());
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFirst);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const initial = (user.username || user.email || '?').trim().charAt(0).toUpperCase();

  async function go(path) {
    setOpen(false);
    if (onNavigate) {
      await onNavigate(path);
    } else {
      navigate(path);
    }
  }

  async function handleLogout() {
    setOpen(false);
    if (onSignOut) {
      await onSignOut();
      return;
    }
    try {
      await api.logout();
    } finally {
      navigate('/');
    }
  }

  return (
    <div className={'gf-account-controls' + (compact ? ' is-compact' : '')} ref={wrapRef}>
      {onNavigate ? (
        <button
          type="button"
          className="gf-icon gf-app-icon"
          aria-label="Account settings"
          title="Account settings"
          onClick={() => go('/settings')}
        >
          <SettingsIcon size={compact ? 16 : 18} />
        </button>
      ) : (
        <Link
          className="gf-icon gf-app-icon"
          to="/settings"
          aria-label="Account settings"
          title="Account settings"
        >
          <SettingsIcon size={compact ? 16 : 18} />
        </Link>
      )}

      <div className="gf-account-dropdown">
        <button
          type="button"
          ref={triggerRef}
          className="gf-avatar-trigger"
          aria-label={compact ? `Account menu for ${user.username}` : `${user.username} — account menu`}
          title={`Account (${user.username})`}
          aria-haspopup="menu"
          aria-controls={open ? menuId : undefined}
          aria-expanded={open}
          onKeyDown={e => {
            if (e.key === 'ArrowDown' && !open) {
              e.preventDefault();
              setOpen(true);
            }
          }}
          onClick={() => setOpen(v => !v)}
        >
          <span className="gf-avatar" aria-hidden="true">{initial}</span>
          {!compact && <span className="gf-avatar-name">{user.username}</span>}
          <ChevronDown size={14} className={open ? 'is-open' : ''} aria-hidden="true" />
        </button>

        {open && (
          <div
            id={menuId}
            ref={menuRef}
            className="gf-account-menu"
            role="menu"
            aria-label="Account options"
            onKeyDown={e => {
              if (e.key === 'Escape') {
                e.preventDefault();
                setOpen(false);
                triggerRef.current?.focus();
                return;
              }
              if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              const items = [...e.currentTarget.querySelectorAll('[role="menuitem"]')];
              const current = items.indexOf(document.activeElement);
              const index = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : current < 0 ? 0 : (current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
              items[index]?.focus();
            }}
            onBlur={e => {
              if (!wrapRef.current?.contains(e.relatedTarget)) setOpen(false);
            }}
          >
            <div className="gf-account-meta">
              <strong>{user.username}</strong>
              {user.email && <small>{user.email}</small>}
            </div>
            <button type="button" role="menuitem" onClick={() => go('/projects')}>
              <FolderKanban size={15} aria-hidden="true" />
              My projects
            </button>
            <button type="button" role="menuitem" onClick={() => go('/settings')}>
              <SettingsIcon size={15} aria-hidden="true" />
              Settings
            </button>
            <button type="button" role="menuitem" onClick={() => go('/guide')}>
              <BookOpen size={15} aria-hidden="true" />
              Docs
            </button>
            <hr />
            <button type="button" role="menuitem" className="is-danger" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        className="gf-icon gf-app-icon"
        aria-label="Sign out"
        title="Sign out"
        onClick={handleLogout}
      >
        <LogOut size={compact ? 16 : 17} />
      </button>
    </div>
  );
}

export default function AppHeader({ user, section = 'Workspace', onSignOut }) {
  return (
    <header className="gf-header gf-app-header">
      <div className="gf-header-inner">
        <Logo />
        <i className="nav-divider" aria-hidden="true" />
        <span className="workspace-tag">{section}</span>
        <div className="nav-end">
          <AccountControls user={user} onSignOut={onSignOut} />
        </div>
      </div>
    </header>
  );
}
