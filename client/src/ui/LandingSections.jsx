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
    summary: 'Snap sprites to grid, resize bounds visually, paint tile layers, and pan cleanly across large worlds.',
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

const MOCK_SCENES = {
  platformer: {
    backdrop: '/art/hollow.webp',
    fallback: '/art/hollow.png',
    ruleWhen: 'Player overlaps Coin',
    ruleDo: 'Add +1 to Score · Play chime · Destroy Coin',
    objects: [
      { id: 'floor', name: 'Forest floor', role: 'Tilemap', art: '/art/ground.png', x: 640, y: 632, w: 1280, h: 176, body: 'Static', tag: 'ground' },
      { id: 'shelf', name: 'Moss shelf', role: 'Platform', art: '/art/platform.png', x: 420, y: 455, w: 195, h: 42, body: 'Static', tag: 'platform' },
      { id: 'tree', name: 'Trail pine', role: 'Scenery', art: '/art/tree.png', x: 256, y: 472, w: 68, h: 112, body: 'None', tag: 'scenery' },
      { id: 'player', name: 'Wayfarer', role: 'Player', art: '/art/hero.png', x: 112, y: 479, w: 46, h: 64, body: 'Dynamic', tag: 'player' },
      { id: 'coin', name: 'Sun coin 1', role: 'Coin', art: '/art/coin.png', x: 420, y: 398, w: 30, h: 36, body: 'Sensor', tag: 'coin' },
      { id: 'slime', name: 'Bramble slime', role: 'Enemy', art: '/art/slime.png', x: 740, y: 520, w: 54, h: 38, body: 'Sensor', tag: 'enemy' },
      { id: 'portal', name: 'Summit flag', role: 'Exit', art: '/art/portal.png', x: 1140, y: 466, w: 56, h: 102, body: 'Sensor', tag: 'exit' }
    ]
  },
  arcade: {
    backdrop: '/art/orbit-sky.webp',
    fallback: '/art/orbit-sky.png',
    ruleWhen: 'Pulse hits Drone',
    ruleDo: 'Add +10 to Score · Destroy Drone · Spawn Burst',
    objects: [
      { id: 'player', name: 'Starfighter', role: 'Player', art: '/art/ship.png', x: 640, y: 585, w: 68, h: 76, body: 'Dynamic', tag: 'player' },
      { id: 'drone1', name: 'Drone alpha', role: 'Enemy', art: '/art/drone.png', x: 420, y: 205, w: 62, h: 50, body: 'Dynamic', tag: 'drone' },
      { id: 'drone2', name: 'Drone beta', role: 'Enemy', art: '/art/drone.png', x: 640, y: 175, w: 62, h: 50, body: 'Dynamic', tag: 'drone' },
      { id: 'beam', name: 'Pulse', role: 'Projectile', art: '/art/beam.png', x: 640, y: 395, w: 14, h: 38, body: 'Dynamic', tag: 'beam' },
      { id: 'power', name: 'Laser cell', role: 'Power-up', art: '/art/coin.png', x: 890, y: 270, w: 36, h: 42, body: 'Sensor', tag: 'powerSpread' }
    ]
  },
  runner: {
    backdrop: '/art/ember-sky.webp',
    fallback: '/art/ember-sky.png',
    ruleWhen: 'Key S or ↓ held',
    ruleDo: 'Play Crouch · Scale hitbox 52%',
    objects: [
      { id: 'floor', name: 'Desert floor', role: 'Scroller', art: '/art/sand.png', x: 640, y: 645, w: 1280, h: 150, body: 'Static', tag: 'ground' },
      { id: 'player', name: 'Desert runner', role: 'Player', art: '/art/hero.png', x: 210, y: 536, w: 46, h: 64, body: 'Dynamic', tag: 'player' },
      { id: 'brick', name: 'Question brick row', role: 'Reward', art: '/art/brick.png', x: 560, y: 445, w: 122, h: 42, body: 'Sensor', tag: 'brick' },
      { id: 'pipe', name: 'Warp pipe', role: 'Hazard', art: '/art/pipe.png', x: 880, y: 526, w: 60, h: 92, body: 'Sensor', tag: 'cactus' },
      { id: 'flyer', name: 'Ember flyer', role: 'Hazard', art: '/art/flyer.png', x: 1090, y: 500, w: 64, h: 44, body: 'Sensor', tag: 'cactus' }
    ]
  },
  'top-down': {
    backdrop: '/art/vale.webp',
    fallback: '/art/vale.png',
    ruleWhen: 'Scout touches Lantern',
    ruleDo: 'Add +1 Lantern · Destroy Lantern',
    objects: [
      { id: 'player', name: 'Willow scout', role: 'Player', art: '/art/hero.png', x: 255, y: 524, w: 44, h: 60, body: 'Dynamic', tag: 'player' },
      { id: 'lantern', name: 'Lost lantern 1', role: 'Pickup', art: '/art/lantern.png', x: 430, y: 510, w: 42, h: 48, body: 'Sensor', tag: 'lantern' },
      { id: 'boulder', name: 'Mossy boulder', role: 'Wall', art: '/art/boulder.png', x: 525, y: 390, w: 84, h: 50, body: 'Static', tag: 'wall' },
      { id: 'slime', name: 'East bank slime', role: 'Enemy', art: '/art/slime.png', x: 1085, y: 560, w: 54, h: 40, body: 'Dynamic', tag: 'enemy' },
      { id: 'beacon', name: 'Willow beacon', role: 'Goal', art: '/art/beacon.png', x: 1150, y: 385, w: 72, h: 94, body: 'Sensor', tag: 'beacon' }
    ]
  }
};

const DOCK_TABS = ['Events', 'Assets', 'Tiles', 'Animation', 'Scripts', 'Console'];

export function EditorShowcaseSection({ activeTemplate }) {
  const [focusArea, setFocusArea] = useState('events');
  const [dockTab, setDockTab] = useState('Events');
  const [selectedId, setSelectedId] = useState('player');

  const tplKey = activeTemplate?.key && MOCK_SCENES[activeTemplate.key] ? activeTemplate.key : 'platformer';
  const sceneMock = MOCK_SCENES[tplKey];
  const hierarchyObjs = sceneMock.objects.filter(o => o.id !== 'floor');
  const selectedObj = sceneMock.objects.find(o => o.id === selectedId) || sceneMock.objects.find(o => o.id === 'player') || sceneMock.objects[0];
  const activeArea = SHOWCASE_AREAS.find(a => a.id === focusArea) || SHOWCASE_AREAS[3];

  const dynamicCoords = focusArea === 'inspector'
    ? `X: ${selectedObj.x} · Y: ${selectedObj.y} · ${selectedObj.body}`
    : focusArea === 'hierarchy'
      ? `${selectedObj.name} · ${selectedObj.role}`
      : activeArea.coords;

  const selectSprite = id => {
    setSelectedId(id);
    setFocusArea('viewport');
  };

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
          <span className="ed-preview-title">GameForge Studio — {activeTemplate?.title || 'Mosslight Hollow'}</span>
          <span className="ed-preview-badge">{dynamicCoords}</span>
          <Link to={'/editor/demo/' + tplKey} className="gf-button primary ed-mock-play" title="Open and play this scene">
            <Play size={13} fill="currentColor" /> Play
          </Link>
        </div>

        <div className="ed-preview-grid">
          <aside className={'ed-pane ed-pane-tree' + (focusArea === 'hierarchy' ? ' is-focused' : '')} onClick={() => setFocusArea('hierarchy')}>
            <div className="ed-pane-title"><Layers3 size={14} /> Hierarchy</div>
            <ul>
              {hierarchyObjs.map(obj => (
                <li key={obj.id}>
                  <button
                    type="button"
                    className={obj.id === selectedObj.id ? 'is-selected' : ''}
                    onClick={e => { e.stopPropagation(); setSelectedId(obj.id); setFocusArea('hierarchy'); }}
                  >
                    <span>{obj.name}</span>
                    <em>{obj.role}</em>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <div
            className={'ed-pane ed-pane-canvas' + (focusArea === 'viewport' ? ' is-focused' : '')}
            onClick={() => setFocusArea('viewport')}
          >
            <img
              className="ed-mock-backdrop"
              src={sceneMock.backdrop}
              alt={`${activeTemplate?.title || 'Mosslight Hollow'} scene canvas`}
              width={960}
              height={540}
              loading="lazy"
              decoding="async"
            />
            {sceneMock.objects.map(obj => (
              <button
                key={obj.id}
                type="button"
                className="ed-mock-sprite"
                aria-label={`Inspect ${obj.name} at ${obj.x}, ${obj.y}`}
                onClick={e => { e.stopPropagation(); selectSprite(obj.id); }}
                style={{
                  left: `${(obj.x / 1280) * 100}%`,
                  top: `${(obj.y / 720) * 100}%`,
                  width: `${(obj.w / 1280) * 100}%`,
                  height: `${(obj.h / 720) * 100}%`
                }}
              >
                {obj.tag === 'ground' || obj.tag === 'platform' ? (
                  <span
                    className="ed-mock-tile"
                    style={{ backgroundImage: `url(${obj.art})` }}
                    aria-hidden="true"
                  />
                ) : (
                  <img src={obj.art} alt="" loading="lazy" />
                )}
              </button>
            ))}
            <div
              className="ed-selection-box"
              style={{
                left: `${((selectedObj.x - selectedObj.w / 2) / 1280) * 100}%`,
                top: `${((selectedObj.y - selectedObj.h / 2) / 720) * 100}%`,
                width: `${(selectedObj.w / 1280) * 100}%`,
                height: `${(selectedObj.h / 720) * 100}%`
              }}
            >
              <span>{selectedObj.name} ({selectedObj.x}, {selectedObj.y})</span>
            </div>
          </div>

          <aside className={'ed-pane ed-pane-insp' + (focusArea === 'inspector' ? ' is-focused' : '')} onClick={() => setFocusArea('inspector')}>
            <div className="ed-pane-title"><SlidersHorizontal size={14} /> Inspector</div>
            <div className="ed-insp-row"><span>Object</span><b>{selectedObj.name}</b></div>
            <div className="ed-insp-row"><span>Position</span><b>{selectedObj.x}, {selectedObj.y}</b></div>
            <div className="ed-insp-row"><span>Size</span><b>{selectedObj.w} × {selectedObj.h}</b></div>
            <div className="ed-insp-row"><span>Body</span><b>{selectedObj.body}</b></div>
            <div className="ed-insp-row"><span>Tag</span><b>{selectedObj.tag}</b></div>
          </aside>

          <div className={'ed-pane ed-pane-dock' + (focusArea === 'events' ? ' is-focused' : '')} onClick={() => setFocusArea('events')}>
            <div className="ed-dock-tablist" role="tablist" aria-label="Editor bottom dock tabs">
              {DOCK_TABS.map(tabName => (
                <button
                  key={tabName}
                  type="button"
                  role="tab"
                  aria-selected={dockTab === tabName}
                  className={dockTab === tabName ? 'is-active' : ''}
                  onClick={e => { e.stopPropagation(); setDockTab(tabName); setFocusArea('events'); }}
                >
                  {tabName}
                </button>
              ))}
            </div>
            <div className="ed-dock-rule">
              {dockTab === 'Events' && <><span><strong>WHEN</strong> {sceneMock.ruleWhen}</span><span><strong>DO</strong> {sceneMock.ruleDo}</span></>}
              {dockTab === 'Assets' && <><span><strong>LIBRARY</strong> 17 sprites & sheets</span><span>Drag any sprite directly onto the scene canvas</span></>}
              {dockTab === 'Tiles' && <><span><strong>TILEMAP</strong> 32×32 px grid</span><span>Pencil, rectangle fill, eraser & solid collision layers</span></>}
              {dockTab === 'Animation' && <><span><strong>CLIPS</strong> Scout idle (3 fps) · Scout walk (10 fps) · Runner crouch</span><span>Frame timeline & spritesheet slicer</span></>}
              {dockTab === 'Scripts' && <><span><strong>WORKER</strong> Isolated JS sandbox</span><span>onStart, onTick, onCollision lifecycle hooks</span></>}
              {dockTab === 'Console' && <><span><strong>LOG</strong> Ready</span><span>Runtime frame stats & script logs appear here</span></>}
            </div>
          </div>
        </div>

        <div className="ed-preview-caption">
          <p><strong>{activeArea.label}:</strong> {activeArea.summary}</p>
          <LinkButton to={'/editor/demo/' + tplKey} tone="secondary">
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
  const scoreRef = useRef(0);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const bgImg = new Image();
    bgImg.src = '/art/hollow.webp';
    const groundImg = new Image();
    groundImg.src = '/art/ground.png';
    const platformImg = new Image();
    platformImg.src = '/art/platform.png';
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

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bgImg, 0, 0, w, h);
        ctx.fillStyle = 'rgba(17, 16, 21, 0.28)';
        ctx.fillRect(0, 0, w, h);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#191529');
        grad.addColorStop(1, '#261e38');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Mosslight Hollow ground & floating shelf platform tiles
      if (groundImg.complete && groundImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(groundImg, 0, h - 48, 220, 48);
        ctx.drawImage(groundImg, 220, h - 48, 220, 48);
      } else {
        ctx.fillStyle = '#24352d';
        ctx.fillRect(0, h - 48, w, 48);
        ctx.fillStyle = '#4f9c78';
        ctx.fillRect(0, h - 48, w, 5);
      }

      if (platformImg.complete && platformImg.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(platformImg, 215, h - 82, 98, 22);
      }

      // Unified score readout matching header Collected counter 1:1
      ctx.fillStyle = 'rgba(17, 16, 21, 0.72)';
      ctx.fillRect(12, 10, 96, 26);
      ctx.fillStyle = '#fff3d5';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.fillText(`SCORE  ${scoreRef.current}`, 20, 27);

      const playerX = 48 + (t % 3.2) * 105;
      const jump = t > 1.3 && t < 2.1 ? Math.sin(((t - 1.3) / 0.8) * Math.PI) * 56 : 0;
      const playerY = h - 48 - 44 - jump;

      if (!coinTaken) {
        const bob = Math.sin(t * 4) * 4;
        if (coinImg.complete && coinImg.naturalWidth > 0) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(coinImg, 250, h - 118 + bob, 26, 30);
        } else {
          ctx.fillStyle = '#ffd66b';
          ctx.beginPath();
          ctx.arc(263, h - 103 + bob, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reducedMotion && heroSheet.complete && heroSheet.naturalWidth >= 64) {
        const frames = [2, 0, 3, 0];
        const frame = frames[Math.floor(t * 10) % frames.length];
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(heroSheet, frame * 16, 0, 16, 22, playerX, playerY, 34, 44);
      } else if (heroImg.complete && heroImg.naturalWidth > 0) {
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
        ctx.fillText('♪ Chime +1', 238, h - 130);
      }
    };

    if (reducedMotion) {
      coinTaken = true;
      scoreRef.current = 1;
      setScore(1);
      drawStatic(2.2);
      const onLoad = () => drawStatic(2.2);
      [bgImg, groundImg, platformImg, heroImg, heroSheet, coinImg].forEach(img => img.addEventListener('load', onLoad));
      return () => {
        [bgImg, groundImg, platformImg, heroImg, heroSheet, coinImg].forEach(img => img.removeEventListener('load', onLoad));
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
          scoreRef.current += 1;
          setScore(scoreRef.current);
          sparks = Array.from({ length: 10 }, (_, idx) => ({
            x: 263,
            y: canvas.height - 103,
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
          <h2 id="events-dive-heading">Readable event rules, instant feedback.</h2>
          <p>Trigger game rules from key presses, overlaps, timers, and variable checks. Combine visual events with optional JavaScript workers whenever you want custom systems.</p>

          <div className="event-graph" aria-label="Visual event rule example">
            <div className="event-node event-trigger">
              <span>WHEN</span>
              <strong>Player overlaps Coin</strong>
            </div>
            <div className="event-connector" aria-hidden="true">
              <span className="event-connector-line" />
              <span className="event-connector-dot" />
              <svg width="12" height="8" viewBox="0 0 12 8" fill="none">
                <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="event-actions-list">
              <div className="event-node event-action">
                <span>ACTION 1</span>
                <strong>Add +1 to Score</strong>
              </div>
              <div className="event-node event-action">
                <span>ACTION 2</span>
                <strong>Destroy Coin</strong>
              </div>
              <div className={'event-node event-action event-toggle' + (playChime ? ' is-on' : '')}>
                <div className="event-toggle-copy">
                  <span>ACTION 3</span>
                  <strong>Play pickup chime</strong>
                </div>
                <button
                  type="button"
                  className="event-switch"
                  aria-pressed={playChime}
                  onClick={() => setPlayChime(v => !v)}
                >
                  <span className="event-switch-track" aria-hidden="true"><i /></span>
                  <span>Sound: {playChime ? 'On' : 'Off'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="events-dive-stage">
          <div className="events-stage-head">
            <span><Workflow size={14} /> Live rule output</span>
            <span>Collected: <b>{score}</b></span>
            <button
              type="button"
              className="gf-icon"
              title="Replay simulation"
              aria-label="Replay visual event simulation"
              onClick={() => {
                scoreRef.current = 0;
                setScore(0);
                setCycle(c => c + 1);
              }}
            >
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
        <RevealItem index={0} className="bento-card span-6">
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

        <RevealItem index={1} className="bento-card span-6">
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

        <RevealItem index={2} className="bento-card span-4">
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

        <RevealItem index={3} className="bento-card span-4">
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

        <RevealItem index={4} className="bento-card span-4">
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

        <RevealItem index={5} className="bento-card span-4">
          <div className="bento-visual bento-code">
            <code>ctx.self.setVelocityX(315);</code>
            <small><Code2 size={13} /> Isolated Worker</small>
          </div>
          <div className="bento-copy">
            <h3>JavaScript scripts</h3>
            <p>Author custom logic in Monaco with real sandboxed Worker execution and console telemetry.</p>
          </div>
        </RevealItem>

        <RevealItem index={6} className="bento-card span-4">
          <div className="bento-visual bento-export">
            <span><Download size={14} /> game-export.html</span>
            <small>Self-contained · Zero server needed</small>
          </div>
          <div className="bento-copy">
            <h3>HTML5 export</h3>
            <p>Package scenes, sprites, audio, and runtime into one standalone HTML5 file ready to share.</p>
          </div>
        </RevealItem>

        <RevealItem index={7} className="bento-card span-4">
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
                {step.demo === 'scene' && (
                  <div className="loop-scene-grid">
                    <span className="loop-guide-x" />
                    <span className="loop-guide-y" />
                    <div className="loop-sprite-drag">
                      <img src="/art/hero.png" alt="" width={18} height={24} loading="lazy" />
                    </div>
                    <small className="loop-snap-tag">X:112 · Snap</small>
                  </div>
                )}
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
