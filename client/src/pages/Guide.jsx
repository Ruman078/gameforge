import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  Gamepad2,
  Github,
  Play,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import Header from '../ui/Header.jsx';
import Footer from '../ui/Footer.jsx';
import { LinkButton } from '../ui/Common.jsx';
import { templates } from '../lib/catalog.js';

const CHAPTERS = [
  {
    id: 'scenes',
    num: '01',
    title: 'Build a scene',
    summary:
      'Open a starter world or create a blank project, place sprites and geometry, and adjust transform values in the inspector.',
    body: 'Start from an existing world or a blank 1280 × 720 canvas. Add a sprite, rectangle, or text object from the top toolbar, then select it directly on the canvas or in the Hierarchy panel. Use the right-hand inspector to fine-tune X/Y coordinates, dimensions, rotation, scale, and visual tint. Import custom PNG artwork in the Assets tray and drag thumbnails straight onto the stage.',
    visual: {
      kind: 'image',
      src: '/art/cover-platformer.webp',
      fallback: '/art/cover-platformer.png',
      alt: 'Mosslight Hollow platformer scene with Wayfarer sprite, platforms, coins, and portal',
      caption: 'Scene objects, platforms, collectibles, and portals laid out on the 1280 × 720 stage.'
    },
    snippetLabel: 'Object transform JSON',
    snippet: `{
  "name": "Wayfarer",
  "type": "sprite",
  "x": 112,
  "y": 479,
  "w": 48,
  "h": 64,
  "rotation": 0
}`
  },
  {
    id: 'physics',
    num: '02',
    title: 'Configure physics',
    summary:
      'Assign dynamic bodies to actors, static bodies to terrain, and sensor colliders to coins and portals.',
    body: 'Choose Arcade or Matter physics per project in New Project or Project Settings. Give playable characters a dynamic body so gravity and velocity affect them, set platforms and walls to static so they stay anchored, and mark pickups or goal zones as sensors so objects overlap without bouncing apart.',
    visual: {
      kind: 'physics',
      caption: 'Dynamic actor velocity responds to scene gravity while static ledges support grounded jumps.'
    },
    snippetLabel: 'Body configuration',
    snippet: `{
  "physics": {
    "mode": "arcade",
    "gravityY": 980
  },
  "playerBody": { "type": "dynamic", "bounce": 0.08, "friction": 0.2 },
  "coinBody": { "type": "static", "isSensor": true }
}`
  },
  {
    id: 'tiles',
    num: '03',
    title: 'Paint a tilemap',
    summary:
      'Paint multi-tile levels directly in the viewport with Pencil, Erase, Flood Fill, and Rectangle tools.',
    body: 'Open the Tiles dock tab and pick a tileset from your project assets or built-in textures. Paint terrain in the viewport using Pencil, Erase, Fill, or Rectangle drag tools. Toggle Solid on tiles that block movement and enable Collide on the tile layer. Every paint stroke is grouped into one undoable history step and saved inside your scene.',
    visual: {
      kind: 'tiles',
      caption: 'Solid terrain cells automatically generate physics collision around painted platforms.'
    },
    snippetLabel: 'Tilemap layer format',
    snippet: `{
  "layer": "Ground",
  "tileWidth": 32,
  "tileHeight": 32,
  "collide": true,
  "solidTiles": [1, 2, 3, 4]
}`
  },
  {
    id: 'events',
    num: '04',
    title: 'Create visual events',
    summary:
      'Wire game mechanics without writing boilerplate by combining Triggers, Conditions, and Actions.',
    body: 'Every interactive behavior in GameForge is a readable rule row: WHEN a trigger fires (keyboard press, frame step, or overlap), IF optional conditions match, THEN run one or more actions (set velocity, increment score, play audio, destroy an object, or change stage). Open Mosslight Hollow or Orbit Breaker to inspect complete rule sets.',
    visual: {
      kind: 'events',
      caption: 'Readable WHEN -> THEN rule rows connect object overlaps, score variables, and sound effects.'
    },
    snippetLabel: 'Event rule flow',
    snippet: `WHEN  Overlap(Wayfarer, Coin)
IF    Coin.active == true
THEN  AddVariable("score", 1)
      PlaySound("coin")
      Destroy(Other)`
  },
  {
    id: 'preview',
    num: '05',
    title: 'Playtest a world',
    summary:
      'Switch from editing to live playtest in one click, test controls and collisions, then return cleanly.',
    body: 'Press Play in the editor header (or Space / preview toggle) to launch your current scene in Phaser without leaving the workspace. Test Arrow keys or WASD movement, Space/W jumps, crouch controls, and hazard logic across your stages. Press Stop or Escape to restore every object to its exact pre-play state.',
    visual: {
      kind: 'image',
      src: '/art/cover-runner.webp',
      fallback: '/art/cover-runner.png',
      alt: 'Ember Run desert endless runner gameplay preview with ? blocks and obstacles',
      caption: 'Live Phaser preview executes your event sheet immediately and resets scene state on Stop.'
    },
    snippetLabel: 'Built-in playtest controls',
    snippet: `Move left / right : ArrowLeft / ArrowRight or A / D
Jump (hold higher): Space / ArrowUp / W
Crouch / slide    : ArrowDown / S
Pause or stop     : Escape`
  },
  {
    id: 'save',
    num: '06',
    title: 'Save your work',
    summary:
      'Work immediately as a guest in memory, or sign in to keep projects, artwork, audio, and snapshots on your account.',
    body: 'Guest edits remain live in browser memory during your session—remember to export before closing the tab if you have not signed in. When you sign in, changes sync automatically to your account library and show Saving…, Saved, or Retry status in the editor header and footer bar. Download a .gameforge archive anytime for an offline editable backup.',
    visual: {
      kind: 'image',
      src: '/art/cover-top-down.webp',
      fallback: '/art/cover-top-down.png',
      alt: 'Lantern Vale top-down adventure scene with lighted shrines and patrolling guards',
      caption: 'Signed-in projects save to your private account; guest edits stay in local memory until exported.'
    },
    snippetLabel: 'Save & backup shortcuts',
    snippet: `Save now          : Ctrl / Cmd + S
Duplicate project : Library card menu -> Duplicate
Offline backup    : Export -> Editable archive (.gameforge)`
  },
  {
    id: 'export',
    num: '07',
    title: 'Export a game',
    summary:
      'Package your game into a single self-contained HTML5 file or a portable ZIP bundle ready for static hosting.',
    body: 'Open Export in the editor toolbar and choose Standalone HTML5 (.html) to bundle the Phaser runtime, scene layout, visual event sheet, and encoded artwork into one double-clickable webpage. Choose Playable HTML5 (.zip) for static web hosts such as itch.io, Netlify, or GitHub Pages, or choose Editable archive (.gameforge) to share source files.',
    visual: {
      kind: 'export',
      caption: 'Standalone HTML5 builds run offline from file:// or on any static web server with zero dependencies.'
    },
    snippetLabel: 'Export output targets',
    snippet: `game-title.html        # Single self-contained HTML5 page
game-title-web.zip     # Static site folder (index.html + runtime)
game-title.gameforge   # Editable source archive for re-import`
  },
  {
    id: 'shortcuts',
    num: '08',
    title: 'Keyboard shortcuts',
    summary:
      'Navigate the canvas, undo strokes, duplicate objects, and launch playtest without lifting your hands.',
    body: 'These shortcuts work whenever focus is on the stage or dock controls. Standard text editing shortcuts continue to work normally inside inspector number inputs, script editors, and rule fields.',
    visual: {
      kind: 'image',
      src: '/art/cover-arcade.webp',
      fallback: '/art/cover-arcade.png',
      alt: 'Orbit Breaker arcade space shooter scene with starfighter, drones, and power-ups',
      caption: 'Fast keyboard controls keep layout, rule authoring, and playtesting moving cleanly.'
    },
    snippetLabel: 'Quick shortcut reference',
    snippet: `Undo              Ctrl / Cmd + Z
Redo              Ctrl / Cmd + Shift + Z
Save project      Ctrl / Cmd + S
Duplicate object  Ctrl / Cmd + D
Delete object     Delete / Backspace
Stop preview      Escape`
  }
];

const SHORTCUT_ROWS = [
  ['Undo', 'Ctrl / Cmd + Z'],
  ['Redo', 'Ctrl / Cmd + Shift + Z'],
  ['Save project', 'Ctrl / Cmd + S'],
  ['Duplicate selection', 'Ctrl / Cmd + D'],
  ['Delete selection', 'Delete'],
  ['Exit preview / modal', 'Escape']
];

function CopySnippetButton({ text, label }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={`docs-copy-btn${copied ? ' is-copied' : ''}`}
      onClick={handleCopy}
      aria-label={copied ? `Copied ${label}` : `Copy ${label}`}
      title={copied ? 'Copied to clipboard' : `Copy ${label}`}
    >
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function ChapterVisual({ visual }) {
  if (!visual) return null;

  if (visual.kind === 'image') {
    return (
      <figure className="docs-figure">
        <div className="docs-figure-media">
          <picture>
            <source srcSet={visual.src} type="image/webp" />
            <img src={visual.fallback} alt={visual.alt} width={960} height={540} loading="lazy" decoding="async" />
          </picture>
        </div>
        <figcaption>{visual.caption}</figcaption>
      </figure>
    );
  }

  if (visual.kind === 'physics') {
    return (
      <figure className="docs-figure">
        <div className="docs-stage docs-stage-physics" aria-hidden="true">
          <span className="docs-stage-badge">gravityY: 980 · dynamic / static</span>
          <div className="docs-physics-actor">
            <img src="/art/hero.png" alt="" width={30} height={42} />
            <span className="docs-collider-box" />
          </div>
          <div className="docs-physics-coin">
            <img src="/art/coin.png" alt="" width={24} height={24} />
            <small>sensor</small>
          </div>
          <div className="docs-physics-ground">
            <span>Static platform collider</span>
          </div>
        </div>
        <figcaption>{visual.caption}</figcaption>
      </figure>
    );
  }

  if (visual.kind === 'tiles') {
    return (
      <figure className="docs-figure">
        <div className="docs-stage docs-stage-tiles" aria-hidden="true">
          <span className="docs-stage-badge">32×32 px · Collide: ON</span>
          <div className="docs-tile-grid">
            {Array.from({ length: 24 }, (_, idx) => {
              const solid = idx >= 12 || idx === 9 || idx === 10;
              return (
                <span key={idx} className={`docs-tile-cell${solid ? ' is-solid' : ''}`}>
                  {solid ? '■' : ''}
                </span>
              );
            })}
          </div>
        </div>
        <figcaption>{visual.caption}</figcaption>
      </figure>
    );
  }

  if (visual.kind === 'events') {
    return (
      <figure className="docs-figure">
        <div className="docs-stage docs-stage-events" aria-hidden="true">
          <div className="docs-rule-pill is-when">
            <b>WHEN</b>
            <span>Overlap(Wayfarer, Coin)</span>
          </div>
          <span className="docs-rule-arrow" />
          <div className="docs-rule-pill is-then">
            <b>THEN</b>
            <span>Score +1 · Destroy(Other)</span>
          </div>
        </div>
        <figcaption>{visual.caption}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="docs-figure">
      <div className="docs-stage docs-stage-export" aria-hidden="true">
        <div className="docs-export-node">
          <FileCode2 size={18} />
          <span>Scene + Events</span>
        </div>
        <span className="docs-rule-arrow" />
        <div className="docs-export-node is-accent">
          <Sparkles size={18} />
          <span>game-build.html</span>
        </div>
        <span className="docs-rule-arrow" />
        <div className="docs-export-node">
          <Gamepad2 size={18} />
          <span>Play Offline</span>
        </div>
      </div>
      <figcaption>{visual.caption}</figcaption>
    </figure>
  );
}

function AboutPage({ user }) {
  return (
    <div className="gf-site">
      <Header user={user} />
      <main className="site-main interior about-page">
        <section className="about-hero" aria-labelledby="about-heading">
          <div className="about-hero-copy">
            <div className="section-kicker">
              <span />
              About GameForge
            </div>
            <h1 id="about-heading">
              Imagine. Build. Play<span>.</span>
            </h1>
            <p className="about-lead">
              GameForge is a browser-based 2D game development studio built to take ideas from a blank
              canvas to a standalone playable HTML5 game—with visual event rules, physics, tilemaps,
              and live playtesting in one workspace.
            </p>
            <div className="about-hero-actions">
              <LinkButton to="/editor/demo/platformer">
                <Gamepad2 size={16} />
                Open the editor
              </LinkButton>
              <a
                className="gf-button secondary"
                href="https://github.com/Ruman078/gameforge"
                target="_blank"
                rel="noreferrer"
              >
                <Github size={16} />
                GitHub repository
              </a>
              <Link className="gf-button secondary" to="/guide">
                <BookOpen size={16} />
                Documentation
              </Link>
            </div>
          </div>
          <div className="about-hero-media">
            <div className="about-hero-frame">
              <picture>
                <source srcSet="/art/cover-platformer.webp" type="image/webp" />
                <img
                  src="/art/cover-platformer.png"
                  alt="Mosslight Hollow playable world built in GameForge"
                  width={960}
                  height={540}
                />
              </picture>
            </div>
            <p className="about-hero-caption">
              Mosslight Hollow — starter platformer editable right inside your browser.
            </p>
          </div>
        </section>

        <div className="reading about-reading">
          <article id="studio">
            <h2>One workspace, start to finish</h2>
            <p>
              Use the scene canvas, component inspector, tilemap brush, asset tray, and visual event
              sheet together without installing SDKs or build pipelines. Every starter game can be
              opened, remixed, playtested immediately, and exported as an independent HTML5 build.
            </p>
          </article>

          <article id="privacy">
            <h2>Project privacy</h2>
            <p>
              Guest projects live in your browser memory while you work until you save to an account or
              export a copy. Signed-in projects, uploaded artwork, audio clips, and snapshots are saved
              privately to your account so only you can access or manage them. You remain in control of
              your games and can export portable archives or delete your account anytime.
            </p>
          </article>

          <article id="credits" className="credits-article">
            <h2>Credits</h2>
            <div className="credits-card">
              <div className="credits-brand">
                <h3>GAMEFORGE</h3>
                <p className="credits-tagline">CREATE. BUILD. PLAY.</p>
              </div>
              <hr className="credits-rule" />
              <div className="credits-team">
                <span className="credits-label">Developed by</span>
                <ul>
                  <li>Ruman Soofi</li>
                  <li>Syed Naqi Abbas</li>
                  <li>M. Husnain Ali</li>
                </ul>
              </div>
              <hr className="credits-rule" />
              <div className="credits-meta">
                <p>A Web Engineering Project</p>
                <p>BS Computer Science - 2026</p>
                <p className="credits-copy">© 2026 GameForge</p>
              </div>
            </div>
            <p className="about-source-note">
              Built with React, Zustand, Lucide, Monaco, Phaser, and JSZip. View source code and
              issues on{' '}
              <a href="https://github.com/Ruman078/gameforge" target="_blank" rel="noreferrer">
                GitHub (Ruman078/gameforge)
              </a>
              .
            </p>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function Guide({ user, about = false }) {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(CHAPTERS[0].id);

  const visibleChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CHAPTERS;
    return CHAPTERS.filter(
      ch =>
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.body.toLowerCase().includes(q) ||
        ch.snippet.toLowerCase().includes(q) ||
        ch.snippetLabel.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (about || visibleChapters.length === 0) return undefined;
    if (!visibleChapters.some(c => c.id === activeId)) {
      setActiveId(visibleChapters[0].id);
    }
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const elements = visibleChapters
      .map(c => document.getElementById(c.id))
      .filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      entries => {
        const topVisible = entries
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (topVisible?.target?.id) {
          setActiveId(topVisible.target.id);
        }
      },
      { rootMargin: '-18% 0px -62% 0px', threshold: 0.01 }
    );

    elements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [about, visibleChapters, activeId]);

  if (about) {
    return <AboutPage user={user} />;
  }

  const activeIndex = Math.max(
    0,
    visibleChapters.findIndex(c => c.id === activeId)
  );
  const prevChapter = activeIndex > 0 ? visibleChapters[activeIndex - 1] : null;
  const nextChapter =
    activeIndex >= 0 && activeIndex < visibleChapters.length - 1
      ? visibleChapters[activeIndex + 1]
      : null;

  const jumpTo = (id, event) => {
    if (event) event.preventDefault();
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  return (
    <div className="gf-site">
      <Header user={user} />
      <main className="site-main interior docs-page">
        <div className="docs-header">
          <div>
            <div className="section-kicker">
              <span />
              Engine manual
            </div>
            <h1>
              Documentation<span>.</span>
            </h1>
            <p className="docs-lead">
              From your first scene to an independently playable HTML5 build.
            </p>
          </div>
          <div className="docs-search-wrap">
            <label className="docs-search-field">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search documentation</span>
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search docs (events, physics, tiles, export…)"
                aria-label="Search documentation"
              />
              {query && (
                <button
                  type="button"
                  className="docs-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear documentation search"
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            <span className="docs-search-count" aria-live="polite">
              Showing {visibleChapters.length} of {CHAPTERS.length} sections
            </span>
          </div>
        </div>

        <div className="docs-layout">
          <div className="reading docs-reading">
            {visibleChapters.length === 0 ? (
              <div className="docs-empty">
                <h2>No matching documentation sections</h2>
                <p>No sections matched &ldquo;{query}&rdquo;. Try &ldquo;events&rdquo;, &ldquo;tiles&rdquo;, or &ldquo;export&rdquo;.</p>
                <button
                  type="button"
                  className="gf-button secondary"
                  onClick={() => setQuery('')}
                >
                  Reset search
                </button>
              </div>
            ) : (
              visibleChapters.map((ch, idx) => {
                const prev = idx > 0 ? visibleChapters[idx - 1] : null;
                const next = idx < visibleChapters.length - 1 ? visibleChapters[idx + 1] : null;
                return (
                  <article
                    id={ch.id}
                    key={ch.id}
                    className={`docs-chapter${activeId === ch.id ? ' is-current' : ''}`}
                  >
                    <span className="docs-chapter-num">
                      {ch.num} · {ch.title}
                    </span>
                    <h2>{ch.title}</h2>
                    <p className="docs-chapter-summary">{ch.summary}</p>
                    <p>{ch.body}</p>

                    <ChapterVisual visual={ch.visual} />

                    {ch.id === 'shortcuts' && (
                      <div className="key-list" aria-label="Editor keyboard shortcuts">
                        {SHORTCUT_ROWS.map(([action, keys]) => (
                          <div key={action}>
                            <span>{action}</span>
                            <kbd>{keys}</kbd>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="docs-snippet">
                      <div className="docs-snippet-head">
                        <span>{ch.snippetLabel}</span>
                        <CopySnippetButton text={ch.snippet} label={ch.snippetLabel} />
                      </div>
                      <pre>
                        <code>{ch.snippet}</code>
                      </pre>
                    </div>

                    <nav className="docs-chapter-pager" aria-label={`${ch.title} navigation`}>
                      {prev ? (
                        <a
                          href={`#${prev.id}`}
                          className="docs-pager-link"
                          onClick={e => jumpTo(prev.id, e)}
                        >
                          <ArrowLeft size={14} aria-hidden="true" />
                          <span>
                            <small>Previous</small>
                            <strong>{prev.title}</strong>
                          </span>
                        </a>
                      ) : (
                        <span />
                      )}
                      {next ? (
                        <a
                          href={`#${next.id}`}
                          className="docs-pager-link is-next"
                          onClick={e => jumpTo(next.id, e)}
                        >
                          <span>
                            <small>Next</small>
                            <strong>{next.title}</strong>
                          </span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </a>
                      ) : null}
                    </nav>
                  </article>
                );
              })
            )}

            {visibleChapters.length > 0 && (
              <nav className="docs-bottom-nav" aria-label="Documentation section navigation">
                {prevChapter ? (
                  <a
                    href={`#${prevChapter.id}`}
                    className="gf-button secondary"
                    onClick={e => jumpTo(prevChapter.id, e)}
                  >
                    <ArrowLeft size={15} />
                    Previous: {prevChapter.title}
                  </a>
                ) : (
                  <span className="docs-bottom-spacer" />
                )}
                {nextChapter ? (
                  <a
                    href={`#${nextChapter.id}`}
                    className="gf-button primary"
                    onClick={e => jumpTo(nextChapter.id, e)}
                  >
                    Next: {nextChapter.title}
                    <ArrowRight size={15} />
                  </a>
                ) : (
                  <LinkButton to="/editor/demo/platformer">
                    <Play size={15} />
                    Try Mosslight Hollow
                  </LinkButton>
                )}
              </nav>
            )}
          </div>

          <aside className="docs-sidebar" aria-label="Documentation navigation and live demos">
            <nav className="docs-toc-card" aria-label="On this page">
              <div className="docs-sidebar-head">
                <BookOpen size={16} aria-hidden="true" />
                <h2>On this page</h2>
              </div>
              <ul className="docs-toc-list">
                {CHAPTERS.map(ch => {
                  const isHiddenBySearch = !visibleChapters.some(v => v.id === ch.id);
                  const isCurrent = activeId === ch.id && !isHiddenBySearch;
                  return (
                    <li key={ch.id}>
                      <a
                        href={`#${ch.id}`}
                        className={`${isCurrent ? 'is-active' : ''}${isHiddenBySearch ? ' is-dimmed' : ''}`}
                        aria-current={isCurrent ? 'location' : undefined}
                        onClick={e => {
                          if (isHiddenBySearch) {
                            setQuery('');
                            window.setTimeout(() => jumpTo(ch.id), 0);
                            e.preventDefault();
                          } else {
                            jumpTo(ch.id, e);
                          }
                        }}
                      >
                        <span className="docs-toc-num">{ch.num}</span>
                        <span>{ch.title}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <section className="docs-try-card" aria-labelledby="docs-try-heading">
              <div className="docs-sidebar-head">
                <Gamepad2 size={16} aria-hidden="true" />
                <h2 id="docs-try-heading">Try it in the editor</h2>
              </div>
              <p>
                Open any starter world straight in the editor—no account needed. Inspect live objects,
                tile layers, and event rules.
              </p>
              <div className="docs-try-links">
                {templates.map(tpl => (
                  <Link
                    key={tpl.key}
                    to={`/editor/demo/${tpl.key}`}
                    className="docs-try-item"
                  >
                    <span
                      className="docs-try-dot"
                      style={{ background: tpl.color }}
                      aria-hidden="true"
                    />
                    <span className="docs-try-meta">
                      <strong>{tpl.title}</strong>
                      <small>{tpl.genre}</small>
                    </span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ))}
              </div>
              <LinkButton to="/editor/demo/empty" tone="secondary" className="docs-try-blank">
                Start blank canvas
              </LinkButton>
            </section>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
