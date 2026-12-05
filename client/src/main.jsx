import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './app/App.jsx';
import './styles/site.css';

const rootEl = document.getElementById('root');
const path = window.location.pathname;
const shouldHydrate = rootEl?.dataset.prerendered === 'home' && (path === '/' || path === '/welcome');

if (shouldHydrate) {
  hydrateRoot(rootEl, <App />);
} else {
  createRoot(rootEl).render(<App />);
}
