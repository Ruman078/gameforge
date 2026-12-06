import React, { lazy, Suspense, useRef, useState } from 'react';
import { FolderOpen, Search, Upload, Music, Image as Picture, Grid2X2, Rows3, Plus, Trash2, Pencil } from 'lucide-react';
import { textureUrl } from '../../../shared/game.js';
import { Dialog, Tool, Field } from './controls.jsx';

const PixelEditor = lazy(() => import('./PixelEditor.jsx').then(m => ({ default: m.PixelEditor })));

export const art = [
  ['hero', 'Wayfarer', 42, 58, '#554666', 'player', 'dynamic'],
  ['coin', 'Sun coin', 28, 32, '#514438', 'coin', 'sensor'],
  ['platform', 'Moss shelf', 160, 38, '#34483f', 'platform', 'static'],
  ['slime', 'Bramble slime', 52, 35, '#4d405f', 'enemy', 'sensor'],
  ['tree', 'Trail pine', 63, 105, '#334640', 'scenery', 'none'],
  ['portal', 'Summit flag', 50, 94, '#424659', 'exit', 'sensor'],
  ['ground', 'Forest floor', 300, 150, '#494337', 'ground', 'static'],
  ['ship', 'Starfighter', 65, 72, '#344455', 'player', 'dynamic'],
  ['drone', 'Drone', 54, 43, '#4c3b4f', 'drone', 'sensor'],
  ['cactus', 'Cactus', 42, 56, '#56403b', 'cactus', 'sensor'],
  ['pipe', 'Warp pipe', 56, 84, '#1d7835', 'cactus', 'sensor'],
  ['brick', 'Brick ? row', 114, 38, '#b85332', 'cactus', 'sensor'],
  ['pillar', 'Sandstone pillar', 58, 160, '#693531', 'cactus', 'sensor'],
  ['flyer', 'Ember flyer', 56, 38, '#753933', 'cactus', 'sensor'],
  ['sand', 'Desert floor', 300, 100, '#514433', 'ground', 'static'],
  ['beam', 'Pulse', 10, 30, '#364658', 'beam', 'none'],
  ['lantern', 'Lost lantern', 38, 43, '#58492e', 'lantern', 'sensor'],
  ['boulder', 'Mossy boulder', 76, 44, '#38483c', 'wall', 'static'],
  ['beacon', 'Willow beacon', 68, 88, '#374a57', 'beacon', 'sensor']
].map(([texture, name, width, height, swatch, tag, body]) => ({
  texture, name, width, height, swatch, tag, body, mime: 'image/png'
}));

export const imageAccept = 'image/png,image/jpeg,image/webp,audio/mpeg,audio/ogg,audio/wav,audio/x-wav';

function sizeLabel(n) {
  return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
}

export function Assets({ doc, assetUrls, onFiles, onUse, onDeleteAsset, store, busy }) {
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('all');
  const [kind, setKind] = useState('all');
  const [list, setList] = useState(false);
  const [inspect, setInspect] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pixel, setPixel] = useState(false);
  const file = useRef(null);

  const catalog = group === 'project' ? doc.assets : group === 'library' ? art : [...doc.assets, ...art];
  const results = catalog.filter(
    a => a.name.toLowerCase().includes(search.toLowerCase()) &&
      (kind === 'all' || (kind === 'image' ? a.mime?.startsWith('image/') : a.mime?.startsWith('audio/')))
  );
  const audio = inspect?.mime?.startsWith('audio/');
  const hoveredSrc = hovered ? (assetUrls[hovered.id] || textureUrl(hovered.texture)) : null;

  function startDrag(e, asset, src) {
    e.dataTransfer.setData('application/gameforge-asset', JSON.stringify({
      id: asset.id, texture: asset.texture, name: asset.name, width: asset.width, height: asset.height
    }));
    e.dataTransfer.effectAllowed = 'copy';

    const ghost = document.createElement('div');
    ghost.className = 'gf-drag-ghost';
    if (src) {
      const thumb = document.createElement('img');
      thumb.src = src;
      thumb.alt = '';
      ghost.appendChild(thumb);
    }
    const label = document.createElement('span');
    label.textContent = asset.name;
    ghost.appendChild(label);
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 24, 20);
    window.requestAnimationFrame(() => ghost.remove());
  }

  return (
    <div
      className="gf-assets"
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        if (e.dataTransfer.files.length) {
          e.preventDefault();
          onFiles(e.dataTransfer.files);
        }
      }}
    >
      <div className="gf-dockbar">
        <FolderOpen size={13} />
        <select aria-label="Asset collection" value={group} onChange={e => setGroup(e.target.value)}>
          <option value="all">All assets</option>
          <option value="project">Project assets</option>
          <option value="library">Built-in library</option>
        </select>
        <select aria-label="Asset type" value={kind} onChange={e => setKind(e.target.value)}>
          <option value="all">All types</option>
          <option value="image">Images</option>
          <option value="audio">Audio</option>
        </select>
        <span className="gf-filter">
          <Search size={12} />
          <input placeholder="Search assets…" aria-label="Search assets" value={search} onChange={e => setSearch(e.target.value)} />
        </span>
        <Tool icon={list ? Grid2X2 : Rows3} label={list ? 'Grid view' : 'List view'} onClick={() => setList(!list)} />
        <button type="button" onClick={() => setPixel(true)}><Pencil size={12} />Draw sprite</button>
        <button disabled={busy} className="gf-import" onClick={() => file.current.click()}>
          <Upload size={12} />{busy ? 'Importing…' : 'Import'}
        </button>
        <input
          ref={file}
          type="file"
          style={{ display: 'none' }}
          accept={imageAccept}
          multiple
          onChange={e => { onFiles([...e.target.files]); e.target.value = ''; }}
        />
      </div>

      <div className={'gf-assetgrid ' + (list ? 'gf-assetlist' : '')} onMouseLeave={() => setHovered(null)}>
        {results.map(a => {
          const src = assetUrls[a.id] || textureUrl(a.texture);
          const isImage = a.mime?.startsWith('image/');
          return (
            <button
              key={a.id || a.texture}
              type="button"
              title={`${a.name}${a.width ? ` (${a.width}×${a.height})` : ''} — Drag to scene or click to inspect`}
              draggable={isImage}
              onDragStart={e => startDrag(e, a, isImage ? src : null)}
              onMouseEnter={() => setHovered(a)}
              onFocus={() => setHovered(a)}
              onBlur={() => setHovered(cur => cur === a ? null : cur)}
              onClick={() => { setInspect(a); setConfirmDelete(false); }}
            >
              <span className="gf-thumb" style={{ '--swatch': a.swatch || '#383746' }}>
                {isImage && src ? <img src={src} alt="" width={a.width || 48} height={a.height || 48} loading="lazy" decoding="async" /> : isImage ? <Picture size={20} /> : <Music size={21} />}
              </span>
              <span className="gf-assetname" title={a.name}>{a.name}</span>
              {list && <small>{a.mime}</small>}
            </button>
          );
        })}
        {results.length === 0 && <div className="gf-empty">No assets in this collection.</div>}
      </div>

      {hovered && (
        <div className="gf-asset-hoverpreview" aria-hidden="true">
          <div className="gf-hoverpreview-art" style={{ '--swatch': hovered.swatch || '#2a2838' }}>
            {hovered.mime?.startsWith('image/') && hoveredSrc
              ? <img src={hoveredSrc} alt="" />
              : hovered.mime?.startsWith('image/') ? <Picture size={20} /> : <Music size={20} />}
          </div>
          <div className="gf-hoverpreview-meta">
            <strong>{hovered.name}</strong>
            <span>
              {hovered.width ? `${hovered.width}×${hovered.height} px` : hovered.mime}
              {hovered.body && hovered.body !== 'none' ? ` · ${hovered.body}` : ''}
            </span>
          </div>
        </div>
      )}

      {inspect && (
        <Dialog title={inspect.name} onClose={() => setInspect(null)}>
          <div className="gf-assetdetail">
            {audio
              ? <audio controls src={assetUrls[inspect.id]} />
              : <img src={assetUrls[inspect.id] || textureUrl(inspect.texture)} alt={inspect.name} />}
          </div>
          <dl className="gf-info">
            <dt>Collection</dt><dd>{inspect.id ? 'Project assets' : 'Built-in library'}</dd>
            <dt>Format</dt><dd>{inspect.mime}</dd>
            {inspect.width && <><dt>Dimensions</dt><dd>{inspect.width} × {inspect.height}</dd></>}
            {inspect.size && <><dt>File size</dt><dd>{sizeLabel(inspect.size)}</dd></>}
          </dl>
          {inspect.id && (
            <Field label="Asset name">
              <input
                value={doc.assets.find(a => a.id === inspect.id)?.name || ''}
                onChange={e => store.getState().commit(d => { d.assets.find(a => a.id === inspect.id).name = e.target.value; }, 'Renamed asset')}
              />
            </Field>
          )}
          {confirmDelete && <div className="gf-versionconfirm"><p>Delete “{inspect.name}” from this project?</p></div>}
          <footer>
            {inspect.id && onDeleteAsset && (
              !confirmDelete
                ? <button type="button" onClick={() => setConfirmDelete(true)}><Trash2 size={13} />Delete</button>
                : <button type="button" className="gf-danger" disabled={busy} onClick={async () => { await onDeleteAsset(inspect); setInspect(null); setConfirmDelete(false); }}>Confirm delete</button>
            )}
            <button type="button" onClick={() => setInspect(null)}>Close</button>
            {!audio && <button type="button" className="gf-primary" onClick={() => { onUse(inspect); setInspect(null); }}><Plus size={14} />Add to scene</button>}
          </footer>
        </Dialog>
      )}
      {pixel && (
        <Suspense fallback={null}>
          <PixelEditor onSaveAsset={f => onFiles([f])} onClose={() => setPixel(false)} />
        </Suspense>
      )}
    </div>
  );
}
