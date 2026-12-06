import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppShell } from './app/App.jsx';
import Home from './pages/Home.jsx';
import Library from './pages/Library.jsx';
import Guide from './pages/Guide.jsx';
import Auth from './pages/Auth.jsx';

const syncPages = { Home, Library, Guide, Auth };

export function renderRoute(location) {
  return renderToString(
    <StaticRouter location={location}>
      <AppShell prerendered={syncPages} />
    </StaticRouter>
  );
}

export function renderHome() {
  return renderRoute('/');
}

export function renderNotFound() {
  return renderRoute('/404');
}
