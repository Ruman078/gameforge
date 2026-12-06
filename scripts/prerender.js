import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { getSiteUrl } from './site-url.js';
import { sharedPhaserAssetPath, sharedPhaserSourcePath } from './phaser-asset.js';

const SITE_URL = getSiteUrl();
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(rootDir, 'client');
const distDir = path.join(clientDir, 'dist');
const indexPath = path.join(distDir, 'index.html');
const rawTemplate = fs.readFileSync(indexPath, 'utf8');
const template = rawTemplate.replace(
  /<link rel="stylesheet" crossorigin href="([^"]+)">/,
  (_link, href) => `<link rel="preload" as="style" crossorigin href="${href}"><link rel="stylesheet" crossorigin href="${href}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" crossorigin href="${href}"></noscript>`
).replace('</head>', '<style>html{color-scheme:dark;background:#111015;color:#f7f4fb;font-family:Inter,ui-sans-serif,system-ui,sans-serif}body{margin:0;background:#111015;color:#f7f4fb}#root,.gf-site{min-height:100vh}</style></head>');

const PRERENDER_ROUTES = [
  {
    route: '/',
    file: 'index.html',
    tag: 'home',
    expectText: 'Build a world.',
    title: 'GameForge — Build & Export 2D Browser Games Visually',
    description:
      'Create, playtest, and export original 2D games directly in your browser. Scene editor, visual event logic, tilemaps, sprite animation, JS scripts, and single-file HTML5 export.'
  },
  {
    route: '/welcome',
    file: 'welcome.html',
    tag: 'home',
    expectText: 'Build a world.',
    title: 'GameForge — Build & Export 2D Browser Games Visually',
    description: 'Create, playtest, and export original 2D games directly in your browser.'
  },
  {
    route: '/templates',
    file: 'templates.html',
    tag: 'templates',
    expectText: 'Starter templates',
    title: 'Starter Templates — GameForge',
    description:
      'Browse playable 2D starter games built with GameForge—platformer, arcade shooter, endless runner, and top-down adventure. Open any world in the visual editor.'
  },
  {
    route: '/guide',
    file: 'guide.html',
    tag: 'guide',
    expectText: 'Documentation',
    title: 'Documentation — GameForge',
    description:
      'Engine manual for GameForge: scene layout, Arcade and Matter physics, tilemap painting, visual event sheets, live playtesting, saving, and standalone HTML5 export.'
  },
  {
    route: '/about',
    file: 'about.html',
    tag: 'about',
    expectText: 'Imagine. Build. Play',
    title: 'About GameForge — Browser 2D Game Studio',
    description:
      'About GameForge, how project privacy works for guest and signed-in creators, team credits, and links to the open source repository.'
  },
  {
    route: '/terms',
    file: 'terms.html',
    tag: 'terms',
    expectText: 'Terms of Service',
    title: 'Terms of Service — GameForge',
    description: 'Terms for using GameForge, saving projects, publishing games, and reporting published content.'
  },
  {
    route: '/privacy',
    file: 'privacy.html',
    tag: 'privacy',
    expectText: 'Privacy Notice',
    title: 'Privacy Notice — GameForge',
    description: 'Learn what GameForge stores for accounts, projects, published games, reports, and sign-in sessions.'
  },
  {
    route: '/projects',
    file: 'projects.html',
    tag: 'projects',
    expectText: 'Project library',
    title: 'Project library — GameForge',
    description: 'Your GameForge workspace for saved projects and playable starter worlds.',
    noindex: true
  },
  {
    route: '/projects/new',
    file: 'projects-new.html',
    tag: 'projects-new',
    expectText: 'Project library',
    title: 'New project — GameForge',
    description: 'Create a new GameForge project in your private workspace.',
    noindex: true
  },
  {
    route: '/settings',
    file: 'settings.html',
    tag: 'settings',
    expectText: 'Restoring session',
    title: 'Account settings — GameForge',
    description: 'Manage your GameForge account and workspace preferences.',
    noindex: true
  },
  {
    route: '/editor/demo/empty',
    file: 'editor-demo-empty.html',
    tag: 'editor-demo',
    expectText: 'Opening your scene…',
    title: 'Editor — GameForge',
    description: 'Open the GameForge scene editor.',
    noindex: true
  },
  ...['platformer', 'arcade', 'runner', 'top-down'].map(template => ({
    route: `/editor/demo/${template}`,
    file: `editor-demo-${template}.html`,
    tag: 'editor-demo',
    expectText: 'Opening your scene…',
    title: 'Editor — GameForge',
    description: 'Open the GameForge scene editor.',
    noindex: true
  })),
  {
    route: '/editor/example',
    file: 'editor.html',
    tag: 'editor',
    expectText: 'Opening your scene…',
    title: 'Editor — GameForge',
    description: 'Open a saved GameForge project in the scene editor.',
    noindex: true
  },
  {
    route: '/signin',
    file: 'signin.html',
    tag: 'signin',
    expectText: 'Sign in',
    title: 'Sign in — GameForge',
    description:
      'Sign in to your GameForge account to open saved 2D game projects, version history, and uploaded sprites or audio across sessions.'
  },
  {
    route: '/signup',
    file: 'signup.html',
    tag: 'signup',
    expectText: 'Create account',
    title: 'Create account — GameForge',
    description:
      'Create a free GameForge account to save 2D game projects, custom artwork, sound clips, and snapshots in your workspace library.'
  },
  {
    route: '/forgot-password',
    file: 'forgot-password.html',
    tag: 'forgot-password',
    expectText: 'Reset your password',
    title: 'Reset your password — GameForge',
    description: 'Request a secure, single-use GameForge password reset link by email.',
    noindex: true
  },
  {
    route: '/reset-password',
    file: 'reset-password.html',
    tag: 'reset-password',
    expectText: 'Choose a new password',
    title: 'Choose a new password — GameForge',
    description: 'Set a new password for your GameForge account using your secure reset link.',
    noindex: true
  }
];

function escapeAttr(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyHeadMeta(baseHtml, { route, title, description, noindex = false }) {
  const canonical = `${SITE_URL}${route === '/' ? '/' : route}`;
  const safeTitle = escapeAttr(title);
  const safeDesc = escapeAttr(description);
  return baseHtml
    .replace(/<title>.*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${safeDesc}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${safeTitle}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${safeDesc}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${safeTitle}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${safeDesc}">`)
    .replace('</head>', `${noindex ? '<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">' : ''}</head>`);
}

const vite = await createServer({
  root: clientDir,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom'
});

try {
  const { renderRoute, renderNotFound } = await vite.ssrLoadModule('/src/entry-prerender.jsx');

  for (const spec of PRERENDER_ROUTES) {
    const html = renderRoute(spec.route);
    if (!html || !html.includes(spec.expectText)) {
      throw new Error(`Prerender check failed on ${spec.route}: missing "${spec.expectText}"`);
    }
    const pageHtml = applyHeadMeta(template, spec).replace(
      '<div id="root"><!--app-html--></div>',
      `<div id="root" data-prerendered="${spec.tag}">${html}</div>`
    );
    fs.writeFileSync(path.join(distDir, spec.file), pageHtml, 'utf8');
    console.log(`Prerendered dist/${spec.file} (${Math.round(Buffer.byteLength(pageHtml) / 1024)} KB)`);
  }

  const notFoundHtml = renderNotFound();
  const final404 = applyHeadMeta(template, {
    route: '/404',
    title: 'Page not found — GameForge',
    description: 'The requested GameForge page could not be found.'
  }).replace('<div id="root"><!--app-html--></div>', `<div id="root">${notFoundHtml}</div>`);
  fs.writeFileSync(path.join(distDir, '404.html'), final404, 'utf8');
  console.log(`Prerendered dist/404.html (${Math.round(Buffer.byteLength(final404) / 1024)} KB)`);
  for (const file of ['llms.txt', 'manifest.webmanifest', '.well-known/ard.json']) {
    if (!fs.existsSync(path.join(distDir, file))) {
      throw new Error(`Expected public/${file} to be copied into dist.`);
    }
  }
  const runtimePath = path.join(distDir, sharedPhaserAssetPath.replace(/^\//, ''));
  fs.mkdirSync(path.dirname(runtimePath), { recursive: true });
  fs.copyFileSync(sharedPhaserSourcePath, runtimePath);
  console.log(`Copied shared Phaser runtime to dist/${path.relative(distDir, runtimePath)}`);
  // Sitemap output is served dynamically so it can include only currently published games.
  fs.rmSync(path.join(distDir, 'sitemap.xml'), { force: true });
} finally {
  await vite.close();
}
