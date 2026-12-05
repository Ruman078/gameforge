import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppShell } from './app/App.jsx';

export function renderHome() {
  return renderToString(
    <StaticRouter location="/">
      <AppShell />
    </StaticRouter>
  );
}

export function renderNotFound() {
  return renderToString(
    <StaticRouter location="/404">
      <AppShell />
    </StaticRouter>
  );
}
