import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { browser as launchBrowser } from './browser.js';

const distDir = path.resolve('client/dist');
const mimes = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath.startsWith('/api/')) { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{}'); return; }
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) filePath = path.join(distDir, 'index.html');
  res.writeHead(200, { 'Content-Type': mimes[path.extname(filePath)] || 'application/octet-stream' }); res.end(fs.readFileSync(filePath));
});
const base = await new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port)));
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 375, height: 900 } });
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));
const user = { id: 'u-keyboard', username: 'Keyboard QA', email: 'keyboard@example.test', hasPassword: true, accent: '#b493ff' };
const projects = [{ id: 'p-keyboard', name: 'Keyboard World', gameType: 'Platformer', template: 'platformer', status: 'Draft', width: 1280, height: 720, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
await page.route('**/api/**', async route => {
  const req = route.request(), url = req.url(), method = req.method();
  if (url.endsWith('/auth/refresh')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user, accessToken: 'keyboard-test' }) });
  if (url.endsWith('/auth/preferences')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ preferences: { accent: '#b493ff' } }) });
  if (url.includes('/api/projects') && !url.includes('/versions') && method === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ projects }) });
  if (url.endsWith('/auth/login') && method === 'POST') return route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Test credentials rejected' }) });
  return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
});

async function active() {
  return page.evaluate(() => {
    const el = document.activeElement;
    const labelledBy=el?.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.innerText.trim()).filter(Boolean).join(' ');
    const nativeLabel=[...(el?.labels||[])].map(label=>label.innerText.trim()).filter(Boolean).join(' ');
    return {
      tag: el?.tagName,
      id: el?.id || '',
      label: el?.getAttribute('aria-label') || el?.getAttribute('title') || labelledBy || nativeLabel || el?.innerText?.trim()?.replace(/\s+/g, ' ').slice(0, 100) || '',
      role: el?.getAttribute('role') || '',
      outline: getComputedStyle(el).outlineStyle,
      insideDialog: !!el?.closest('dialog[open], [role="dialog"][aria-modal="true"]')
    };
  });
}
async function tabUntil(match, limit = 80) {
  for (let i = 0; i < limit; i++) {
    const state = await active();
    if (match(state)) return state;
    await page.keyboard.press('Tab');
  }
  throw new Error('Keyboard tab sequence did not reach target; last focus: ' + JSON.stringify(await active()));
}
async function waitFor(selector) { await page.waitForSelector(selector, { state: 'visible', timeout: 10000 }); }

const findings = {};
try {
  // Landing/mobile navigation
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  findings.landingFirstTab = await active();
  await tabUntil(s => s.label === 'Open navigation menu');
  await page.keyboard.press('Enter');
  findings.mobileMenuOpened = await page.locator('button[aria-label="Close navigation menu"]').getAttribute('aria-expanded');
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Overview');
  findings.mobileMenuOpenFocus = await active();
  await page.keyboard.press('Escape');
  findings.mobileMenuAfterEscape = await page.locator('button[aria-label="Open navigation menu"]').getAttribute('aria-expanded').catch(() => 'missing');
  findings.mobileMenuEscapeFocus = await active();

  // Project Library / create modal, focus cycle and focus return
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base + '/projects', { waitUntil: 'networkidle' });
  await waitFor('.project-cards');
  await tabUntil(s => /Create project/i.test(s.label));
  await page.evaluate(() => { window.__returnFocus = document.activeElement; });
  await page.keyboard.press('Enter');
  await waitFor('dialog.gf-modal.wizard[open]');
  findings.wizardInitialFocus = await active();
  let modalFirstReached = false;
  for (let i = 0; i < 50; i++) {
    const isFirst = await page.evaluate(() => {
      const dialog = document.querySelector('dialog.gf-modal.wizard');
      const first = [...dialog.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].find(el => el.offsetParent !== null);
      return document.activeElement === first;
    });
    if (isFirst) { modalFirstReached = true; break; }
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Shift+Tab');
  findings.wizardShiftTabWraps = await page.evaluate(() => {
    const dialog=document.querySelector('dialog.gf-modal.wizard');
    const focusables=[...dialog.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(el=>el.offsetParent!==null);
    return document.activeElement===focusables.at(-1);
  });
  await page.keyboard.press('Tab');
  findings.wizardTabWraps = await page.evaluate(() => {
    const dialog=document.querySelector('dialog.gf-modal.wizard');
    const focusables=[...dialog.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')].filter(el=>el.offsetParent!==null);
    return document.activeElement===focusables[0];
  });
  findings.wizardFirstReached = modalFirstReached;
  await tabUntil(s=>s.label==='Resolution preset');
  await page.keyboard.press('ArrowDown');
  await waitFor('[role="listbox"]');
  await page.keyboard.press('ArrowDown');
  findings.resolutionActiveOption = await page.locator('[role="combobox"]').getAttribute('aria-activedescendant');
  findings.resolutionActiveOptionName = await page.locator('[role="listbox"] [role="option"].is-active').innerText();
  await page.keyboard.press('Enter');
  findings.resolutionAfterKeyboard = await page.locator('[role="combobox"]').innerText();
  await page.keyboard.press('ArrowDown');
  await waitFor('[role="listbox"]');
  await page.keyboard.press('Tab');
  findings.resolutionClosesOnTab = await page.locator('[role="combobox"]').getAttribute('aria-expanded') === 'false';
  findings.resolutionTabNextFocus = await active();
  await page.keyboard.press('Escape');
  await page.waitForURL('**/projects');
  await page.waitForSelector('dialog.gf-modal.wizard', { state: 'detached' });
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-create-project'));
  findings.wizardEscapeFocusReturned = await page.evaluate(() => document.activeElement?.hasAttribute('data-create-project'));
  findings.wizardAfterCloseFocus = await active();

  // Account menu, library view toggle, project action menu, and delete dialog
  await page.goto(base + '/projects', { waitUntil: 'networkidle' });
  await waitFor('.project-cards');
  await tabUntil(s => s.label === 'Keyboard QA — account menu');
  await page.keyboard.press('Enter');
  await waitFor('.gf-account-menu[role="menu"]');
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
  findings.accountMenuOpenFocus = await active();
  await page.keyboard.press('ArrowDown');
  findings.accountMenuArrowFocus = await active();
  await page.keyboard.press('Escape');
  findings.accountMenuEscapeFocus = await active();

  await tabUntil(s => s.label === 'List view');
  await page.keyboard.press('Enter');
  findings.libraryListViewToggle = await page.getByRole('button', { name: 'List view' }).getAttribute('aria-pressed');
  await tabUntil(s => s.label === 'Actions for Keyboard World');
  await page.keyboard.press('Enter');
  await waitFor('.project-menu[role="menu"]');
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
  findings.libraryMenuOpenFocus = await active();
  await page.keyboard.press('ArrowDown');
  findings.libraryMenuArrowFocus = await active();
  await page.keyboard.press('Escape');
  findings.libraryMenuEscapeFocus = await active();
  await tabUntil(s => s.label === 'Actions for Keyboard World');
  await page.keyboard.press('Enter');
  await waitFor('.project-menu[role="menu"]');
  await tabUntil(s => s.label === 'Delete');
  await page.keyboard.press('Enter');
  await waitFor('dialog.gf-modal[open]');
  findings.deleteModalInitialFocus = await active();
  await page.keyboard.press('Shift+Tab');
  findings.deleteModalShiftTabWrapped = await page.evaluate(() => document.querySelector('dialog.gf-modal[open]')?.contains(document.activeElement));
  await page.keyboard.press('Escape');
  findings.deleteModalEscapeFocus = await active();

  // Editor menu, canvas tools and keyboard-only Play dialog.
  await page.goto(base + '/editor/demo/empty', { waitUntil: 'networkidle' });
  await waitFor('.gf-editor');
  await tabUntil(s => s.label === 'File');
  await page.keyboard.press('Enter');
  await waitFor('.gf-menu [role="menu"]');
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
  findings.editorMenuOpenFocus = await active();
  await page.keyboard.press('ArrowDown');
  findings.editorMenuArrowFocus = await active();
  await page.keyboard.press('Escape');
  findings.editorMenuEscapeFocus = await active();
  await tabUntil(s => s.label === 'Move tool (M)');
  const moveOutline = await active();
  await page.keyboard.press('Enter');
  findings.editorMoveToolToggles = await page.getByRole('button', { name: 'Move tool (M)' }).getAttribute('aria-pressed');
  findings.editorFocusRing = moveOutline.outline;
  await tabUntil(s => s.label === 'Play startup scene (F5)');
  await page.keyboard.press('Enter');
  await waitFor('[role="dialog"][aria-modal="true"]');
  findings.previewInitialFocus = await active();
  await page.keyboard.press('Tab');
  findings.previewTabWrapFocus = await active();
  await page.keyboard.press('Shift+Tab');
  findings.previewShiftWrapFocus = await active();
  await page.keyboard.press('Escape');
  await page.waitForSelector('.gf-playbackdrop', { state: 'detached' });
  findings.previewEscapeFocusReturned = await page.evaluate(() => document.activeElement?.getAttribute('title') === 'Play startup scene (F5)');

  // Sign-in form, validation focus, password visibility and API error announcement
  await page.goto(base + '/signin', { waitUntil: 'networkidle' });
  await tabUntil(s => s.id === 'auth-email');
  findings.signinEmailFocus = await active();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#err-email[role="alert"]');
  findings.signinInvalidEmailFocus = await active();
  findings.signinInvalidFieldWired = await page.locator('#auth-email').getAttribute('aria-describedby');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'auth-email');
  findings.signinSubmitMovesToFirstInvalid = await active();
  await page.keyboard.type('keyboard@example.test');
  await page.keyboard.press('Tab');
  await page.keyboard.type('not-a-real-password');
  await page.keyboard.press('Tab');
  findings.passwordToggleFocus = await active();
  await page.keyboard.press('Enter');
  findings.passwordVisibleAfterKeyboard = await page.locator('#auth-password').getAttribute('type');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await waitFor('[role="alert"].gf-error-box');
  findings.signinApiErrorAnnounced = await page.locator('[role="alert"].gf-error-box').innerText();

  // All visible icon-only buttons in the walked routes have accessible names.
  findings.unlabeledIconButtons = {};
  for (const route of ['/', '/signin', '/projects', '/projects/new', '/editor/demo/empty']) {
    await page.goto(base + route, { waitUntil: 'networkidle' });
    if (route === '/projects' || route === '/projects/new') await waitFor('.project-cards');
    if (route === '/editor/demo/empty') await waitFor('.gf-editor');
    findings.unlabeledIconButtons[route] = await page.evaluate(() => [...document.querySelectorAll('button')].flatMap(button => {
      const rect=button.getBoundingClientRect(),style=getComputedStyle(button);
      const visible=rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden';
      const name=button.getAttribute('aria-label')||button.getAttribute('title')||button.getAttribute('aria-labelledby')||button.innerText.trim();
      return visible&&!name?[button.outerHTML.slice(0,140)]:[];
    }));
  }

  assert.equal(findings.landingFirstTab.label, 'GameForge home');
  assert.equal(findings.landingFirstTab.outline, 'solid');
  assert.equal(findings.mobileMenuOpened, 'true');
  assert.equal(findings.mobileMenuOpenFocus.label, 'Overview');
  assert.equal(findings.mobileMenuAfterEscape, 'false');
  assert.equal(findings.mobileMenuEscapeFocus.label, 'Open navigation menu');
  assert.equal(findings.wizardInitialFocus.id, 'wizard-project-name');
  assert.equal(findings.wizardShiftTabWraps, true);
  assert.equal(findings.wizardTabWraps, true);
  assert.equal(findings.resolutionActiveOptionName, '1920 × 1080 (Full HD)');
  assert.equal(findings.resolutionAfterKeyboard, '1920 × 1080 (Full HD)');
  assert.equal(findings.resolutionClosesOnTab, true);
  assert.match(findings.resolutionTabNextFocus.label, /^Advanced settings/);
  assert.equal(findings.wizardEscapeFocusReturned, true);
  assert.equal(findings.accountMenuOpenFocus.role, 'menuitem');
  assert.equal(findings.accountMenuArrowFocus.label, 'Settings');
  assert.equal(findings.accountMenuEscapeFocus.label, 'Keyboard QA — account menu');
  assert.equal(findings.libraryListViewToggle, 'true');
  assert.equal(findings.libraryMenuOpenFocus.label, 'Open');
  assert.equal(findings.libraryMenuArrowFocus.label, 'Rename');
  assert.equal(findings.libraryMenuEscapeFocus.label, 'Actions for Keyboard World');
  assert.equal(findings.deleteModalEscapeFocus.label, 'Actions for Keyboard World');
  assert.equal(findings.editorMenuOpenFocus.role, 'menuitem');
  assert.equal(findings.editorMenuArrowFocus.label, 'Import project');
  assert.equal(findings.editorMenuEscapeFocus.label, 'File');
  assert.equal(findings.editorMoveToolToggles, 'true');
  assert.equal(findings.editorFocusRing, 'solid');
  assert.equal(findings.previewEscapeFocusReturned, true);
  assert.equal(findings.signinInvalidFieldWired, 'err-email');
  assert.equal(findings.signinSubmitMovesToFirstInvalid.id, 'auth-email');
  assert.equal(findings.passwordVisibleAfterKeyboard, 'text');
  assert.equal(findings.signinApiErrorAnnounced, 'Test credentials rejected');
  assert.deepEqual(findings.unlabeledIconButtons, { '/': [], '/signin': [], '/projects': [], '/projects/new': [], '/editor/demo/empty': [] });
  assert.deepEqual(pageErrors, []);

  console.log(JSON.stringify(findings, null, 2));
} finally { await browser.close(); server.close(); }
