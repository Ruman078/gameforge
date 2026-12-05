import JSZip from 'jszip';
import prefabInstanceSource from '../../../shared/prefab-instances.js?raw';
import runtimeSource from './runtime.js?raw';
import eventsSource from './events.js?raw';
import hudSource from './hud.js?raw';
import effectsSource from '../../../shared/effects.js?raw';
import scriptHostSource from './script-host.js?raw';
import phaserLicense from 'phaser/LICENSE.md?raw';
import { phaserUrl, mediaMap } from './media.js';
import { assetPath, readProjectArchive } from './archive.js';
import { usedMedia } from './runtime.js';

export const importProject=readProjectArchive;
const filename=name=>String(name||'GameForge').replace(/[^\p{L}\p{N}_ -]/gu,'').trim().slice(0,80)||'GameForge';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
async function read(url) {
  if(!url)throw new Error('An asset is unavailable. Reopen the project and retry.');
  const response=await fetch(url,{credentials:'omit'});
  if(!response.ok)throw new Error('An export file could not be loaded ('+response.status+').');
  return response.arrayBuffer();
}
function save(blob,name) {
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function portable(project) {
  const doc=structuredClone(project);for(const k of ['user','userId','ownerId','accessToken','refreshToken','id','revision','updatedAt','createdAt'])delete doc[k];
  return doc;
}
async function addAssets(zip,project,assetUrls,filter) {
  const urls=Object.create(null);
  for(const asset of project.assets||[]) {
    if(filter&&!filter.has(asset.id))continue;
    const key=assetPath(asset);zip.file(key,await read(assetUrls[asset.id]));urls[asset.id]='./'+key;
  }
  return urls;
}
export async function exportProject(project,assetUrls={},options={}) {
  const zip=new JSZip(),doc=portable(project);zip.file('manifest.json',JSON.stringify({format:'gameforge',version:1,document:doc}));
  await addAssets(zip,doc,assetUrls);
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});if(options.download!==false)save(blob,filename(doc.name)+'.gameforge');return blob;
}
export async function exportGame(project,assetUrls={},options={}) {
  const doc=portable(project),zip=new JSZip();const used=usedMedia(doc);
  const urls=await addAssets(zip,doc,assetUrls,used.assets),source=mediaMap(doc,assetUrls);
  for(const t of used.textures){
    if(!source['texture:'+t])throw new Error('Unknown built-in texture: '+t);
    const key='assets/builtin/'+t+'.png';zip.file(key,await read(source['texture:'+t]));urls['texture:'+t]='./'+key;
  }
  zip.file('runtime/phaser.min.js',await read(phaserUrl));zip.file('runtime/runtime.js',runtimeSource.replace('../../../shared/prefab-instances.js','./prefab-instances.js'));zip.file('runtime/prefab-instances.js',prefabInstanceSource);zip.file('runtime/events.js',eventsSource);zip.file('runtime/hud.js',hudSource);
  zip.file('runtime/script-host.js',scriptHostSource);
  zip.file('runtime/effects.js',effectsSource);
  zip.file('data/project.json',JSON.stringify(doc));zip.file('data/media.json',JSON.stringify(urls));
  const bg=/^#[0-9a-fA-F]{6}$/.test(doc.background||'')?doc.background:'#181622';
  zip.file('index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+escape(doc.name)+'</title><style>html,body,#game{margin:0;width:100%;height:100%;overflow:hidden;background:'+bg+'}canvas{display:block;image-rendering:pixelated}button#full{position:fixed;right:12px;bottom:12px;z-index:1;background:#212131;color:#fff;border:1px solid #63627b;border-radius:4px;padding:6px 10px;cursor:pointer}button#full:fullscreen{display:none}</style><main id="game"></main><button id="full" aria-label="Toggle fullscreen">Fullscreen</button><script src="./runtime/phaser.min.js"></script><script type="module" src="./game.js"></script></html>');
  zip.file('game.js',[
    "import { createRuntime } from './runtime/runtime.js';",
    "const [project, media] = await Promise.all(['data/project.json', 'data/media.json'].map(async path => (await fetch(path)).json()));",
    "const parent = document.querySelector('#game');",
    "const runtime = createRuntime(window.Phaser, parent, project, media);",
    "document.querySelector('#full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();",
    "window.addEventListener('pagehide', () => runtime.destroy(), {once:true});",
  ].join('\n'));
  zip.file('LICENSES.txt',phaserLicense+'\n\nGameForge original starter artwork is provided for use, modification and redistribution in your games. Uploaded assets remain subject to their owners’ licenses.');
  zip.file('README.txt','Extract the archive and serve this folder with a static HTTP server. For example, run npx serve . and open the printed URL. ES modules and asset fetches require HTTP(S). The game runs locally without a GameForge account or backend.');
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}});
  if(options.download!==false)save(blob,filename(doc.name)+'-game.zip');return blob;
}

