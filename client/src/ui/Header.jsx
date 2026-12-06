import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ChevronRight, Component } from 'lucide-react';
import { Logo, LinkButton } from './Common.jsx';

export default function Header({ user }) {
  const [open, setOpen] = useState(false);
  const [featuresActive, setFeaturesActive] = useState(false);
  const menuButton = useRef(null);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      menuButton.current?.focus();
    };
    const focusFirstLink = window.requestAnimationFrame(() => {
      document.querySelector('.gf-header nav[aria-label="Main navigation"] a')?.focus();
    });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFirstLink);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (pathname !== '/') {
      setFeaturesActive(false);
      return undefined;
    }
    if (hash === '#features') setFeaturesActive(true);
    const el = document.getElementById('features');
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      entries => {
        const visible = !!entries[0]?.isIntersecting;
        setFeaturesActive(visible || window.location.hash === '#features');
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pathname, hash]);

  function handleNavClick(url, e) {
    setOpen(false);
    if (url === '/#features' && pathname === '/') {
      e.preventDefault();
      setFeaturesActive(true);
      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
      if (window.location.hash !== '#features') {
        navigate('/#features', { replace: true });
      }
    }
  }

  const links = [
    ['/', 'Overview', pathname === '/' && !featuresActive && hash !== '#features'],
    ['/#features', 'Features', pathname === '/' && (featuresActive || hash === '#features')],
    ['/templates', 'Templates', pathname === '/templates'],
    ['/guide', 'Documentation', pathname === '/guide'],
    ['/about', 'About', pathname === '/about']
  ];

  return (
    <header className="gf-header">
      <div className="gf-header-inner">
        <Logo />
        <i className="nav-divider" aria-hidden="true" />
        <nav className={open ? 'show' : ''} aria-label="Main navigation">
          {links.map(([url, name, isActive]) => (
            <Link
              key={url}
              to={url}
              onClick={e => handleNavClick(url, e)}
              className={isActive ? 'active' : ''}
              aria-current={isActive ? (url.includes('#') ? 'location' : 'page') : undefined}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="nav-end">
          {user ? (
            <LinkButton to="/projects" tone="secondary">
              <Component size={16} />
              My projects
            </LinkButton>
          ) : (
            <>
              <Link className="nav-sign" to="/signin">Sign in</Link>
              <LinkButton to="/signup" className="nav-start">
                Get started <ChevronRight size={15} />
              </LinkButton>
            </>
          )}
          <button
            ref={menuButton}
            type="button"
            className="gf-icon mobile-menu"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            title={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            onClick={() => setOpen(v => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
