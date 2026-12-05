import React, {useEffect, useRef, useState} from 'react';
import {ArrowDown, ArrowUp, Eraser, Grid3x3, PaintBucket, Paintbrush, Pencil, Pipette, Plus, Square, Trash2} from 'lucide-react';
import {textureUrl} from '../../../shared/game.js';
import {createTilemap, floodCells, resizeTilemap, tilemapLimits, tilesetGrid} from '../../../shared/tilemap.js';
import {Dialog, Field, NumberField, Tool} from './controls.jsx';

const paintTools = [['pencil', 'Pencil', Pencil], ['eraser', 'Eraser', Eraser], ['fill', 'Fill', PaintBucket], ['rect', 'Rectangle', Square], ['pick', 'Pick tile', Pipette]];

function sourceOf(map, assets, library) {
  if (!map) return null;
  if (map.tilesetAssetId) return assets.find(asset => asset.id === map.tilesetAssetId) || null;
  return library.find(item => item.texture === map.texture) || null;
}

export function Tiles({doc, scene, store, assetUrls, art, onSession}) {
  const map = scene.tilemap;
  const [tool, setTool] = useState('pencil');
  const [painting, setPainting] = useState(true);
  const [index, setIndex] = useState(1);
  const [layerId, setLayerId] = useState(map?.layers[0]?.id || '');
  const [creating, setCreating] = useState(false);
  const [sheet, setSheet] = useState(null);
  const session = useRef({});
  const source = sourceOf(map, doc.assets, art);
  const imageUrl = source ? (assetUrls[source.id] || textureUrl(source.texture)) : '';
  useEffect(() => { if (map && !map.layers.some(layer => layer.id === layerId)) setLayerId(map.layers[0].id); }, [map, layerId]);
  useEffect(() => {
    if (!imageUrl) { setSheet(null); return; }
    const img = new Image();
    let stale = false;
    img.onload = () => { if (!stale) setSheet({width: img.naturalWidth, height: img.naturalHeight}); };
    img.src = imageUrl;
    return () => { stale = true; };
  }, [imageUrl]);
  session.current = {
    tool, index, layerId,
    onPaint: cells => store.getState().paintTiles(layerId, cells),
    onFill: cell => {
      const layer = map?.layers.find(item => item.id === layerId);
      if (layer) store.getState().paintTiles(layerId, floodCells(map, layer, cell.x, cell.y, tool === 'eraser' ? 0 : index));
    },
    onPick: cell => {
      if (!map || cell.x<0 || cell.y<0 || cell.x>=map.columns || cell.y>=map.rows) return;
      const offset=cell.y * map.columns + cell.x;
      const layer = [...map.layers].reverse().find(item => item.visible !== false && item.data[offset]);
      const tile = layer?.data[offset] | 0;
      if (tile) setIndex(tile);
    }
  };
  useEffect(() => {
    if (!map || !painting) { onSession(null); return; }
    onSession({get: () => session.current});
    return () => onSession(null);
  }, [map, painting, onSession]);
  const edit = (fn, label) => store.getState().commit((_, current) => fn(current.tilemap), label);
  const grid = map && sheet ? tilesetGrid(sheet.width, sheet.height, map.tileWidth, map.tileHeight, map.margin, map.spacing) : {count: 0, columns: 1};
  const layer = map?.layers.find(item => item.id === layerId);
  const layerIndex = map?.layers.findIndex(item => item.id === layerId) ?? -1;
  function moveLayer(delta) {
    const next = layerIndex + delta;
    if (layerIndex < 0 || next < 0 || next >= map.layers.length) return;
    edit(tilemap => { const [moved] = tilemap.layers.splice(layerIndex, 1); tilemap.layers.splice(next, 0, moved); }, 'Reordered tile layers');
  }
  if (!map) return <div className="gf-tiles"><div className="gf-empty"><Grid3x3 size={22}/><strong>No tilemap in this scene</strong><span>Paint terrain from a tileset. One stroke becomes one undo step.</span><button className="gf-import" onClick={() => setCreating(true)}>Create tilemap</button></div>{creating && <CreateTilemap doc={doc} art={art} scene={scene} assetUrls={assetUrls} onClose={() => setCreating(false)} onCreate={value => { store.getState().commit((_, current) => { current.tilemap = value; }, 'Created tilemap'); setLayerId(value.layers[0].id); }}/>}</div>;
  return <div className="gf-tiles">
    <div className="gf-dockbar">
      <Tool label={painting?'Pause tile painting (select objects)':'Resume tile painting'} icon={Paintbrush} active={painting} onClick={() => setPainting(p => !p)}/>
      <span className="gf-tiletools">{paintTools.map(([id, label, Icon]) => <Tool key={id} label={label} icon={Icon} active={painting && tool === id} onClick={() => { setTool(id); setPainting(true); }}/>)}</span>
      <select aria-label="Tile layer" value={layerId} onChange={e => setLayerId(e.target.value)}>{map.layers.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <label className="gf-inlinecheck"><input type="checkbox" checked={layer?.visible !== false} onChange={e => edit(tilemap => { tilemap.layers.find(item => item.id === layerId).visible = e.target.checked; }, 'Changed tile layer')}/><span>Visible</span></label>
      <label className="gf-inlinecheck"><input type="checkbox" checked={!!layer?.collide} onChange={e => edit(tilemap => { tilemap.layers.find(item => item.id === layerId).collide = e.target.checked; }, 'Changed tile collision')}/><span>Collide</span></label>
      <label className="gf-inlinecheck"><input type="checkbox" checked={map.solid.includes(index)} onChange={e => edit(tilemap => { tilemap.solid = e.target.checked ? [...new Set([...tilemap.solid, index])] : tilemap.solid.filter(tile => tile !== index); }, 'Changed solid tiles')}/><span>Solid tile</span></label>
      <div className="gf-spacer"/>
      <Tool label="Move layer down" icon={ArrowDown} disabled={layerIndex <= 0} onClick={() => moveLayer(-1)}/>
      <Tool label="Move layer up" icon={ArrowUp} disabled={layerIndex < 0 || layerIndex >= map.layers.length - 1} onClick={() => moveLayer(1)}/>
      <Tool label="Add layer" icon={Plus} disabled={map.layers.length >= tilemapLimits.layers} onClick={() => {
        const id=crypto.randomUUID();
        edit(tilemap => tilemap.layers.push({id, name: 'Layer ' + (tilemap.layers.length + 1), visible: true, collide: false, data: Array(tilemap.columns * tilemap.rows).fill(0)}), 'Added tile layer');
        setLayerId(id);
      }}/>
      <Tool label="Delete layer" icon={Trash2} disabled={map.layers.length < 2} onClick={() => edit(tilemap => { tilemap.layers = tilemap.layers.filter(item => item.id !== layerId); }, 'Deleted tile layer')}/>
      <button onClick={() => store.getState().commit((_, current) => { delete current.tilemap; }, 'Removed tilemap')}>Remove</button>
    </div>
    <div className="gf-tilebody">
      <div className="gf-tilesize">
        <Field label="Layer name"><input aria-label="Layer name" value={layer?.name || ''} onChange={e => edit(tilemap => { tilemap.layers.find(item => item.id === layerId).name = e.target.value.slice(0, 80) || 'Layer'; }, 'Renamed tile layer')}/></Field>
        <div className="gf-pair"><NumberField label="Columns" value={map.columns} min={1} max={tilemapLimits.columns} onChange={columns => edit(tilemap => Object.assign(tilemap, resizeTilemap(tilemap, columns, tilemap.rows)), 'Resized tilemap')}/><NumberField label="Rows" value={map.rows} min={1} max={tilemapLimits.rows} onChange={rows => edit(tilemap => Object.assign(tilemap, resizeTilemap(tilemap, tilemap.columns, rows)), 'Resized tilemap')}/></div>
        <div className="gf-pair"><NumberField label="Tile width" value={map.tileWidth} min={4} max={tilemapLimits.tile} onChange={tileWidth => edit(tilemap => { tilemap.tileWidth = tileWidth; }, 'Changed tile size')}/><NumberField label="Tile height" value={map.tileHeight} min={4} max={tilemapLimits.tile} onChange={tileHeight => edit(tilemap => { tilemap.tileHeight = tileHeight; }, 'Changed tile size')}/></div>
        <small>{map.tileWidth}×{map.tileHeight}px · tile {index}{map.solid.includes(index) ? ' · solid' : ''}</small>
      </div>
      <div className="gf-tileset" role="listbox" aria-label="Tileset">
        {Array.from({length: grid.count}, (_, i) => {
          const tile = i + 1;
          const column = i % grid.columns, row = Math.floor(i / grid.columns);
          const backgroundSize = sheet ? (sheet.width * 32 / map.tileWidth) + 'px ' + (sheet.height * 32 / map.tileHeight) + 'px' : undefined;
          const backgroundPosition = (-(map.margin + column * (map.tileWidth + map.spacing)) * 32 / map.tileWidth) + 'px ' + (-(map.margin + row * (map.tileHeight + map.spacing)) * 32 / map.tileHeight) + 'px';
          return <button key={tile} type="button" role="option" aria-selected={index === tile} aria-label={'Tile ' + tile} className={(index === tile ? 'is-active ' : '') + (map.solid.includes(tile) ? 'is-solid' : '')} style={{backgroundImage: imageUrl ? 'url("' + imageUrl + '")' : undefined, backgroundSize, backgroundPosition}} onClick={() => { setIndex(tile); if (tool === 'pick') setTool('pencil'); }}/>;
        })}
        {grid.count === 0 && <div className="gf-empty">The tileset is smaller than one tile. Choose a larger image or a smaller tile size.</div>}
      </div>
    </div>
  </div>;
}

function CreateTilemap({doc, art, scene, assetUrls, onClose, onCreate}) {
  const images = doc.assets.filter(asset => asset.mime?.startsWith('image/'));
  const [choice, setChoice] = useState(images[0]?.id || art.find(item=>item.texture==='ground')?.texture || art[0]?.texture || '');
  const [tileWidth, setTileWidth] = useState(32);
  const [tileHeight, setTileHeight] = useState(32);
  const [columns, setColumns] = useState(Math.min(tilemapLimits.columns, Math.max(8, Math.round((scene.width || doc.width) / 32))));
  const [rows, setRows] = useState(Math.min(tilemapLimits.rows, Math.max(6, Math.round((scene.height || doc.height) / 32))));
  const [margin, setMargin] = useState(0);
  const [spacing, setSpacing] = useState(0);
  const [sheet, setSheet] = useState(null);
  const asset = images.find(item => item.id === choice);
  const imageUrl = asset ? assetUrls[asset.id] || '' : textureUrl(choice);
  const sceneWidth = scene.width || doc.width, sceneHeight = scene.height || doc.height;
  useEffect(() => {
    setColumns(Math.min(tilemapLimits.columns, Math.max(1, Math.ceil(sceneWidth / tileWidth))));
    setRows(Math.min(tilemapLimits.rows, Math.max(1, Math.ceil(sceneHeight / tileHeight))));
  }, [tileWidth, tileHeight, sceneWidth, sceneHeight]);
  useEffect(() => {
    if (!imageUrl) { setSheet(null); return; }
    const img = new Image();
    let stale = false;
    img.onload = () => {
      if (stale) return;
      setSheet({width: img.naturalWidth, height: img.naturalHeight});
      setTileWidth(value => Math.max(4, Math.min(value, img.naturalWidth)));
      setTileHeight(value => Math.max(4, Math.min(value, img.naturalHeight)));
    };
    img.src = imageUrl;
    return () => { stale = true; };
  }, [imageUrl]);
  const grid = sheet ? tilesetGrid(sheet.width, sheet.height, tileWidth, tileHeight, margin, spacing) : null;
  return <Dialog title="Create tilemap" onClose={onClose}><form onSubmit={e => {
    e.preventDefault();
    const asset = images.find(item => item.id === choice);
    onCreate(createTilemap({tileWidth, tileHeight, columns, rows, margin, spacing, tilesetAssetId: asset?.id || null, texture: asset ? null : choice}));
    onClose();
  }}>
    <Field label="Tileset"><select aria-label="Tileset" value={choice} onChange={e => setChoice(e.target.value)} required>{images.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}{art.map(item => <option key={item.texture} value={item.texture}>{item.name} · library</option>)}</select></Field>
    <div className="gf-pair"><NumberField label="Tile width" value={tileWidth} min={4} max={tilemapLimits.tile} onChange={setTileWidth}/><NumberField label="Tile height" value={tileHeight} min={4} max={tilemapLimits.tile} onChange={setTileHeight}/></div>
    <div className="gf-pair"><NumberField label="Map columns" value={columns} min={1} max={tilemapLimits.columns} onChange={setColumns}/><NumberField label="Map rows" value={rows} min={1} max={tilemapLimits.rows} onChange={setRows}/></div>
    <div className="gf-pair"><NumberField label="Margin" value={margin} min={0} max={128} onChange={setMargin}/><NumberField label="Spacing" value={spacing} min={0} max={128} onChange={setSpacing}/></div>
    <p>{grid ? grid.count + ' tiles in this sheet.' : 'Checking the tileset size.'}</p>
    <footer><button type="button" onClick={onClose}>Cancel</button><button className="gf-primary" disabled={!grid?.count}>Create tilemap</button></footer>
  </form></Dialog>;
}
