import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Gamepad2 } from 'lucide-react';
import Header from '../ui/Header.jsx';
import Footer from '../ui/Footer.jsx';
import { LinkButton } from '../ui/Common.jsx';

export default function NotFound({ user }) {
  return (
    <div className="gf-site">
      <Header user={user} />
      <main className="site-main gf-notfound">
        <div className="notfound-card">
          <div className="section-kicker"><span />404 · Route missing</div>
          <h1>This scene isn’t on the map.</h1>
          <p>The link may have moved, or this route only lives inside an open project workspace. Head back home or open a playable starter template.</p>
          <div className="notfound-actions">
            <LinkButton to="/"><ArrowLeft size={15} /> Return home</LinkButton>
            <LinkButton to="/templates" tone="secondary"><Compass size={15} /> Browse templates</LinkButton>
            <LinkButton to="/editor/demo/platformer" tone="ghost"><Gamepad2 size={15} /> Open editor</LinkButton>
          </div>
          <nav className="notfound-links" aria-label="Helpful destinations">
            <Link to="/guide">Documentation</Link>
            <Link to="/about">About GameForge</Link>
            <Link to="/signin">Sign in</Link>
          </nav>
        </div>
      </main>
      <Footer />
    </div>
  );
}
