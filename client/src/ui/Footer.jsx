import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Common.jsx';

function Footer() {
  return (
    <footer className="gf-footer" aria-label="Site footer">
      <div className="footer-brand">
        <Logo />
        <p>Imagine. Build. Play. A browser 2D game studio with visual events and standalone HTML5 export.</p>
      </div>
      <div className="footer-cols">
        <div>
          <h2>Product</h2>
          <Link to="/">Overview</Link>
          <Link to="/#features">Features</Link>
          <Link to="/templates">Templates</Link>
          <Link to="/editor/demo/platformer">Open editor</Link>
        </div>
        <div>
          <h2>Resources</h2>
          <Link to="/guide">Documentation</Link>
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/about#credits">Credits</Link>
        </div>
        <div>
          <h2>Source</h2>
          <a href="https://github.com/Ruman078/gameforge" target="_blank" rel="noreferrer">GitHub repository</a>
          <Link to="/signin">Sign in</Link>
          <Link to="/signup">Create account</Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
