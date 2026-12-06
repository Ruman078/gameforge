import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { AppShell } from './app/App.jsx';
import Home from './pages/Home.jsx';
import Library from './pages/Library.jsx';
import Guide from './pages/Guide.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/PasswordRecovery.jsx';
import LegalPage from './pages/Legal.jsx';
import { EditorLoading } from './ui/Common.jsx';

const syncPages = { Home, Library, Guide, Auth, Dashboard, EditorDemo: EditorLoading, ForgotPassword: ForgotPasswordPage, ResetPassword: ResetPasswordPage, Legal: LegalPage };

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
