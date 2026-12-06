import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { SHARED_PHASER_ASSET_PATH } from '../../../shared/runtime.js';

const publicRoutes = ['/', '/templates', '/guide', '/about', '/terms', '/privacy', '/signin', '/signup'];
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const absolute = (origin, pathname) => new URL(pathname, origin).toString();
const gameIdSchema = z.string().uuid();
const reportSchema = z.object({
  category: z.enum(['copyright', 'personal-data', 'malware', 'abuse', 'other']),
  details: z.string().trim().min(10).max(1500)
});

function validId(value) {
  const result = gameIdSchema.safeParse(value);
  return result.success ? result.data : null;
}

function respond(res, status, headers, body) {
  res.statusCode = status;
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  res.end(body);
  return res;
}

export function publicGameRoutes(published) {
  const router = Router();
  const reportLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 8,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many reports from this connection. Try again later.' } }
  });
  router.get('/:id', async (req, res) => {
    const id = validId(req.params.id);
    if (!id) return res.status(404).json({error:{code:'NOT_FOUND',message:'The requested game was not found.'}});
    const game = await published.byId(id);
    if (!game) return res.status(404).json({error:{code:'NOT_FOUND',message:'The requested game was not found.'}});
    res.set('Cache-Control','private, no-store').json({game});
  });
  router.post('/:id/reports', reportLimit, async (req, res) => {
    const id = validId(req.params.id);
    if (!id) return res.status(404).json({error:{code:'NOT_FOUND',message:'The requested game was not found.'}});
    const input = reportSchema.parse(req.body);
    const report = await published.report(id, input.category, input.details);
    res.status(201).json({report});
  });
  return router;
}

function playPageHtml(game, id, config) {
  const title = escapeHtml(game.title);
  const creator = escapeHtml(game.creator);
  const description = escapeHtml(game.description || `Play ${game.title} by ${game.creator} in your browser.`);
  const canonical = absolute(config.CLIENT_ORIGIN, `/play/${id}`);
  const image = absolute(config.CLIENT_ORIGIN, game.thumbnailPath || '/og-image.png');
  const frame = escapeHtml(`/play/${id}/game`);
  const phaserTransfer = game.sharedPhaser
    ? `<script>(function(){const frame=document.getElementById('published-game');let sourcePromise;const load=()=>sourcePromise||(sourcePromise=fetch('${SHARED_PHASER_ASSET_PATH}',{credentials:'omit',cache:'force-cache'}).then(response=>{if(!response.ok)throw Error('Shared game engine unavailable');return response.text()}));window.addEventListener('message',event=>{if(event.source!==frame.contentWindow||event.data?.type!=='gameforge:phaser-ready')return;load().then(source=>frame.contentWindow.postMessage({type:'gameforge:phaser-source',source},'*')).catch(()=>{});});})();</script>`
    : '';
  const reportUi = `<dialog id="report-dialog" class="report-dialog" aria-labelledby="report-title"><h2 id="report-title">Report this game</h2><p>Tell us what should be reviewed. Do not include sensitive personal information.</p><form id="report-form"><label>Reason<select name="category" required><option value="">Choose a reason</option><option value="copyright">Copyright or ownership concern</option><option value="personal-data">Personal information</option><option value="malware">Malicious or unsafe content</option><option value="abuse">Abusive or harmful content</option><option value="other">Other concern</option></select></label><label>Details<textarea name="details" minlength="10" maxlength="1500" required></textarea></label><p id="report-status" class="report-status" role="status" aria-live="polite"></p><div class="report-actions"><button type="button" id="report-cancel">Cancel</button><button type="submit">Send report</button></div></form></dialog><script>(function(){const dialog=document.getElementById('report-dialog'),link=document.getElementById('report-link'),form=document.getElementById('report-form'),status=document.getElementById('report-status'),cancel=document.getElementById('report-cancel'),submit=form.querySelector('[type="submit"]');link.addEventListener('click',event=>{event.preventDefault();dialog.showModal();});cancel.addEventListener('click',()=>dialog.close());form.addEventListener('submit',async event=>{event.preventDefault();if(!form.reportValidity())return;submit.disabled=true;status.textContent='Sending report…';try{const response=await fetch('/api/public/games/${id}/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({category:form.elements.category.value,details:form.elements.details.value})});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error?.message||'The report could not be sent. Try again later.');form.reset();status.textContent='Report received. Thank you.';}catch(error){status.textContent=error.message||'The report could not be sent. Try again later.';}finally{submit.disabled=false;}});})();</script>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — GameForge</title><meta name="description" content="${description}"><link rel="canonical" href="${escapeHtml(canonical)}">
<meta property="og:type" content="website"><meta property="og:title" content="${title} — GameForge"><meta property="og:description" content="${description}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:image:alt" content="${title} game artwork">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title} — GameForge"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${escapeHtml(image)}">
<link rel="icon" href="/favicon.svg"><style>
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#111014;color:#f7f4fb;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}body{padding:24px}.page{width:min(1100px,100%);margin:auto}.top{display:flex;align-items:center;justify-content:space-between;margin:0 0 24px}.brand{font-weight:800;letter-spacing:-.04em;color:inherit;text-decoration:none}.brand span{color:#a77bff}.back{color:#c8b6f5;text-decoration:none;font-size:14px}.heading{display:flex;align-items:end;justify-content:space-between;gap:24px;margin:0 0 18px}.heading h1{font-size:clamp(28px,5vw,52px);line-height:1.02;letter-spacing:-.055em;margin:0}.heading p{margin:10px 0 0;color:#b9b3c3}.heading strong{color:#fff}.actions{display:flex;gap:10px;flex-shrink:0}.actions a{display:inline-flex;min-height:44px;align-items:center;justify-content:center;padding:0 17px;border-radius:8px;font-weight:700;text-decoration:none}.make{color:#17131f;background:#b28bff}.game{width:100%;aspect-ratio:16/9;min-height:340px;border:1px solid #403947;background:#08070a;border-radius:12px;overflow:hidden}.game iframe{display:block;width:100%;height:100%;border:0;background:#111}.foot{display:flex;justify-content:space-between;gap:12px;color:#948d9f;font-size:13px;margin-top:12px}@media(max-width:650px){body{padding:16px}.heading{display:block}.actions{margin-top:16px}.game{min-height:250px}.foot{flex-direction:column}}
</style><style>.foot{align-items:center}.report-link{display:inline-flex;min-height:40px;align-items:center;padding:0 12px;border:1px solid #51485e;border-radius:7px;color:#d7cee3;text-decoration:none;font-weight:650}.report-link:hover{border-color:#b28bff;color:#fff}.report-dialog{width:min(520px,calc(100% - 32px));border:1px solid #51485e;border-radius:14px;background:#19171f;color:#f7f4fb;padding:22px;box-shadow:0 24px 80px #000a}.report-dialog::backdrop{background:#09080dcc;backdrop-filter:blur(4px)}.report-dialog h2{margin:0 0 6px;font-size:22px}.report-dialog p{color:#b9b3c3;line-height:1.5}.report-dialog label{display:grid;gap:6px;margin:14px 0;color:#d9d3e2;font-size:14px}.report-dialog select,.report-dialog textarea{width:100%;border:1px solid #4b4457;border-radius:7px;background:#100f14;color:#f7f4fb;padding:10px;font:inherit}.report-dialog textarea{min-height:110px;resize:vertical}.report-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:14px}.report-actions button{min-height:40px;padding:0 14px;border:1px solid #51485e;border-radius:7px;background:transparent;color:#f7f4fb;font:inherit;cursor:pointer}.report-actions button[type=submit]{border-color:#b28bff;background:#b28bff;color:#17131f;font-weight:700}.report-status{min-height:1.5em;margin:8px 0 0!important;font-size:14px}@media(max-width:650px){.foot{align-items:flex-start}.report-dialog{padding:18px}}</style></head><body><main class="page"><header class="top"><a class="brand" href="/">Game<span>Forge</span></a><a class="back" href="/templates">Explore templates</a></header><section class="heading"><div><h1>${title}</h1><p>Created by <strong>${creator}</strong></p></div><nav class="actions" aria-label="Game actions"><a class="make" href="/templates">Make your own</a></nav></section><div class="game"><iframe id="published-game" title="Play ${title}" src="${frame}" sandbox="allow-scripts allow-pointer-lock" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe></div><footer class="foot"><span>Published with GameForge</span><span>Game code runs in an isolated frame.</span><a id="report-link" class="report-link" href="#report-dialog">Report this game</a></footer></main>${reportUi}${phaserTransfer}</body></html>`;
}

export async function sendPlayPage(req, res, published, config, idValue = req.params?.id || req.query?.id) {
  const id = validId(idValue);
  if (!id) return respond(res,404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'},'<!doctype html><title>Game not found — GameForge</title><h1>Game not found</h1><p>This published game is unavailable.</p>');
  const game = await published.byId(id);
  if (!game) return respond(res,404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'},'<!doctype html><title>Game not found — GameForge</title><h1>Game not found</h1><p>This published game is unavailable.</p>');
  return respond(res,200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff'},playPageHtml(game,id,config));
}

export async function sendPlayGame(req, res, published, idValue = req.params?.id || req.query?.id) {
  const id = validId(idValue);
  if (!id) return respond(res,404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'private, no-store'},'Game not found');
  const html = await published.htmlById(id);
  if (!html) return respond(res,404,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'private, no-store'},'Game not found');
  return respond(res,200,{
    'Content-Type':'text/html; charset=utf-8',
    'Cache-Control':'private, no-store',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src 'none'; worker-src blob:; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-pointer-lock"
  },html);
}

export function playRoutes(published, config) {
  const router = Router();
  router.get('/:id/game', (req,res) => sendPlayGame(req,res,published));
  router.get('/:id', (req,res) => sendPlayPage(req,res,published,config));
  return router;
}

export async function sendSitemap(req, res, published, config) {
  const ids = await published.allIds();
  const urls = [...publicRoutes, ...ids.map(id => `/play/${id}`)];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(route => `<url><loc>${escapeHtml(absolute(config.CLIENT_ORIGIN,route))}</loc></url>`).join('')}</urlset>`;
  return respond(res,200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=0, s-maxage=60','X-Content-Type-Options':'nosniff'},xml);
}
