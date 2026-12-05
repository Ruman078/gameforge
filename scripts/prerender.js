import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(rootDir, 'client');
const distDir = path.join(clientDir, 'dist');
const indexPath = path.join(distDir, 'index.html');

const template = fs.readFileSync(indexPath, 'utf8');

const vite = await createServer({
  root: clientDir,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom'
});

try {
  const { renderHome, renderNotFound } = await vite.ssrLoadModule('/src/entry-prerender.jsx');

  const homeHtml = renderHome();
  if (!homeHtml || !homeHtml.includes('Build a world.')) {
    throw new Error('Prerender check failed: Home output missing hero headline');
  }

  const finalHome = template.replace(
    '<div id="root"><!--app-html--></div>',
    `<div id="root" data-prerendered="home">${homeHtml}</div>`
  );
  fs.writeFileSync(indexPath, finalHome, 'utf8');

  const notFoundHtml = renderNotFound();
  const final404 = template
    .replace(
      /<title>.*?<\/title>/,
      '<title>Page not found — GameForge</title>'
    )
    .replace(
      '<div id="root"><!--app-html--></div>',
      `<div id="root">${notFoundHtml}</div>`
    );
  fs.writeFileSync(path.join(distDir, '404.html'), final404, 'utf8');

  console.log(
    `Prerendered dist/index.html (${Math.round(Buffer.byteLength(finalHome) / 1024)} KB) and dist/404.html (${Math.round(Buffer.byteLength(final404) / 1024)} KB)`
  );
} finally {
  await vite.close();
}
