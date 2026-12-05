import {validatePrefabs} from '../../../shared/prefab-validation.js';
import {validateSceneEffects} from '../../../shared/effects.js';
import JSZip from 'jszip';
import { remapIdentifiers } from '../../../shared/game.js';

const MiB=1024*1024, maxArchive=64*MiB, maxAsset=10*MiB, maxJson=4*MiB, maxEntries=196;
export const mediaExtensions={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','audio/mpeg':'mp3','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav'};
function requireIt(ok, message){if(!ok)throw new Error(message);}
const safeId=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
function preflight(bytes){
  const v=new DataView(bytes); let e=-1;
  for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65557);i--){if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===v.byteLength){e=i;break;}}
  requireIt(e>=0,'The file is not a complete GameForge archive.');
  const count=v.getUint16(e+10,true),size=v.getUint32(e+12,true);let pos=v.getUint32(e+16,true),total=0;
  requireIt(count>0&&count<=maxEntries&&pos+size===e&&v.getUint16(e+4,true)===0&&v.getUint16(e+6,true)===0,'Unsupported archive directory.');
  const entries=new Map();
  for(let i=0;i<count;i++) {
    requireIt(pos+46<=e&&v.getUint32(pos,true)===0x02014b50,'Damaged archive directory.');
    const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),len=v.getUint16(pos+28,true),inflated=v.getUint32(pos+24,true);
    requireIt(!(flags&1)&&(method===0||method===8)&&len<=190&&pos+46+len<=e,'Unsupported archive entry.');
    const name=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes,pos+46,len));
    requireIt(/^(manifest\.json|assets\/|assets\/[a-zA-Z0-9_-]{1,100}\.[a-z0-9]{2,5})$/.test(name)&&!entries.has(name),'Unexpected or duplicate archive path.');
    total+=inflated;requireIt(total<=maxArchive&&inflated<=(name==='manifest.json'?maxJson:maxAsset),'Archive expands beyond its size limit.');
    entries.set(name,inflated);pos+=46+len+v.getUint16(pos+30,true)+v.getUint16(pos+32,true);
  }
  requireIt(pos===e&&entries.has('manifest.json'),'Missing project manifest.');return entries;
}
async function boundedRead(entry,max) {
  const chunks=[];let length=0;
  return new Promise((resolve,reject)=>{
    const stream=entry.internalStream('uint8array');
    stream.on('data',chunk=>{length+=chunk.length;if(length>max){stream.pause();reject(new Error('Archive content exceeded the declared size.'));return;}chunks.push(chunk);});
    stream.on('error',reject);
    stream.on('end',()=>{if(length!==max){reject(new Error('Archive size mismatch.'));return;}let offset=0;const result=new Uint8Array(length);for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}resolve(result);});stream.resume();
  });
}
function validateDocument(d) {
  requireIt(d&&typeof d.name==='string'&&d.name.length<=160&&Array.isArray(d.scenes)&&d.scenes.length>=1&&d.scenes.length<=100,'Invalid project header.');
  requireIt(Number.isInteger(d.width)&&Number.isInteger(d.height)&&d.width>0&&d.height>0&&d.width<=8192&&d.height<=8192,'Invalid project resolution.');
  const ids=new Set();
  const add=id=>{requireIt(safeId(id)&&!ids.has(id),'Invalid or duplicate entity identifier.');ids.add(id);};
  const scenes=new Set(d.scenes.map(s=>s.id));requireIt(scenes.has(d.startupSceneId),'Unknown startup scene.');
  for(const s of d.scenes){
    add(s.id);requireIt(Array.isArray(s.objects)&&s.objects.length<=5000&&Array.isArray(s.events)&&s.events.length<=1000,'Invalid scene content.');
    validateSceneEffects(s);
    for(const o of s.objects){add(o.id);requireIt(typeof o.type==='string'&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&Number.isFinite(o.width)&&Number.isFinite(o.height),'Invalid game object.');}
    for(const r of s.events){add(r.id);requireIt(typeof r.trigger?.type==='string'&&Array.isArray(r.actions)&&Array.isArray(r.conditions),'Invalid event rule.');}
  }
  requireIt(Array.isArray(d.assets)&&d.assets.length<=maxEntries-2,'Invalid assets.');
  for(const a of d.assets){add(a.id);requireIt(typeof a.name==='string'&&Object.hasOwn(mediaExtensions,a.mime),'Unsupported asset type.');}
}
export function assetPath(asset) {
  requireIt(safeId(asset.id)&&Object.hasOwn(mediaExtensions,asset.mime),'Unsupported project asset.');
  return 'assets/'+asset.id+'.'+mediaExtensions[asset.mime];
}
export async function readProjectArchive(file) {
  requireIt(file.size<=maxArchive && file.size>0,'Choose a project archive smaller than 64 MiB.');
  const bytes=await file.arrayBuffer(),entries=preflight(bytes),zip=await JSZip.loadAsync(bytes);
  const manifest=JSON.parse(new TextDecoder().decode(await boundedRead(zip.file('manifest.json'),entries.get('manifest.json'))));
  requireIt(manifest.format==='gameforge'&&manifest.version===1,'Unsupported GameForge project version.');
  validateDocument(manifest.document);
  validatePrefabs(manifest.document);
  const {document,ids}=remapIdentifiers(manifest.document),files=[];
  for(const script of document.scripts||[])script.enabled=false;
  const expected=new Set(['manifest.json','assets/']);
  for(const asset of manifest.document.assets) {
    const key=assetPath(asset);expected.add(key);
    requireIt(entries.has(key),'An asset is missing from the archive.');
    const bytes=await boundedRead(zip.file(key),entries.get(key));
    files.push({assetId:ids.get(asset.id),file:new File([bytes],asset.name,{type:asset.mime})});
  }
  for(const key of entries.keys())requireIt(expected.has(key),'Archive contains unreferenced data.');
  return {document,files};
}

