import { randomUUID } from 'node:crypto';
import { conflict, invalid, missing } from '../domain/errors.js';
import { remapDocument, validateDocument } from '../domain/project.js';
import { transaction } from './database.js';

const summary = `id, metadata->>'name' AS name, metadata->>'description' AS description,
  metadata->>'gameType' AS "gameType", metadata->>'template' AS template,
  metadata->>'thumbnail' AS thumbnail, created_at AS "createdAt", updated_at AS "updatedAt", revision,
  EXISTS(SELECT 1 FROM published_games WHERE project_id=projects.id) AS "isPublished"`;
const stamp = 'id, revision, updated_at AS "updatedAt",created_at AS "createdAt"';

export async function owned(client, owner, id, lock=false) {
  const row = (await client.query('SELECT *, '+stamp+' FROM projects WHERE id=$1 AND user_id=$2'+(lock?' FOR UPDATE':''),[id,owner])).rows[0];
  if (!row) throw missing();
  return row;
}

async function reconstruct(client, project) {
  // Aggregate each child collection separately to avoid a many-to-many join.
  const sql = `SELECT s.settings || jsonb_build_object('id',s.id,
    'objects', COALESCE((SELECT jsonb_agg(o.components ORDER BY o.position) FROM game_objects o WHERE o.project_id=s.project_id AND o.scene_id=s.id),'[]'),
    'events', COALESCE((SELECT jsonb_agg(e.definition ORDER BY e.position) FROM events e WHERE e.project_id=s.project_id AND e.scene_id=s.id),'[]')) AS scene
    FROM scenes s WHERE s.project_id=$1 ORDER BY s.position`;
  const scenes=(await client.query(sql,[project.id])).rows.map(row=>row.scene);
  return {...project.metadata,id:project.id,startupSceneId:project.startup_scene_id,scenes};
}

function metadata(document) {
  const {id,scenes,startupSceneId,...top}=document;
  return top;
}
function envelope(row, document) {
  return {id:row.id,revision:row.revision,updatedAt:row.updatedAt,createdAt:row.createdAt,document:{...document,id:row.id}};
}
async function writeScenes(client,id,scenes) {
  const rows=[], objects=[], rules=[];
  for (const [position,scene] of scenes.entries()) {
    const {objects:items,events,...settings}=scene;
    rows.push({id:scene.id,position,settings});
    for (const [i,o] of items.entries()) objects.push({scene:scene.id,id:o.id,parent:o.parentId || null,position:i,components:o});
    for (const [i,event] of events.entries()) rules.push({scene:scene.id,position:i,definition:event});
  }
  await client.query('INSERT INTO scenes SELECT $1,id,position,settings FROM jsonb_to_recordset($2::jsonb) AS r(id text,position int,settings jsonb)',[id,JSON.stringify(rows)]);
  if (objects.length) await client.query('INSERT INTO game_objects SELECT $1,scene,id,parent,position,components FROM jsonb_to_recordset($2::jsonb) AS r(scene text,id text,parent text,position int,components jsonb)',[id,JSON.stringify(objects)]);
  if (rules.length) await client.query('INSERT INTO events SELECT $1,scene,position,definition FROM jsonb_to_recordset($2::jsonb) AS r(scene text,position int,definition jsonb)',[id,JSON.stringify(rules)]);
}

function assetRefs(doc) {
  const refs=new Set();
  function visit(data) {
    if (!data || typeof data!=='object') return;
    for (const [k,v] of Object.entries(data)) {
      if (['assetId','tilesetAssetId','audioAssetId'].includes(k) && v) refs.add(v);
      else if (typeof v==='object') visit(v);
    }
  }
  visit(doc);
  for (const a of doc.assets) if (a.id && !a.builtin && !a.builtIn) refs.add(a.id);
  return refs;
}
async function validateAssets(client, id, doc) {
  const refs=assetRefs(doc);
  if (!refs.size) return;
  const valid=new Set((await client.query('SELECT id FROM assets WHERE project_id=$1',[id])).rows.map(x=>x.id));
  if ([...refs].some(ref=>!valid.has(ref))) throw invalid('An asset reference does not belong to this project.');
}
async function insert(client,owner,id,doc) {
  const row=(await client.query('INSERT INTO projects(id,user_id,metadata,startup_scene_id) VALUES($1,$2,$3,$4) RETURNING '+stamp,[id,owner,metadata(doc),doc.startupSceneId])).rows[0];
  await writeScenes(client,id,doc.scenes);
  return envelope(row,doc);
}
async function update(client,id,doc) {
  await validateAssets(client,id,doc);
  await client.query('DELETE FROM scenes WHERE project_id=$1',[id]);
  await writeScenes(client,id,doc.scenes);
  const row=(await client.query('UPDATE projects SET metadata=$2,startup_scene_id=$3,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING '+stamp,[id,metadata(doc),doc.startupSceneId])).rows[0];
  return envelope(row,doc);
}
async function saveSnapshot(client,row,name,document) {
  const saved=(await client.query('INSERT INTO project_versions(project_id,name,revision,document) VALUES($1,$2,$3,$4) RETURNING id,name,revision,created_at AS "createdAt"',[row.id,name,row.revision,document])).rows[0];
  await client.query('DELETE FROM project_versions WHERE id IN (SELECT id FROM project_versions WHERE project_id=$1 ORDER BY created_at DESC,id DESC OFFSET 30)',[row.id]);
  return saved;
}
function allocateIds(item,mapping) {
  if (!item || typeof item !== 'object') return;
  if (typeof item.id === 'string' && !mapping.has(item.id)) mapping.set(item.id,randomUUID());
  for (const v of Object.values(item)) if (typeof v === 'object') allocateIds(v,mapping);
}
export class Projects {
  constructor(pool) {this.pool=pool;}
  async list(owner,limit,offset) {
    return (await this.pool.query('SELECT '+summary+' FROM projects WHERE user_id=$1 ORDER BY updated_at DESC,id LIMIT $2 OFFSET $3',[owner,limit,offset])).rows;
  }
  async get(owner,id) {
    return transaction(this.pool, async client => {
      const row=await owned(client,owner,id);
      return envelope(row,await reconstruct(client,row));
    },true);
  }
  async create(owner,input) {
    const doc=validateDocument(input);
    if (assetRefs(doc).size) throw invalid('Upload project assets before referencing them.');
    return transaction(this.pool,client=>insert(client,owner,randomUUID(),doc));
  }
  async import(owner,input,files) {
    const doc=validateDocument(input), registry=new Map(files.map(f=>[f.originalId,f]));
    if (input.formatVersion !== 1) throw invalid('Unsupported GameForge format version.');
    if (registry.size !== files.length) throw invalid('An asset file was included more than once.');
    const refs=assetRefs(doc);
    if (refs.size!==registry.size || [...refs].some(id=>!registry.has(id))) throw invalid('The package asset manifest and uploaded files must match.');
    const ids=new Map();
    allocateIds(doc,ids);
    const id=randomUUID();
    if(doc.id) ids.set(doc.id,id);
    for(const f of files) if(!ids.has(f.originalId)) ids.set(f.originalId,randomUUID());
    const next=remapDocument(doc,ids);
    next.assets=doc.assets.map(a=>{
      const f=registry.get(a.id);
      return f ? {...remapDocument(a,ids),id:ids.get(a.id),name:f.name,mime:f.mime,size:f.size,hash:f.hash,width:f.width,height:f.height} : a;
    });
    // Portable packages must opt into scripts again after inspection.
    for(const script of next.scripts || []) script.enabled=false;
    return transaction(this.pool,async client=>{
      const saved=await insert(client,owner,id,next);
      for(const f of files) {
        await client.query('INSERT INTO assets(id,project_id,name,mime_type,byte_size,file_data,content_hash,width,height) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          [ids.get(f.originalId),id,f.name,f.mime,f.size,f.bytes,f.hash,f.width,f.height]);
      }
      await validateAssets(client,id,next);
      return saved;
    });
  }
  async save(owner,id,revision,input) {
    const doc=validateDocument(input);
    return transaction(this.pool,async client=>{
      const row=await owned(client,owner,id,true);
      if (row.revision!==revision) throw conflict();
      return update(client,id,doc);
    });
  }
  async rename(owner,id,revision,name) {
    return this.edit(owner,id,revision,doc=>{doc.name=name;});
  }
  async edit(owner,id,revision,mutate) {
    return transaction(this.pool,async client=>{
      const row=await owned(client,owner,id,true);
      if (row.revision!==revision) throw conflict();
      const doc=await reconstruct(client,row);
      mutate(doc);
      return update(client,id,validateDocument(doc));
    });
  }
  async remove(owner,id) {
    const row=await this.pool.query('DELETE FROM projects WHERE id=$1 AND user_id=$2',[id,owner]);
    if (!row.rowCount) throw missing();
  }
  async duplicate(owner,source,name) {
    return transaction(this.pool,async client=>{
      const row=await owned(client,owner,source,true);
      const doc=await reconstruct(client,row), destination=randomUUID();
      const ids=new Map([[source,destination]]);
      const assetIds=(await client.query('SELECT id FROM assets WHERE project_id=$1',[source])).rows;
      for (const a of assetIds) ids.set(a.id,randomUUID());
      allocateIds(doc,ids);
      const copy=remapDocument(doc,ids);
      copy.name=name || (doc.name.slice(0,115)+' copy');
      const saved=await insert(client,owner,destination,validateDocument(copy));
      for (const {id} of assetIds) {
        await client.query('INSERT INTO assets(id,project_id,name,mime_type,byte_size,file_data,content_hash,width,height) SELECT $3,$2,name,mime_type,byte_size,file_data,content_hash,width,height FROM assets WHERE id=$1',[id,destination,ids.get(id)]);
      }
      return saved;
    });
  }
  async versions(owner,id) {
    return transaction(this.pool,async client=>{
      await owned(client,owner,id);
      return (await client.query('SELECT id,name,revision,created_at AS "createdAt" FROM project_versions WHERE project_id=$1 ORDER BY created_at DESC',[id])).rows;
    },true);
  }
  async snapshot(owner,id,name) {
    return transaction(this.pool,async client=>{
      const row=await owned(client,owner,id,true);
      return saveSnapshot(client,row,name,await reconstruct(client,row));
    });
  }
  async restore(owner,id,version,revision) {
    return transaction(this.pool,async client=>{
      const row=await owned(client,owner,id,true);
      if (row.revision!==revision) throw conflict();
      const snapshot=(await client.query('SELECT document FROM project_versions WHERE id=$1 AND project_id=$2',[version,id])).rows[0];
      if (!snapshot) throw missing();
      await saveSnapshot(client,row,'Before restore',await reconstruct(client,row));
      return update(client,id,validateDocument(snapshot.document));
    });
  }
  async deleteVersion(owner,id,version) {
    return transaction(this.pool,async client=>{
      await owned(client,owner,id,true);
      if (!(await client.query('DELETE FROM project_versions WHERE id=$1 AND project_id=$2',[version,id])).rowCount) throw missing();
    });
  }
}
