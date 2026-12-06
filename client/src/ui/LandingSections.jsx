import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Boxes,
  Check,
  ChevronDown,
  Code2,
  Download,
  Film,
  Gamepad2,
  Grid2x2,
  Layers3,
  MousePointer2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Workflow
} from 'lucide-react';
import { templates } from '../lib/catalog.js';
import { useReveal } from '../lib/motion.js';
import { LinkButton } from './Common.jsx';

function RevealItem({ as: Tag = 'article', index = 0, className = '', style, children, ...props }) {
  const reveal = useReveal({ staggerMs: index * 70 });
  return (
    <Tag
      ref={reveal.ref}
      className={className ? `${className} ${reveal.className}` : reveal.className}
      style={reveal.style ? { ...style, ...reveal.style } : style}
      {...props}
    >
      {children}
    </Tag>
  );
}

const SHOWCASE_AREAS = [
  {
    id: 'hierarchy',
    label: 'Scene hierarchy',
    summary: 'Inspect every sprite, collider, trigger, and HUD node organized in one searchable scene tree.',
    coords: 'Wayfarer · Player · Dynamic'
  },
  {
    id: 'viewport',
    label: 'Live viewport',
    summary: 'Snap sprites to grid, resize bounds visually, paint tile layers, and pan across large worlds at 60fps.',
    coords: '1280 × 720 · Snap 16px'
  },
  {
    id: 'inspector',
    label: 'Property inspector',
    summary: 'Tune velocity, gravity, sprites, prefabs, audio loops, and custom scene variables without writing boilerplate.',
    coords: 'X: 112 · Y: 479 · Gravity: 1050'
  },
  {
    id: 'events',
    label: 'Visual events',
    summary: 'Author conditions and actions directly in the bottom dock alongside console telemetry, tilemaps, and scripts.',
    coords: 'When Player overlaps Coin → +1 Score'
  }
];

export function EditorShowcaseSection({ activeTemplate }) {
  const [focusArea, setFocusArea] = useState('events');
  const activeArea = SHOWCASE_AREAS.find(a => a.id === focusArea) || SHOWCASE_AREAS[3];

  return (
    <section className="gf-section gf-showcase-section" aria-labelledby="editor-showcase-heading">
      <div className="section-bar center-bar">
        <div className="section-kicker"><span />Studio architecture</div>
        <h2 id="editor-showcase-heading">Built around <span>visual events</span> and live scenes.</h2>
        <p>Every panel talks to the same project model — inspect objects, paint terrain, wire visual logic, and press Play.</p>
      </div>

      <div className="ed-callout-tabs" role="tablist" aria-label="Editor workspace callouts">
        {SHOWCASE_AREAS.map(area => (
          <button
            key={area.id}
            type="button"
            role="tab"
            aria-selected={focusArea === area.id}
            onClick={() => setFocusArea(area.id)}
            className={focusArea === area.id ? 'is-active' : ''}
          >
            {area.label}
          </button>
        ))}
      </div>

      <div className="ed-preview-frame" data-focus={focusArea}>
        <div className="ed-preview-top">
          <div className="window-dots" aria-hidden="true"><i /><i /><i /></div>
          <span>GameForge Studio — {activeTemplate?.title || 'Mosslight Hollow'}</span>
          <span className="ed-preview-badge">{activeArea.coords}</span>
        </div>

        <div className="ed-preview-grid">
          <aside className={'ed-pane ed-pane-tree' + (focusArea === 'hierarchy' ? ' is-focused' : '')} onClick={() => setFocusArea('hierarchy')}>
            <div className="ed-pane-title"><Layers3 size={14} /> Hierarchy</div>
            <ul>
              <li className="is-selected">Wayfarer <em>Player</em></li>
              <li>Sun coin 1 <em>Coin</em></li>
              <li>Bramble slime <em>Enemy</em></li>
              <li>Forest floor <em>Tilemap</em></li>
              <li>Score display <em>HUD</em></li>
            </ul>
          </aside>

          <div className={'ed-pane ed-pane-canvas' + (focusArea === 'viewport' ? ' is-focused' : '')} onClick={() => setFocusArea('viewport')}>
            <picture>
              <source srcSet={activeTemplate?.webp || '/art/cover-platformer.webp'} type="image/webp" />
              <img src={activeTemplate?.image || '/art/cover-platformer.png'} alt="GameForge editor scene canvas showing sprites and bounds" width={960} height={600} loading="lazy" decoding="async" />
            </picture>
            <div className="ed-selection-box">
              <span>Wayfarer (112, 479)</span>
            </div>
          </div>

          <aside className={'ed-pane ed-pane-insp' + (focusArea === 'inspector' ? ' is-focused' : '')} onClick={() => setFocusArea('inspector')}>
            <div className="ed-pane-title"><SlidersHorizontal size={14} /> Inspector</div>
            <div className="ed-insp-row"><span>Position</span><b>112, 479</b></div>
            <div className="ed-insp-row"><span>Body</span><b>Dynamic</b></div>
            <div className="ed-insp-row"><span>Gravity</span><b>1050 px/s²</b></div>
            <div className="ed-insp-row"><span>Tag</span><b>player</b></div>
          </aside>

          <div className={'ed-pane ed-pane-dock' + (focusArea === 'events' ? ' is-focused' : '')} onClick={() => setFocusArea('events')}>
            <div className="ed-pane-title"><Workflow size={14} /> Events · Assets · Tiles · Animation · Scripts · Console</div>
            <div className="ed-dock-rule">
              <span><strong>WHEN</strong> Player overlaps Coin</span>
              <span><strong>DO</strong> Add +1 to Score · Play chime · Destroy Coin</span>
            </div>
          </div>
        </div>

        <div className="ed-preview-caption">
          <p><strong>{activeArea.label}:</strong> {activeArea.summary}</p>
          <LinkButton to={'/editor/demo/' + (activeTemplate?.key || 'platformer')} tone="secondary">
            Open live editor <ArrowUpRight size={15} />
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

export function EventsDeepDiveSection({ reducedMotion }) {
  const [playChime, setPlayChime] = useState(true);
  const [score, setScore] = useState(0);
  const [cycle, setCycle] = useState(0);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const heroImg = new Image();
    heroImg.src = '/art/hero.png';
    const heroSheet = new Image();
    heroSheet.src = '/art/hero-sheet.png';
    const coinImg = new Image();
    coinImg.src = '/art/coin.png';

    let rafId = 0;
    let inView = true;
    let lastTs = 0;
    let simTime = 0;
    let coinTaken = false;
    let sparks = [];

    const drawStatic = t => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#191529');
      grad.addColorStop(1, '#261e38');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Ground
      ctx.fillStyle = '#24352d';
      ctx.fillRect(0, h - 48, w, 48);
      ctx.fillStyle = '#4f9c78';
      ctx.fillRect(0, h - 48, w, 5);

      // Score readout
      ctx.fillStyle = '#f5f3f9';
      ctx.font = '600 14px ui-monospace, monospace';
      ctx.fillText(`SCORE  ${coinTaken ? 1 : 0}`, 16, 28);

      const playerX = 48 + (t % 3.2) * 105;
      const jump = t > 1.3 && t < 2.1 ? Math.sin(((t - 1.3) / 0.8) * Math.PI) * 56 : 0;
      const playerY = h - 48 - 44 - jump;

      if (!coinTaken) {
        const bob = Math.sin(t * 4) * 4;
        if (coinImg.complete) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(coinImg, 250, h - 110 + bob, 26, 30);
        } else {
          ctx.fillStyle = '#ffd66b';
          ctx.beginPath();
          ctx.arc(263, h - 95 + bob, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion && heroSheet.complete && heroSheet.naturalWidth >= 64) {
        const frames = [2, 0, 3, 0];
        const frame = frames[Math.floor(t * 10) % frames.length];
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(heroSheet, frame * 16, 0, 16, 22, playerX, playerY, 34, 44);
      } else if (heroImg.complete) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(heroImg, playerX, playerY, 34, 44);
      } else {
        ctx.fillStyle = '#b493ff';
        ctx.fillRect(playerX, playerY, 34, 44);
      }

      for (const s of sparks) {
        ctx.fillStyle = `rgba(255, 224, 120, ${s.life})`;
        ctx.fillRect(s.x, s.y, 4, 4);
      }
      if (coinTaken && playChime) {
        ctx.fillStyle = '#d7c3ff';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText('♪ Chime +1', 238, h - 122);
      }
    };

    if (reducedMotion) {
      coinTaken = true;
      setScore(1);
      drawStatic(2.2);
      const onLoad = () => drawStatic(2.2);
      heroImg.addEventListener('load', onLoad);
      heroSheet.addEventListener('load', onLoad);
      coinImg.addEventListener('load', onLoad);
      return () => {
        heroImg.removeEventListener('load', onLoad);
        heroSheet.removeEventListener('load', onLoad);
        coinImg.removeEventListener('load', onLoad);
      };
    }

    const step = ts => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (inView && !document.hidden) {
        simTime += dt;
        const playerX = 48 + simTime * 105;
        if (!coinTaken && playerX >= 232) {
          coinTaken = true;
          setScore(s => s + 1);
          sparks = Array.from({ length: 10 }, (_, idx) => ({
            x: 263,
            y: canvas.height - 95,
            vx: Math.cos((idx / 10) * Math.PI * 2) * 80,
            vy: Math.sin((idx / 10) * Math.PI * 2) * 80 - 30,
            life: 1
          }));
        }
        sparks = sparks
          .map(s => ({ ...s, x: s.x + s.vx * dt, y: s.y + s.vy * dt, life: s.life - dt * 1.4 }))
          .filter(s => s.life > 0);
        if (simTime > 3.2) {
          simTime = 0;
          coinTaken = false;
        }
        drawStatic(simTime);
      }
      rafId = window.requestAnimationFrame(step);
    };

    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(entries => {
          inView = !!entries[0]?.isIntersecting;
        }, { threshold: 0.1 })
      : null;

    if (wrapRef.current && observer) observer.observe(wrapRef.current);
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [reducedMotion, playChime, cycle]);

  return (
    <section ref={wrapRef} className="gf-section gf-events-section" aria-labelledby="events-dive-heading">
      <div className="events-dive-grid">
        <div className="events-dive-copy">
          <div className="section-kicker"><span />No-code visual logic</div>
          <h2 id="events-dive-heading">Readable event rules that run at 60fps.</h2>
          <p>Trigger game rules from key presses, overlaps, timers, and variable checks. Combine visual events with optional JavaScript workers whenever you want custom systems.</p>

          <div className="event-graph" aria-label="Visual event rule example">
            <div className="event-node event-trigger">
              <span>WHEN</span>
              <strong>Player overlaps Coin</strong>
            </div>
            <div className="event-connector" aria-hidden="true" />
            <div className="event-actions-list">
              <div className="event-node event-action">
                <span>ACTION 1</span>
                <strong>Add +1 to Score</strong>
              </div>
              <div className="event-node event-action">
                <span>ACTION 2</span>
                <strong>Destroy Coin</strong>
              </div>
              <button
                type="button"
                className={'event-node event-action event-toggle' + (playChime ? ' is-on' : '')}
                aria-pressed={playChime}
                onClick={() => setPlayChime(v => !v)}
              >
                <span>ACTION 3 (Click to toggle)</span>
                <strong>{playChime ? 'Play pickup sound · On' : 'Play pickup sound · Muted'}</strong>
              </button>
            </div>
          </div>
        </div>

        <div className="events-dive-stage">
          <div className="events-stage-head">
            <span><Workflow size={14} /> Live rule output</span>
            <span>Collected: <b>{score}</b></span>
            <button type="button" className="gf-icon" aria-label="Replay visual event simulation" onClick={() => { setScore(0); setCycle(c => c + 1); }}>
              <RotateCcw size={15} />
            </button>
          </div>
          <canvas ref={canvasRef} width={440} height={250} aria-label="Visual event coin collection preview" />
        </div>
      </div>
    </section>
  );
}

export function FeaturesBentoSection() {
  return (
    <section className="gf-section gf-bento-section" id="features" aria-labelledby="features-heading">
      <div className="section-bar">
        <div>
          <div className="section-kicker"><span />Everything in one tool</div>
          <h2 id="features-heading">From level layout to final HTML5 export<span>.</span></h2>
          <p>Built cleanly around eight core workflows with zero external build tools required.</p>
        </div>
      </div>

      <div className="bento-grid">
        <RevealItem index={0} className="bento-card span-2">
          <div className="bento-visual bento-scene">
            <div className="bento-box">
              <span>Wayfarer</span>
              <i className="bento-handle nw" />
              <i className="bento-handle ne" />
              <i className="bento-handle sw" />
              <i className="bento-handle se" />
            </div>
            <div className="bento-coords">X 112 · Y 479 · Snap 16px</div>
          </div>
          <div className="bento-copy">
            <h3>Scene editor</h3>
            <p>Arrange sprites, HUD overlays, cameras, and layers with multi-select, align, snap grid, and undo/redo.</p>
          </div>
        </RevealItem>

        <RevealItem index={1} className="bento-card span-2">
          <div className="bento-visual bento-events">
            <span>WHEN Key Space</span>
            <em>AND Grounded</em>
            <strong>DO Jump 650 px/s</strong>
          </div>
          <div className="bento-copy">
            <h3>Visual events</h3>
            <p>Condition + action rules with NOT negation, scene variables, spawns, and audio cues.</p>
          </div>
        </RevealItem>

        <RevealItem index={2} className="bento-card">
          <div className="bento-visual bento-physics">
            <span className="phys-chip">Arcade</span>
            <span className="phys-chip">Matter.js</span>
            <span className="phys-dot" aria-hidden="true" />
          </div>
          <div className="bento-copy">
            <h3>Dual physics</h3>
            <p>Switch between snappy Arcade collisions or rigid-body Matter simulation per project.</p>
          </div>
        </RevealItem>

        <RevealItem index={3} className="bento-card">
          <div className="bento-visual bento-tiles" aria-hidden="true">
            {Array.from({ length: 12 }, (_, idx) => (
              <span key={idx} className={idx >= 8 ? 'is-solid' : idx % 5 === 0 ? 'is-accent' : ''} />
            ))}
          </div>
          <div className="bento-copy">
            <h3>Tilemaps</h3>
            <p>Paint multi-layer levels with solid collision flags, flood fill, and eraser tools.</p>
          </div>
        </RevealItem>

        <RevealItem index={4} className="bento-card">
          <div className="bento-visual bento-anim" aria-hidden="true">
            <span>Run · 12 fps</span>
            <div>
              <img src="/art/hero.png" alt="" width={28} height={36} loading="lazy" />
              <img src="/art/hero.png" alt="" width={28} height={36} loading="lazy" />
              <img src="/art/hero.png" alt="" width={28} height={36} loading="lazy" />
            </div>
          </div>
          <div className="bento-copy">
            <h3>Sprite animation</h3>
            <p>Build frame sequences or slice sprite sheets visually with live looping playback.</p>
          </div>
        </RevealItem>

        <RevealItem index={5} className="bento-card">
          <div className="bento-visual bento-code">
            <code>ctx.self.setVelocityX(315);</code>
            <small><Code2 size={13} /> Isolated Worker</small>
          </div>
          <div className="bento-copy">
            <h3>JavaScript scripts</h3>
            <p>Author custom logic in Monaco with real sandboxed Worker execution and console telemetry.</p>
          </div>
        </RevealItem>

        <RevealItem index={6} className="bento-card">
          <div className="bento-visual bento-export">
            <span><Download size={14} /> game-export.html</span>
            <small>Self-contained · Zero server needed</small>
          </div>
          <div className="bento-copy">
            <h3>HTML5 export</h3>
            <p>Package scenes, sprites, audio, and runtime into one standalone HTML5 file ready to share.</p>
          </div>
        </RevealItem>

        <RevealItem index={7} className="bento-card">
          <div className="bento-visual bento-templates">
            {templates.map(t => (
              <picture key={t.key}>
                {t.webp && <source srcSet={t.webp} type="image/webp" />}
                <img src={t.image} alt="" width={72} height={45} loading="lazy" decoding="async" />
              </picture>
            ))}
          </div>
          <div className="bento-copy">
            <h3>Editable templates</h3>
            <p>Platformer, space shooter, desert runner, and top-down starters ready to customize.</p>
          </div>
        </RevealItem>
      </div>
    </section>
  );
}

const STEPS = [
  {
    number: '01',
    icon: Layers3,
    title: 'Shape a scene',
    copy: 'Arrange sprites, prefabs, terrain tiles, and HUD overlays on a responsive pixel-crisp canvas.',
    demo: 'scene'
  },
  {
    number: '02',
    icon: Workflow,
    title: 'Give it rules',
    copy: 'Wire keyboard input, overlaps, timers, variables, and worker scripts into playable mechanics.',
    demo: 'events'
  },
  {
    number: '03',
    icon: Gamepad2,
    title: 'Play it anywhere',
    copy: 'Run instant in-editor playtests with live inspection, then export a standalone HTML5 file.',
    demo: 'export'
  }
];

export function HowItWorksSection() {
  return (
    <section className="how-section" aria-labelledby="how-heading">
      <div className="how-heading">
        <div className="section-kicker"><span />Three-step workflow</div>
        <h2 id="how-heading">Make a little. <em>Play a lot.</em></h2>
        <p>Keep building and playtesting in one loop — every template, event rule, and asset updates immediately.</p>
      </div>
      <div className="how-steps">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <RevealItem key={step.number} index={index}>
              <div className="step-head">
                <span className="step-number">{step.number}</span>
                <i><Icon size={18} /></i>
              </div>
              <div className={'step-loop step-loop-' + step.demo} aria-hidden="true">
                {step.demo === 'scene' && <span className="loop-box" />}
                {step.demo === 'events' && <><span className="loop-pill">IF</span><span className="loop-arrow">→</span><span className="loop-pill accent">DO</span></>}
                {step.demo === 'export' && <><span className="loop-file">.html</span><span className="loop-check"><Check size={13} /></span></>}
              </div>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
              <div className="step-track"><span style={{ '--step-progress': `${(index + 1) * 33.34}%` }} /></div>
            </RevealItem>
          );
        })}
      </div>
    </section>
  );
}

export function MadeWithGallerySection({ onPlay }) {
  return (
    <section className="gf-section gf-gallery-section" aria-labelledby="gallery-heading">
      <div className="section-bar">
        <div>
          <div className="section-kicker"><span />Starter showcase</div>
          <h2 id="gallery-heading">Made with GameForge<span>.</span></h2>
          <p>Four complete starter worlds built strictly with GameForge scenes, events, and assets — click any card to play.</p>
        </div>
        <Link className="text-action" to="/templates">Open templates <ArrowUpRight size={15} /></Link>
      </div>
      <div className="gallery-grid">
        {templates.map((item, index) => (
          <RevealItem key={item.key} index={index} className="gallery-card" style={{ '--card-accent': item.color }}>
            <button type="button" className="gallery-play-trigger" onClick={() => onPlay(item)}>
              <div className="gallery-art">
                <picture>
                  {item.webp && <source srcSet={item.webp} type="image/webp" />}
                  <img src={item.image} alt={`${item.title} playable world`} width={960} height={600} loading="lazy" decoding="async" />
                </picture>
                <span className="gallery-play-badge"><Play size={14} fill="currentColor" /> Play</span>
              </div>
              <div className="gallery-meta">
                <span className="genre-tag inline-tag"><span />{item.genre}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </button>
            <div className="gallery-card-foot">
              <Link to={'/editor/demo/' + item.key}>Edit scene <ArrowUpRight size={14} /></Link>
            </div>
          </RevealItem>
        ))}
      </div>
    </section>
  );
}

const FAQS = [
  {
    q: 'Do I need to install anything to build games?',
    a: 'No. The scene editor, pixel art studio, tilemap painter, visual events, Monaco script editor, and Phaser runtime all run directly in a modern desktop or mobile browser.'
  },
  {
    q: 'Can I build without creating an account first?',
    a: 'Yes. Every starter template opens immediately in guest editor mode so you can inspect events, move objects, paint pixels, and playtest before signing up to save to your cloud library.'
  },
  {
    q: 'How do Visual Events and JavaScript Scripts work together?',
    a: 'Visual events handle triggers like key presses, collisions, timers, and variables cleanly without syntax errors. When you need custom logic, attach JavaScript modules running inside a Web Worker.'
  },
  {
    q: 'Which physics engines are included?',
    a: 'Projects support Arcade Physics for crisp platformers, runners, and shooters, or Matter.js when you need rigid-body rotations and realistic collisions.'
  },
  {
    q: 'What does HTML5 export output?',
    a: 'GameForge bundles your scenes, sprites, audio, animations, visual events, and runtime into a single self-contained HTML5 file that runs locally or on any static host.'
  },
  {
    q: 'Where are cloud projects and pixel art stored?',
    a: 'Signed-in projects, uploaded sprites/audio, preferences, and named version snapshots save cleanly to PostgreSQL so you can restore or continue from any device.'
  }
];

function Disclosure({ id, question, answer, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  return (
    <div className={'faq-item' + (open ? ' is-open' : '')}>
      <button
        type="button"
        id={id}
        className="faq-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
      >
        <span>{question}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={panelId} role="region" aria-labelledby={id} hidden={!open} className="faq-panel">
        <p>{answer}</p>
      </div>
    </div>
  );
}

export function FaqSection() {
  return (
    <section className="gf-section gf-faq-section" id="faq" aria-labelledby="faq-heading">
      <div className="section-bar center-bar">
        <div className="section-kicker"><span />Questions</div>
        <h2 id="faq-heading">Frequently asked questions<span>.</span></h2>
        <p>Clear answers on workflow, exports, and how GameForge runs in the browser.</p>
      </div>
      <div className="faq-list">
        {FAQS.map((item, idx) => (
          <RevealItem as="div" key={item.q} index={idx}>
            <Disclosure id={`faq-q-${idx}`} question={item.q} answer={item.a} defaultOpen={idx === 0} />
          </RevealItem>
        ))}
      </div>
    </section>
  );
}
