import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './app/App.jsx';
import './styles/site.css';
import { EditorLoading } from './ui/Common.jsx';

const LOADERS = {
  home: async () => ({ Home: (await import('./pages/Home.jsx')).default }),
  templates: async () => ({ Library: (await import('./pages/Library.jsx')).default }),
  guide: async () => ({ Guide: (await import('./pages/Guide.jsx')).default }),
  about: async () => ({ Guide: (await import('./pages/Guide.jsx')).default }),
  signin: async () => ({ Auth: (await import('./pages/Auth.jsx')).default }),
  signup: async () => ({ Auth: (await import('./pages/Auth.jsx')).default }),
  'forgot-password': async () => ({ ForgotPassword: (await import('./pages/PasswordRecovery.jsx')).ForgotPasswordPage }),
  'reset-password': async () => ({ ResetPassword: (await import('./pages/PasswordRecovery.jsx')).ResetPasswordPage }),
  projects: async () => ({ Dashboard: (await import('./pages/Dashboard.jsx')).default }),
  'projects-new': async () => ({ Dashboard: (await import('./pages/Dashboard.jsx')).default }),
  'editor-demo': async () => ({ EditorDemo: EditorLoading }),
  settings: async () => ({}),
  editor: async () => ({})
};

async function mount() {
  const rootEl = document.getElementById('root');
  const tag = rootEl?.dataset.prerendered;
  const path = window.location.pathname;
  const routeKey = path === '/' || path === '/welcome'
    ? 'home'
    : path === '/projects/new'
      ? 'projects-new'
      : path.startsWith('/projects')
        ? 'projects'
        : path === '/settings'
          ? 'settings'
          : path.startsWith('/editor/demo/')
            ? 'editor-demo'
            : path.startsWith('/editor/')
              ? 'editor'
              : path.slice(1);

  if (tag && tag === routeKey) {
    const prerendered = LOADERS[tag] ? await LOADERS[tag]() : undefined;
    hydrateRoot(rootEl, <App prerendered={prerendered} />);
    return;
  }

  createRoot(rootEl).render(<App />);
}

mount();
