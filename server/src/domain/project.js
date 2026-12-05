import { validatePrefabs } from '../../../shared/prefab-validation.js';
import { z } from 'zod';
import { invalid } from './errors.js';
import { validateSceneEffects } from '../../../shared/effects.js';

const key = z.string().min(1).max(160);
const dict = z.record(z.unknown());
const asset = z.object({id:key,name:z.string().min(1).max(180)}).passthrough();
const script = z.object({
  id:key,name:z.string().min(1).max(160),code:z.string().max(128000),
  enabled:z.boolean().default(false)
}).passthrough();
const object = z.object({
  id: key, name: z.string().min(1).max(160), type: key,
  x: z.number().finite().optional(), y: z.number().finite().optional(),
  width: z.number().finite().min(0).max(100000).optional(),
  height: z.number().finite().min(0).max(100000).optional()
}).passthrough();
const scene = z.object({
  id: key, name: z.string().min(1).max(160), objects: z.array(object).max(4000),
  events: z.array(dict).max(1000).default([])
}).passthrough();
const project = z.object({
  formatVersion:z.literal(1).default(1),
  name: z.string().trim().min(1).max(120), description: z.string().max(4000).optional(),
  startupSceneId: key, scenes: z.array(scene).min(1).max(128),
  width: z.number().int().positive().max(16384), height: z.number().int().positive().max(16384),
  assets: z.array(asset).max(2000).default([]), scripts:z.array(script).max(128).default([]),
  animations:z.array(dict).max(1000).default([]), variables:dict.default({})
}).passthrough();

export function validateDocument(input) {
  const doc = project.parse(input);
  const scenes = new Set(doc.scenes.map(s => s.id));
  if (scenes.size !== doc.scenes.length || !scenes.has(doc.startupSceneId)) throw invalid('Scene IDs must be unique and the startup scene must exist.');
  const ids = new Set();
  const assets=new Set(doc.assets.map(asset=>asset.id));
  if(assets.size!==doc.assets.length) throw invalid('Asset manifest IDs must be unique.');
  const scriptIds=new Set(doc.scripts.map(script=>script.id));
  if(scriptIds.size!==doc.scripts.length) throw invalid('Script IDs must be unique.');
  for (const s of doc.scenes) {
    try {validateSceneEffects(s);} catch(error) {throw invalid(error.message);}
    assertTilemap(s.tilemap);
    const parents = new Map(s.objects.map(o => [o.id,o.parentId || null]));
    if (parents.size !== s.objects.length) throw invalid('Duplicate object ID.');
    const done = new Set();
    for (const obj of s.objects) {
      if(obj.assetId && !assets.has(obj.assetId)) throw invalid('Object asset is missing from the asset manifest.');
      if(obj.scriptId && !scriptIds.has(obj.scriptId)) throw invalid('The attached script does not exist in the project.');
      if (ids.has(obj.id)) throw invalid('Object IDs must be unique within the project.');
      ids.add(obj.id);
      const path = new Set();
      let current = obj.id;
      while (current && !done.has(current)) {
        if (!parents.has(current) || path.has(current)) throw invalid('Invalid object parent or circular hierarchy.');
        path.add(current);
        current = parents.get(current);
      }
      for (const id of path) done.add(id);
    }
  }
  try { validatePrefabs(doc); } catch(error) { throw invalid(error.message); }
  return doc;
}

function assertTilemap(map) {
  if (map == null) return;
  if (typeof map !== 'object' || !Array.isArray(map.layers)) throw invalid('Tilemap is invalid.');
  const {columns, rows} = map;
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns > 128 || rows > 96) throw invalid('Tilemap dimensions are out of range.');
  if (!Number.isInteger(map.tileWidth) || !Number.isInteger(map.tileHeight) || map.tileWidth < 4 || map.tileHeight < 4 || map.tileWidth > 256 || map.tileHeight > 256) throw invalid('Tile size is out of range.');
  if (map.layers.length < 1 || map.layers.length > 6) throw invalid('Tilemap layer count is out of range.');
  const size = columns * rows, ids = new Set();
  for (const layer of map.layers) {
    if (!layer || typeof layer.id !== 'string' || ids.has(layer.id)) throw invalid('Tilemap layers need unique ids.');
    ids.add(layer.id);
    if (!Array.isArray(layer.data) || layer.data.length !== size) throw invalid('Tilemap layer data does not match the map size.');
    if (layer.data.some(n => !Number.isInteger(n) || n < 0 || n > 4096)) throw invalid('Tilemap contains an invalid tile index.');
  }
  if (map.solid != null && (!Array.isArray(map.solid) || map.solid.length > 512 || map.solid.some(n => !Number.isInteger(n) || n < 1 || n > 4096))) throw invalid('Tilemap collision list is invalid.');
}

// Remap entity identifiers and references, leaving human-authored text untouched.
export function remapDocument(doc, mapping) {
  const literalKeys = new Set(['name','text','description','tag','type','key','color','background','code','source','label']);
  function walk(value, field) {
    if (typeof value === 'string') return literalKeys.has(field) ? value : mapping.get(value) ?? value;
    if (Array.isArray(value)) return value.map(item => walk(item,field));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v]) => [k,walk(v,k)]));
    return value;
  }
  return walk(doc, '');
}

