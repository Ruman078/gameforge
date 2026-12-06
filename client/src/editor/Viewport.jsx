import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowDown, Box, Crosshair, Minus, Plus, Scan, Maximize2, Sparkles, Volume2, Zap } from 'lucide-react';
import { textureUrl } from '../../../shared/game.js';
import { lineCells, rectangleCells } from '../../../shared/tilemap.js';
import { Tool } from './controls.jsx';
import { TilemapView } from './TilemapView.jsx';
import { EmitterArt, CameraFrame } from './Effects.jsx';
import { HudArtwork } from './Hud.jsx';
import { bindText } from '../engine/events.js';

const worldPoint = (x, y, bounds, camera) => ({
  x: (x - bounds.left - camera.x) / camera.scale,
  y: (y - bounds.top - camera.y) / camera.scale
});

const quantize = (value, step, enabled) =>
  enabled ? Math.round(value / step) * step : Math.round(value * 100) / 100;

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

const WEBP_BACKDROPS = new Set(['hollow', 'ember-sky', 'orbit-sky', 'vale']);
const TILE_TEXTURES = new Set(['ground', 'sand', 'platform', 'brick']);

function SceneArt({ object: o, assetUrls = {}, variables = {} }) {
  const src = assetUrls[o.assetId] || (o.texture ? textureUrl(o.texture) : null);
  if (o.type === 'hud' && o.hud) return <HudArtwork object={o} variables={variables} source={src} />;
  if (o.type === 'emitter') return <EmitterArt object={o} src={src} />;
  if (o.type === 'audio') return <span className="gf-guideart gf-guide-audio"><Volume2 size="52%" aria-label="Audio source" /></span>;
  if (o.type === 'empty') return <span className="gf-guideart gf-guide-empty"><Box size="48%" aria-label="Empty object" /></span>;
  if (o.type === 'trigger') return <span className="gf-guideart gf-guide-trigger" style={{ borderColor: o.color || '#38bdf8', background: (o.color || '#38bdf8') + '28' }}><Zap size={16} aria-label="Trigger zone" /></span>;
  if (o.type === 'text') return <span className="gf-entitytext" style={{ fontSize: o.fontSize || 24, color: o.color, fontFamily: o.fontFamily || 'monospace', textAlign: o.align || 'center' }}>{String(o.text || o.name).replace(/\{([^{}]+)\}/g, (m, k) => (Object.hasOwn(variables, k) ? String(variables[k]) : m))}</span>;
  if (src && TILE_TEXTURES.has(o.texture) && !o.assetId) {
    return (
      <span
        className="gf-entity-tile"
        style={{
          backgroundImage: `url("${src}")`,
          transform: 'scale(' + (o.flipX ? -1 : 1) + ',' + (o.flipY ? -1 : 1) + ')'
        }}
      />
    );
  }
  if (src) {
    return (
      <img
        src={src}
        draggable="false"
        alt=""
        width={Math.max(1, Math.round(o.width || 48))}
        height={Math.max(1, Math.round(o.height || 48))}
        decoding="async"
        style={{ transform: 'scale(' + (o.flipX ? -1 : 1) + ',' + (o.flipY ? -1 : 1) + ')' }}
      />
    );
  }
  return <span style={{ display: 'block', width: '100%', height: '100%', background: o.color || '#a589ee', borderRadius: o.type === 'circle' ? '50%' : 0 }} />;
}

export const Viewport = forwardRef(function Viewport(
  {
    doc,
    scene,
    selected,
    store,
    tool,
    grid,
    snap,
    gridSize,
    colliders = false,
    assetUrls,
    tileSession,
    onAssetDrop,
    onFiles,
    onPosition,
    onZoom,
    onFocusMode,
    onPlaceStarter
  },
  ref
) {
  const area = useRef(null);
  const [bounds, setBounds] = useState({ w: 1, h: 1 });
  const [camera, setCamera] = useState({ z: 1, dx: 0, dy: 0 });
  const [drag, setDrag] = useState(null);
  const [hoverCell, setHoverCell] = useState(null);
  const [dropPreview, setDropPreview] = useState(null);
  const live = useRef(null);
  const space = useRef(false);

  const mapSize = scene.tilemap;
  const width = Math.max(scene.width || doc.width, mapSize ? mapSize.columns * mapSize.tileWidth : 0);
  const height = Math.max(scene.height || doc.height, mapSize ? mapSize.rows * mapSize.tileHeight : 0);
  const tilesetUrl = mapSize?.tilesetAssetId
    ? assetUrls[mapSize.tilesetAssetId] || ''
    : mapSize?.texture
      ? textureUrl(mapSize.texture)
      : '';

  useEffect(() => {
    const el = area.current;
    const ro = new ResizeObserver(() => setBounds({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setCamera({ z: 1, dx: 0, dy: 0 });
    setDrag(null);
    live.current = null;
    setHoverCell(null);
    setDropPreview(null);
  }, [scene.id]);

  useEffect(() => {
    if (!tileSession) setHoverCell(null);
  }, [tileSession]);

  useEffect(() => {
    const down = e => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(e.target.tagName) && !e.target.closest('.monaco-editor,[contenteditable=true]') && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        space.current = true;
      }
    };
    const up = e => { if (e.code === 'Space') space.current = false; };
    const blur = () => { space.current = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  const base = Math.max(0.05, Math.min((bounds.w - 64) / width, (bounds.h - 64) / height));
  const scale = base * camera.z;
  const x = (bounds.w - width * scale) / 2 + camera.dx;
  const y = (bounds.h - height * scale) / 2 + camera.dy;
  const toWorld = e => worldPoint(e.clientX, e.clientY, area.current.getBoundingClientRect(), { x, y, scale });

  function zoom(mult, anchor) {
    const z = clamp(camera.z * mult, 0.18, 9);
    const a = anchor || { x: bounds.w / 2, y: bounds.h / 2 };
    const ratio = z / camera.z;
    setCamera({
      z,
      dx: (a.x - bounds.w / 2) * (1 - ratio) + camera.dx * ratio,
      dy: (a.y - bounds.h / 2) * (1 - ratio) + camera.dy * ratio
    });
  }

  const wheelHandler = useRef(null);
  wheelHandler.current = e => {
    e.preventDefault();
    const r = area.current.getBoundingClientRect();
    zoom(Math.exp(-e.deltaY * 0.0015), { x: e.clientX - r.left, y: e.clientY - r.top });
  };
  useEffect(() => {
    const el = area.current;
    const fn = e => wheelHandler.current(e);
    el.addEventListener('wheel', fn, { passive: false });
    return () => el.removeEventListener('wheel', fn);
  }, []);

  useEffect(() => { onZoom(Math.round(scale * 100)); }, [scale, onZoom]);

  function reset() { setCamera({ z: 1, dx: 0, dy: 0 }); }
  function focus() {
    const os = scene.objects.filter(o => selected.includes(o.id));
    if (!os.length) return reset();
    const avg = k => os.reduce((n, o) => n + o[k], 0) / os.length;
    setCamera(v => ({ ...v, dx: (width / 2 - avg('x')) * scale, dy: (height / 2 - avg('y')) * scale }));
  }

  useImperativeHandle(ref, () => ({ reset, focus, zoomIn: () => zoom(1.25), zoomOut: () => zoom(0.8) }));

  function updateDrag(value) {
    live.current = value;
    setDrag(value);
  }

  function start(e) {
    if (e.button === 2 || e.target.closest('.gf-viewhud,.gf-view-empty,.gf-checklist')) return;
    const p = toWorld(e);
    const session = tileSession?.get?.();
    if (session && scene.tilemap && e.button === 0 && !space.current && tool !== 'pan') {
      const map = scene.tilemap;
      const cell = { x: Math.floor(p.x / map.tileWidth), y: Math.floor(p.y / map.tileHeight) };
      if (session.tool === 'pick') { session.onPick(cell); return; }
      if (session.tool === 'fill') { session.onFill(cell); return; }
      e.preventDefault();
      area.current.focus({ preventScroll: true });
      area.current.setPointerCapture(e.pointerId);
      const tile = session.tool === 'eraser' ? 0 : session.index;
      const cells = session.tool === 'rect'
        ? rectangleCells(cell, cell, tile, map)
        : lineCells(cell, cell).map(item => ({ ...item, tile }));
      updateDrag({ mode: 'tile', tool: session.tool, origin: p, point: p, originCell: cell, cell, cells, tile, layerId: session.layerId });
      return;
    }

    const id = e.target.closest('[data-entity]')?.dataset.entity;
    const source = scene.objects.find(o => o.id === id);
    let mode;
    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    let ids = selected;

    if (e.button === 1 || space.current || tool === 'pan') mode = 'pan';
    else if (!source) {
      mode = 'box';
      if (!additive) store.getState().select([]);
    } else {
      if (additive) {
        ids = selected.includes(id) ? selected.filter(i => i !== id) : [...selected, id];
        store.getState().select(ids);
        return;
      }
      if (!selected.includes(id)) {
        ids = [id];
        store.getState().select(ids);
      }
      if (source.locked) return;
      mode = e.target.dataset.handle || ((tool === 'rotate' || tool === 'scale') ? tool : 'move');
    }

    e.preventDefault();
    area.current.focus({ preventScroll: true });
    area.current.setPointerCapture(e.pointerId);
    updateDrag({ mode, origin: p, point: p, camera, startX: e.clientX, startY: e.clientY, ids, additive, source, props: {}, previous: selected });
  }

  function move(e) {
    const p = toWorld(e);
    onPosition(p);
    const session = tileSession?.get?.();
    if (session && scene.tilemap && !space.current && tool !== 'pan') {
      const map = scene.tilemap;
      const cx = Math.floor(p.x / map.tileWidth);
      const cy = Math.floor(p.y / map.tileHeight);
      if (cx >= 0 && cy >= 0 && cx < map.columns && cy < map.rows) {
        setHoverCell(prev => (prev?.x === cx && prev?.y === cy ? prev : { x: cx, y: cy }));
      } else if (hoverCell) {
        setHoverCell(null);
      }
    } else if (hoverCell) {
      setHoverCell(null);
    }

    const d = live.current;
    if (!d) return;
    if (d.mode === 'pan') {
      setCamera({ ...d.camera, dx: d.camera.dx + e.clientX - d.startX, dy: d.camera.dy + e.clientY - d.startY });
      return;
    }
    if (d.mode === 'tile') {
      const map = scene.tilemap;
      const cell = { x: Math.floor(p.x / map.tileWidth), y: Math.floor(p.y / map.tileHeight) };
      let cells = d.cells;
      if (d.tool === 'rect') cells = rectangleCells(d.originCell, cell, d.tile, map);
      else if (cell.x !== d.cell.x || cell.y !== d.cell.y) {
        const seen = new Set(d.cells.map(item => item.x + ',' + item.y));
        cells = d.cells.slice();
        for (const item of lineCells(d.cell, cell)) {
          if (!seen.has(item.x + ',' + item.y)) cells.push({ ...item, tile: d.tile });
        }
      }
      updateDrag({ ...d, point: p, cell, cells });
      return;
    }

    const props = {};
    const useSnap = snap && !e.altKey;
    const dx = p.x - d.origin.x;
    const dy = p.y - d.origin.y;
    for (const o of scene.objects.filter(item => d.ids.includes(item.id) && !item.locked)) {
      if (d.mode === 'move') props[o.id] = { x: quantize(o.x + dx, gridSize, useSnap), y: quantize(o.y + dy, gridSize, useSnap) };
      if (d.mode === 'rotate') {
        const a = Math.atan2(p.y - o.y, p.x - o.x) - Math.atan2(d.origin.y - o.y, d.origin.x - o.x);
        props[o.id] = { rotation: quantize((o.rotation || 0) + (a * 180) / Math.PI, 15, useSnap) };
      }
      if (d.mode === 'scale') {
        const gx = Math.abs(d.origin.x - o.x);
        const gy = Math.abs(d.origin.y - o.y);
        props[o.id] = {
          width: Math.max(1, quantize(gx > 1 ? (o.width * Math.abs(p.x - o.x)) / gx : o.width + dx, gridSize, useSnap)),
          height: Math.max(1, quantize(gy > 1 ? (o.height * Math.abs(p.y - o.y)) / gy : o.height + dy, gridSize, useSnap))
        };
      }
    }
    updateDrag({ ...d, point: p, props });
  }

  function end(e) {
    const d = live.current;
    if (!d) return;
    if (d.mode === 'tile') {
      tileSession?.get()?.onPaint(d.cells);
      updateDrag(null);
      if (area.current.hasPointerCapture(e.pointerId)) area.current.releasePointerCapture(e.pointerId);
      return;
    }
    if (d.mode === 'box' && (Math.abs(e.clientX - d.startX) > 3 || Math.abs(e.clientY - d.startY) > 3)) {
      const x1 = Math.min(d.origin.x, d.point.x);
      const x2 = Math.max(d.origin.x, d.point.x);
      const y1 = Math.min(d.origin.y, d.point.y);
      const y2 = Math.max(d.origin.y, d.point.y);
      const hits = scene.objects.filter(o => o.visible !== false && o.x + o.width / 2 > x1 && o.x - o.width / 2 < x2 && o.y + o.height / 2 > y1 && o.y - o.height / 2 < y2).map(o => o.id);
      store.getState().select(d.additive ? [...d.previous, ...hits] : hits);
    } else if (Object.keys(d.props).length && (Math.abs(e.clientX - d.startX) > 1 || Math.abs(e.clientY - d.startY) > 1)) {
      store.getState().patchObjects(Object.keys(d.props), o => d.props[o.id], 'Transformed selection');
    }
    updateDrag(null);
    if (area.current.hasPointerCapture(e.pointerId)) area.current.releasePointerCapture(e.pointerId);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    const raw = toWorld(e);
    const sx = quantize(raw.x, gridSize, snap);
    const sy = quantize(raw.y, gridSize, snap);
    let meta = { w: 48, h: 48, name: 'Sprite' };
    try {
      const parsed = JSON.parse(e.dataTransfer.getData('application/gameforge-asset') || '{}');
      if (parsed.width) meta.w = parsed.width;
      if (parsed.height) meta.h = parsed.height;
      if (parsed.name) meta.name = parsed.name;
    } catch {/* Ignore malformed drag metadata and use the default sprite size. */}
    setDropPreview({ x: sx, y: sy, w: meta.w, h: meta.h, name: meta.name });
  }

  function handleDrop(e) {
    e.preventDefault();
    const raw = toWorld(e);
    const dropPoint = {
      x: quantize(raw.x, gridSize, snap),
      y: quantize(raw.y, gridSize, snap)
    };
    setDropPreview(null);
    const asset = e.dataTransfer.getData('application/gameforge-asset');
    if (asset) {
      try {
        onAssetDrop(JSON.parse(asset), dropPoint);
      } catch {/* Invalid asset payloads cannot be added to the scene. */}
    } else if (e.dataTransfer.files.length) {
      onFiles(e.dataTransfer.files, dropPoint);
    }
  }

  const sorted = scene.objects.map((o, i) => ({ o, i })).sort((a, b) => (a.o.zIndex ?? a.o.z ?? 0) - (b.o.zIndex ?? b.o.z ?? 0) || a.i - b.i);
  const draft = drag?.mode === 'tile' ? { layerId: drag.layerId, cells: drag.cells } : null;
  const tickStep = scale < 0.38 ? 400 : scale < 0.72 ? 200 : 100;
  const xTicks = Array.from({ length: Math.min(16, Math.floor(width / tickStep) + 1) }, (_, idx) => idx * tickStep);
  const yTicks = Array.from({ length: Math.min(12, Math.floor(height / tickStep) + 1) }, (_, idx) => idx * tickStep);

  return (
    <div
      ref={area}
      tabIndex={0}
      className={'gf-view gf-tool-' + tool + (tileSession ? ' gf-painting' : '')}
      aria-label="Interactive scene viewport"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerLeave={() => setHoverCell(null)}
      onPointerCancel={() => updateDrag(null)}
      onDragOver={handleDragOver}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropPreview(null); }}
      onDrop={handleDrop}
    >
      <div className="gf-ruler-x" aria-hidden="true">
        {xTicks.map(t => (
          <span key={t} style={{ left: x + t * scale }}>{t}</span>
        ))}
      </div>
      <div className="gf-ruler-y" aria-hidden="true">
        {yTicks.map(t => (
          <span key={t} style={{ top: y + t * scale }}>{t}</span>
        ))}
      </div>

      <div
        className="gf-world"
        style={{
          width,
          height,
          transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')',
          backgroundColor: scene.background || doc.background || '#252638',
          backgroundImage: scene.backdrop
            ? 'url("' + (WEBP_BACKDROPS.has(scene.backdrop) ? '/art/' + scene.backdrop + '.webp' : textureUrl(scene.backdrop)) + '")'
            : undefined
        }}
      >
        <div className="gf-world-size-badge" aria-hidden="true">{width} × {height}</div>
        <CameraFrame scene={scene} doc={doc} width={width} height={height} />
        {mapSize && <TilemapView map={mapSize} imageUrl={tilesetUrl} draft={draft} showCollision={colliders} />}
        {mapSize && hoverCell && tileSession && (
          <div className="gf-tilehover" style={{ left: hoverCell.x * mapSize.tileWidth, top: hoverCell.y * mapSize.tileHeight, width: mapSize.tileWidth, height: mapSize.tileHeight }} />
        )}
        {sorted.map(({ o: source }) => {
          if (source.visible === false) return null;
          const o = { ...source, ...drag?.props?.[source.id] };
          const sel = selected.includes(o.id);
          const vars = { ...doc.variables, ...scene.variables };
          const entityWidth = Math.abs(o.width * (o.scaleX ?? 1));
          const entityHeight = Math.abs(o.height * (o.scaleY ?? 1));
          return (
            <div
              key={o.id}
              data-entity={o.id}
              aria-hidden="true"
              className={'gf-entity ' + (colliders && (o.body?.type || o.body) && o.body !== 'none' ? 'collider' : '')}
              style={{
                left: o.x,
                top: o.y,
                width: entityWidth,
                height: entityHeight,
                transform: 'translate(-50%,-50%) rotate(' + (o.rotation || 0) + 'deg)',
                opacity: o.opacity ?? 1,
                '--handle': 6 / scale + 'px',
                '--stroke': 1.3 / scale + 'px'
              }}
            >
              <div className={'gf-entity-art ' + (sel ? 'selected ' : '') + (colliders && (o.body?.type || o.body) && o.body !== 'none' ? 'collider' : '')} style={{ width: entityWidth, height: entityHeight }}>
                <SceneArt object={o} assetUrls={assetUrls} variables={vars} />
                {sel && !o.locked && (
                  <>
                    <i className="gf-handle nw" data-handle="scale" />
                    <i className="gf-handle se" data-handle="scale" />
                    <i className="gf-handle ne" data-handle="scale" />
                    <i className="gf-handle sw" data-handle="scale" />
                    {tool === 'rotate' && <i className="gf-handle rotation" data-handle="rotate" />}
                  </>
                )}
              </div>
            </div>
          );
        })}

        {grid && <div className="gf-grid" style={{ backgroundSize: gridSize + 'px ' + gridSize + 'px' }} />}
        {dropPreview && (
          <div
            className="gf-drop-preview"
            style={{
              left: dropPreview.x,
              top: dropPreview.y,
              width: dropPreview.w,
              height: dropPreview.h
            }}
          >
            <span>Drop ({Math.round(dropPreview.x)}, {Math.round(dropPreview.y)})</span>
          </div>
        )}
        {drag?.mode === 'box' && (
          <div
            className="gf-box"
            style={{
              left: Math.min(drag.origin.x, drag.point.x),
              top: Math.min(drag.origin.y, drag.point.y),
              width: Math.abs(drag.origin.x - drag.point.x),
              height: Math.abs(drag.origin.y - drag.point.y)
            }}
          />
        )}
      </div>

      {!scene.objects.length && (
        <div className="gf-view-empty" role="region" aria-label="Empty scene guide">
          <strong>Empty scene canvas</strong>
          <p>Drag an asset here to begin, or place a playable hero right away.</p>
          <div className="gf-view-empty-actions">
            {onPlaceStarter && (
              <button type="button" className="gf-primary" onClick={onPlaceStarter}>
                <Sparkles size={14} /> Place the Wayfarer for me
              </button>
            )}
          </div>
          <span className="gf-drop-arrow" aria-hidden="true">
            <ArrowDown size={15} /> Assets tray below
          </span>
        </div>
      )}

      <div className="gf-viewhud">
        <Tool label="Zoom out (-)" icon={Minus} onClick={() => zoom(0.8)} />
        <button title="Fit scene (0)" onClick={reset}>{Math.round(scale * 100)}%</button>
        <Tool label="Zoom in (+)" icon={Plus} onClick={() => zoom(1.25)} />
        <i />
        <Tool label="Fit scene (0)" icon={Scan} onClick={reset} />
        <Tool label="Focus selected (F)" icon={Crosshair} onClick={focus} />
        <Tool label="Focus mode" icon={Maximize2} onClick={onFocusMode} />
      </div>
    </div>
  );
});
