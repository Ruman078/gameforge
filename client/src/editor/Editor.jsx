import React,{lazy,Suspense,useCallback,useEffect,useRef,useState} from 'react';
import {useStore} from 'zustand';
import {ArrowLeft,Box,Check,CheckCheck,ChevronRight,Clapperboard,Code2,Copy,Download,Eye,FileBox,Film,Folder,Gamepad2,Grid2X2,Grid3x3,Hand,Keyboard,Layers,LayoutPanelLeft,LoaderCircle,Magnet,Maximize2,Menu as MenuIcon,MousePointer2,Move,PanelLeft,PanelRight,Play,Plus,Redo2,RotateCw,Save,Scale,ScanLine,Search,Shapes,SlidersHorizontal,Square,Terminal,Undo2,Upload,Workflow,X,ZoomIn} from 'lucide-react';
import {createEditorStore,activeScene} from './store.js';
import {Dialog,Field,Menu,NumberField,Prompt,Tool} from './controls.jsx';
import {Viewport} from './Viewport.jsx';
import {Hierarchy} from './Hierarchy.jsx';
import Inspector from './Inspector.jsx';
import {Assets,art} from './Assets.jsx';
import {AddHud} from './Hud.jsx';
import {usePersistence} from './persistence.js';
import SavedIndicator from './SavedIndicator.jsx';
import {applyTheme} from '../lib/theme.js';
import {assertHostedAssetSize} from '../lib/uploads.js';
import {AccountControls} from '../ui/AppHeader.jsx';
import './editor.css';
const Scripts=lazy(()=>import('./Scripts.jsx'));
const Preview=lazy(()=>import('../engine/Preview.jsx'));
const loadSettings=()=>import('./Settings.jsx');
const AddObject=lazy(()=>loadSettings().then(m=>({default:m.AddObject})));
const ManageScenes=lazy(()=>loadSettings().then(m=>({default:m.ManageScenes})));
const PreferencesDialog=lazy(()=>loadSettings().then(m=>({default:m.PreferencesDialog})));
const ProjectSettings=lazy(()=>loadSettings().then(m=>({default:m.ProjectSettings})));
const Shortcuts=lazy(()=>loadSettings().then(m=>({default:m.Shortcuts})));
const Tiles=lazy(()=>import('./Tiles.jsx').then(m=>({default:m.Tiles})));
const Events=lazy(()=>import('./Events.jsx').then(m=>({default:m.Events})));
const Variables=lazy(()=>import('./Events.jsx').then(m=>({default:m.Variables})));
const Animations=lazy(()=>import('./Animations.jsx').then(m=>({default:m.Animations})));
const Prefabs=lazy(()=>import('./Prefabs.jsx').then(m=>({default:m.Prefabs})));
const GuideTour=lazy(()=>import('./Versions.jsx').then(m=>({default:m.GuideTour})));
const Versions=lazy(()=>import('./Versions.jsx').then(m=>({default:m.Versions})));
const defaults={left:215,right:248,bottom:205,showLeft:true,showRight:true,showBottom:true,grid:false,snap:false,gridSize:32,colliders:false};
const tools=[['select','Select',MousePointer2,'V'],['move','Move',Move,'M'],['rotate','Rotate',RotateCw,'R'],['scale','Scale',Scale,'S'],['pan','Pan',Hand,'Space']];
const tabs=[['assets','Assets',Folder],['tiles','Tiles',Grid3x3],['events','Events',Workflow],['animations','Animation',Film],['scripts','Scripts',Code2],['console','Console',Terminal]];
const mimeAliases={'audio/x-wav':'audio/wav','audio/wave':'audio/wav','audio/mp3':'audio/mpeg','image/jpg':'image/jpeg','application/ogg':'audio/ogg'};
const allowedMimes=new Set(['image/png','image/webp','image/jpeg','audio/wav','audio/mpeg','audio/ogg']);
const extToMime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',wav:'audio/wav',mp3:'audio/mpeg',ogg:'audio/ogg'};
const LAYOUT_STORAGE_KEY='gf_editor_layout_v1';
const CHECKLIST_STORAGE_KEY='gf_first_run_checklist_v1';
const defaultChecklist={addedObject:false,addedEvent:false,played:false,dismissed:false};
function readStorage(key,fallback){try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw):fallback}catch{return fallback}}
function writeStorage(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{/* The editor still works when browser storage is unavailable. */}}
function fileMime(file){const m=mimeAliases[file.type]||file.type;if(m)return m;const ext=file.name.split('.').pop()?.toLowerCase();return extToMime[ext]||'';}
function usableLayout(raw={}){const v={...defaults};for(const [k,base] of Object.entries(defaults)){if(typeof raw?.[k]!==typeof base)continue;v[k]=typeof base==='boolean'?raw[k]:Math.max(k==='gridSize'?2:125,Math.min(k==='gridSize'?256:520,Number(raw[k])||base));}return v}
export default function Editor({initialProject,projectId,initialRevision=1,assetUrls:initialUrls={},api,user,onExit,onAuthRequired,onSaved}){
 const [store]=useState(()=>createEditorStore(initialProject));const state=useStore(store),{doc,selected,sceneId}=state,scene=activeScene(state);
 const [layout,setLayout]=useState(()=>usableLayout(readStorage(LAYOUT_STORAGE_KEY,{}))),[themePrefs,setThemePrefs]=useState(()=>({theme:document.documentElement.dataset.theme||'dark',accent:document.documentElement.style.getPropertyValue('--accent')||''})),[prefsReady,setPrefsReady]=useState(false),[checklist,setChecklist]=useState(()=>({...defaultChecklist,...readStorage(CHECKLIST_STORAGE_KEY,{})})),[desktopNoticeDismissed,setDesktopNoticeDismissed]=useState(false),[tool,setTool]=useState('select'),[tab,setTab]=useState('assets');
 const [urls,setUrls]=useState(initialUrls),[dialog,setDialog]=useState(''),[prompt,setPrompt]=useState(null),[confirm,setConfirm]=useState(null),[preview,setPreview]=useState(null),[publishInfo,setPublishInfo]=useState(undefined),[publishOpen,setPublishOpen]=useState(false),[linkCopied,setLinkCopied]=useState(false);
 const [log,setLog]=useState(()=>[{time:new Date().toLocaleTimeString(),level:'info',source:'editor',message:'Opened '+initialProject.name,count:1}]),[logSearch,setLogSearch]=useState(''),[logLevel,setLogLevel]=useState('all'),[toast,setToast]=useState(''),[busy,setBusy]=useState(''),[zoom,setZoom]=useState(100),[focus,setFocus]=useState(false),[mobilePanel,setMobilePanel]=useState(''),[online,setOnline]=useState(navigator.onLine),[tileSession,setTileSession]=useState(null);
 const view=useRef(),coords=useRef(),size=useRef(),resize=useRef(null),timer=useRef(),addedUrls=useRef([]),prefsChanged=useRef(false),importArchive=useRef(null);
 const initialObjectCount=useRef((initialProject.scenes||[]).reduce((n,s)=>n+(s.objects?.length||0),0));
 const initialEventCount=useRef((initialProject.scenes||[]).reduce((n,s)=>n+(s.events?.length||0),0));
 const hasAutoOpenedEvents=useRef(false),prevSelectedLen=useRef(selected.length);
 const object=scene.objects.find(o=>selected.includes(o.id));
 const totalObjects=doc.scenes.reduce((n,s)=>n+(s.objects?.length||0),0);
 const totalEvents=doc.scenes.reduce((n,s)=>n+(s.events?.length||0),0);
 const logLine=useCallback((message,level='info',source='editor')=>{
  const text=String(message);
  const autoLevel=level!=='info'?level:/fail|error|conflict|invalid|stopped|exceeded|missing/i.test(text)?'error':/warn|skip|offline|unsaved/i.test(text)?'warn':'info';
  setLog(ls=>{
   const prev=ls.at(-1);
   if(prev&&prev.message===text&&prev.level===autoLevel&&prev.source===source){
    return [...ls.slice(0,-1),{...prev,time:new Date().toLocaleTimeString(),count:(prev.count||1)+1}];
   }
   return [...ls.slice(-199),{time:new Date().toLocaleTimeString(),level:autoLevel,source,message:text,count:1}];
  });
 },[]);
 const notify=useCallback((message,level='info')=>{setToast(message);logLine(message,level,'editor');clearTimeout(timer.current);timer.current=setTimeout(()=>setToast(''),4800)},[logLine]);
 const {status,flush,isDirty,revision,adopt}=usePersistence({store,projectId,initialRevision,api,onSaved,onError:msg=>notify(msg,'error')});
  useEffect(()=>{
   const frame=window.requestAnimationFrame(()=>{
    if(document.querySelector('.gf-editor'))window.performance.mark('editor-ready');
   });
   return()=>window.cancelAnimationFrame(frame);
  },[]);
 useEffect(()=>{let active=true;if(!projectId){setPublishInfo(null);return()=>{active=false}}api.getPublishedGame(projectId).then(result=>{if(active)setPublishInfo(result.published?result:null)}).catch(()=>{if(active)setPublishInfo(null)});return()=>{active=false}},[api,projectId]);
 const prefs=update=>{prefsChanged.current=true;setLayout(l=>{const next={...l,...(typeof update==='function'?update(l):update)};writeStorage(LAYOUT_STORAGE_KEY,next);return next})};
 const updateChecklist=useCallback(patch=>{setChecklist(prev=>{const next={...prev,...(typeof patch==='function'?patch(prev):patch)};writeStorage(CHECKLIST_STORAGE_KEY,next);if(projectId)api.setPrefs({editorChecklist:next}).catch(()=>{});return next})},[api,projectId]);
 useEffect(()=>{if(totalObjects>initialObjectCount.current&&!checklist.addedObject)updateChecklist({addedObject:true});},[totalObjects,checklist.addedObject,updateChecklist]);
 useEffect(()=>{if(totalEvents>initialEventCount.current&&!checklist.addedEvent)updateChecklist({addedEvent:true});},[totalEvents,checklist.addedEvent,updateChecklist]);
 useEffect(()=>{
  if(!hasAutoOpenedEvents.current&&prevSelectedLen.current===0&&selected.length>0){
   hasAutoOpenedEvents.current=true;
   if(tab!=='events'||!layout.showBottom){setTab('events');prefs({showBottom:true});}
  }
  prevSelectedLen.current=selected.length;
 },[selected.length,tab,layout.showBottom]);
 useEffect(()=>{let stopped=false;if(projectId)api.getPrefs().then(p=>{if(!stopped&&!prefsChanged.current){const next=usableLayout(p.editorLayout);setLayout(next);writeStorage(LAYOUT_STORAGE_KEY,next);setThemePrefs({theme:p.theme||'dark',accent:p.accent||''});if(p.editorChecklist)setChecklist(prev=>({...defaultChecklist,...prev,...p.editorChecklist}))}}).catch(e=>{if(!stopped)logLine(e.message,'warn','prefs')}).finally(()=>{if(!stopped)setPrefsReady(true)});else setPrefsReady(true);return()=>{stopped=true}},[api,projectId,logLine]);
 useEffect(()=>{if(!prefsReady||!prefsChanged.current||!projectId)return;const t=setTimeout(()=>api.setPrefs({editorLayout:layout}).catch(e=>notify(e.message,'error')),650);return()=>clearTimeout(t)},[prefsReady,layout,projectId,api,notify]);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);clearTimeout(timer.current);addedUrls.current.forEach(u=>URL.revokeObjectURL(u));}},[]);
 function updateThemePrefs(patch){
  const next={...themePrefs,...patch};
  setThemePrefs(next);applyTheme(next);
  if(projectId)api.setPrefs({theme:next.theme,accent:next.accent||null}).catch(e=>notify(e.message,'error'));
 }
 function dismissChecklist(){updateChecklist({dismissed:true});if(projectId)api.setPrefs({editorTourDismissed:true}).catch(e=>notify(e.message,'error'))}
 async function restoreVersion(result){adopt(result);for(const a of result.document.assets){if(urls[a.id])continue;const url=await api.assetUrl(projectId,a.id);addedUrls.current.push(url);setUrls(old=>({...old,[a.id]:url}))}logLine('Restored saved version')}
 function defaultHeroAnim(doc){
  return (doc?.animations||[]).find(c=>c.id==='vale-scout-idle'||(c.texture==='hero-sheet'&&/idle/i.test(c.name)))?.id||null;
 }
 function addAt(info,p={x:(scene.width||doc.width)/2,y:(scene.height||doc.height)/2}){
  const a=(info.id?doc.assets.find(entry=>entry.id===info.id):art.find(item=>item.texture===info.texture))||info;
  if(!a||!a.mime?.startsWith('image/'))return;
  const heroAnim=a.texture==='hero'?defaultHeroAnim(store.getState().doc):null;
  state.addObject('sprite',{name:a.name.replace(/\.[^.]+$/,''),width:a.width||64,height:a.height||64,assetId:a.id||null,texture:a.texture||null,body:a.body||'none',tag:a.tag||'',...(heroAnim?{animationId:heroAnim}:{}),x:Math.round(p.x),y:Math.round(p.y)});
 }
 async function files(input,p){
  if(busy)return;const files=[...input];if(!files.length)return;setBusy('import');
  try{
   for(const file of files){
    const mime=fileMime(file);
    if(!allowedMimes.has(mime)||file.size>10*1024*1024)throw new Error('Choose a PNG, JPEG, WebP, MP3, OGG or WAV file under 10 MB.');
    if(projectId)assertHostedAssetSize(file);
    let a;const url=URL.createObjectURL(file);addedUrls.current.push(url);
    if(projectId){({asset:a}=await api.uploadAsset(projectId,file))}
    else {a={id:crypto.randomUUID(),name:file.name,mime,size:file.size,createdAt:new Date().toISOString()};if(mime.startsWith('image/')){const img=new Image();img.src=url;await img.decode();a.width=img.naturalWidth;a.height=img.naturalHeight;}}
    setUrls(old=>({...old,[a.id]:url}));state.commit(d=>d.assets.push(a),'Imported '+a.name);if(p && a.mime.startsWith('image/'))addAt(a,p);
   }
   notify('Imported '+files.length+' asset'+(files.length===1?'':'s'));
  }catch(e){notify(e.message,'error')}finally{setBusy('')}
 }
 async function removeAsset(asset){
  if(!asset?.id||busy)return;
  if(projectId){
   setBusy('delete');
   try{
    await api.deleteAsset(projectId,asset.id);
   }catch(e){notify(e.message,'error');setBusy('');return;}
   setBusy('');
  }
  state.commit(d=>{
   d.assets=d.assets.filter(a=>a.id!==asset.id);
   for(const s of d.scenes){
    for(const o of s.objects)if(o.assetId===asset.id)o.assetId=null;
    if(s.tilemap?.tilesetAssetId===asset.id)s.tilemap.tilesetAssetId=null;
   }
  },'Deleted asset '+asset.name);
  if(urls[asset.id]){URL.revokeObjectURL(urls[asset.id]);setUrls(old=>{const n={...old};delete n[asset.id];return n});}
  notify('Removed '+asset.name);
 }
 async function save(){if(!projectId){try{await onAuthRequired?.(store.getState().doc,urls)}catch(e){notify(e.message,'error')}return}if(await flush())notify('Project saved')}
 async function leave(target,afterLeave){
  const done=async()=>{if(afterLeave)await afterLeave();if(target)window.location.assign(target);else if(!afterLeave)onExit?.();};
  if(!projectId&&isDirty()){setConfirm({title:'Leave this project?',message:'This workspace has unsaved changes. Export a project copy or sign in to keep them.',label:'Leave editor',run:done});return}
  if(projectId&&isDirty()){
   const ok=await flush();
   if(!ok){setConfirm({title:'Unsaved changes',message:'Could not save your latest changes to PostgreSQL. Leave anyway and discard unsaved edits?',label:'Leave without saving',run:done});return}
  }
  done();
 }
 async function duplicateProj(){
  if(!projectId||busy)return;
  setBusy('duplicate');
  try{if(isDirty()&&!await flush())return;const dup=await api.duplicateProject(projectId);window.location.assign('/editor/'+dup.id);}
  catch(e){notify(e.message,'error')}finally{setBusy('')}
 }
 async function onArchivePicked(file){
  if(!file||busy)return;setBusy('import');
  try{
   const {importProject}=await import('../engine/export.js');
   const {document:nextDoc,files:nextFiles}=await importProject(file);
   if(projectId){const res=await api.importProject(nextDoc,nextFiles);window.location.assign('/editor/'+res.id);}
   else{
    const nextUrls={};
    for(const f of nextFiles){const u=URL.createObjectURL(f.file);addedUrls.current.push(u);nextUrls[f.assetId]=u;}
    setUrls(nextUrls);
    store.setState({doc:nextDoc,sceneId:nextDoc.startupSceneId||nextDoc.scenes[0].id,selected:[],past:[],future:[],serial:state.serial+1,lastAction:'Imported archive'});
    notify('Imported project '+nextDoc.name);
   }
  }catch(e){notify(e.message,'error')}finally{setBusy('')}
 }
 function play(startSceneId){updateChecklist({played:true});setPreview({doc:structuredClone(store.getState().doc),startSceneId});logLine('Started preview', 'info', 'runtime')}
 async function exportFile(kind){if(busy)return;setBusy('export');try{const lib=await import('../engine/export.js');const fn=kind==='html'?'exportSingleHtml':kind==='game'?'exportGame':'exportProject';await lib[fn](store.getState().doc,urls);notify(kind==='html'?'Single-file HTML5 game exported':kind==='game'?'HTML5 ZIP archive exported':'Project archive exported')}catch(e){notify(e.message,'error')}finally{setBusy('')}}
 async function publishCurrent(){if(!projectId||busy)return;setBusy('publish');try{if(!await flush())throw Error('Save the latest project changes before publishing.');const {exportSingleHtml}=await import('../engine/export.js');const html=await exportSingleHtml(store.getState().doc,urls,{download:false,sharedPhaser:true});if(html.size>4*1024*1024)throw Error('This game still exceeds the 4 MiB serverless fallback limit after removing the shared engine. Remove unused assets and try again.');const result=await api.publishGame(projectId,html);setPublishInfo(result);setPublishOpen(true);setLinkCopied(false);notify('Game published')}catch(e){notify(e.message,'error')}finally{setBusy('')}}
 async function unpublishCurrent(){if(!projectId||busy)return;setBusy('unpublish');try{await api.unpublishGame(projectId);setPublishInfo(null);setPublishOpen(false);notify('Public game link disabled')}catch(e){notify(e.message,'error')}finally{setBusy('')}}
 const publishedUrl=publishInfo?.id?new URL('/play/'+publishInfo.id,window.location.origin).href:'';
 async function copyPublishedLink(){try{await navigator.clipboard.writeText(publishedUrl);setLinkCopied(true);notify('Public game link copied')}catch{notify('Copy was blocked by the browser. Select the link field and copy it instead.','error')}}
 const addObj=()=>setDialog('object'),rename=o=>o&&setPrompt({title:'Rename object',label:'Object name',initial:o.name,onSubmit:v=>state.patchObjects([o.id],{name:v},'Renamed object')});
 function newScene(){setPrompt({title:'Create scene',label:'Scene name',initial:'Scene '+(doc.scenes.length+1),confirm:'Create',onSubmit:state.addScene})}
 function renameScene(){setPrompt({title:'Rename scene',label:'Scene name',initial:scene.name,onSubmit:name=>state.commit((_,s)=>{s.name=name},'Renamed scene')})}
 function deleteScene(){setConfirm({title:'Delete '+scene.name+'?',message:'This removes the scene and its objects. You can undo this change.',label:'Delete scene',run:state.deleteScene})}
 function showTab(id){setTab(id);prefs({showBottom:true});setFocus(false);setMobilePanel('')}
 async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){notify(e.message,'warn')}}
 const menu=(label,action,key,disabled)=>({label,action,key,disabled});
 const menus={
  File:[...(projectId?[menu('New project',()=>leave('/projects/new')),menu('Open project',()=>leave())]:[]),menu('Save project',save,'Ctrl S'),...(projectId?[menu('Duplicate project',duplicateProj,'',!!busy)]:[]),menu('Import project',()=>importArchive.current?.click(),'',!!busy),'-',menu('Export single HTML5 file',()=>exportFile('html')),menu('Export HTML5 archive (.zip)',()=>exportFile('game')),menu('Export editable project',()=>exportFile('project')),'-',menu('Project settings',()=>setDialog('project')),menu('Return to dashboard',()=>leave())],
  Edit:[menu('Undo',state.undo,'Ctrl Z',!state.past.length),menu('Redo',state.redo,'Ctrl Shift Z',!state.future.length),'-',menu('Copy',state.copy,'Ctrl C',!selected.length),menu('Cut',()=>{state.copy();state.deleteObjects()},'Ctrl X',!selected.length),menu('Paste',state.paste,'Ctrl V',!state.clipboard.length),menu('Duplicate',state.duplicate,'Ctrl D',!selected.length),menu('Delete',state.deleteObjects,'Del',!selected.length),menu('Select all',()=>state.select(scene.objects.map(o=>o.id)),'Ctrl A'),'-',menu('Preferences',()=>setDialog('prefs'))],
  View:[menu('Hierarchy',()=>prefs({showLeft:!layout.showLeft})),menu('Inspector',()=>prefs({showRight:!layout.showRight})),menu('Bottom panel',()=>prefs({showBottom:!layout.showBottom})),menu('Focus mode',()=>setFocus(!focus)),menu('Toggle grid',()=>prefs({grid:!layout.grid}),'G'),menu('Toggle snap',()=>prefs({snap:!layout.snap})),menu('Toggle colliders',()=>prefs({colliders:!layout.colliders})),'-',menu('Zoom in',()=>view.current?.zoomIn()),menu('Zoom out',()=>view.current?.zoomOut()),menu('Fit scene',()=>view.current?.reset(),'0'),menu('Focus selection',()=>view.current?.focus(),'F'),menu('Fullscreen editor',toggleFullscreen),menu('Viewport settings',()=>setDialog('viewport')),menu('Reset layout',()=>{prefs(defaults);setFocus(false);view.current?.reset()})],
  Scene:[menu('New scene',newScene),menu('Rename scene',renameScene),menu('Duplicate scene',state.duplicateScene),menu('Delete scene',deleteScene,'',doc.scenes.length<2),menu('Set as startup scene',()=>state.commit(d=>{d.startupSceneId=scene.id},'Set startup scene'),'',doc.startupSceneId===scene.id),menu('Manage scenes',()=>setDialog('scenes')),menu('Edit tilemap',()=>showTab('tiles'))],
  Object:[menu('Add object',addObj),menu('Add UI / HUD',()=>setDialog('hud')),menu('Prefab library',()=>setDialog('prefabs')),'-',menu('Rename',()=>rename(object),'F2',!object),menu('Duplicate',state.duplicate,'Ctrl D',!object),menu('Delete',state.deleteObjects,'Del',!object)],
  Project:[...(projectId?[menu('Version history',()=>setDialog('versions'))]:[]),menu('Project settings',()=>setDialog('project')),menu('Variables',()=>setDialog('variables')),menu('Play startup scene',()=>play(),'F5'),menu('Play current scene',()=>play(scene.id))],
  Help:[menu('Editor tour',()=>setDialog('tour')),menu('Keyboard shortcuts',()=>setDialog('shortcuts')),menu('Editor guide',()=>window.open('/guide','_blank','noopener,noreferrer')),menu('About GameForge',()=>window.open('/about','_blank','noopener,noreferrer'))]
 };
 const actions=useRef();actions.current=e=>{
  if(preview||dialog||prompt||confirm||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable=true],.monaco-editor'))return;
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod){const f={s:save,z:e.shiftKey?state.redo:state.undo,y:state.redo,c:state.copy,x:()=>{state.copy();state.deleteObjects()},v:state.paste,d:state.duplicate,a:()=>state.select(scene.objects.map(o=>o.id))}[k];if(f){e.preventDefault();f()}return}
  const direction={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
  if(direction){e.preventDefault();const step=e.shiftKey?10:1;state.patchObjects(scene.objects.filter(o=>selected.includes(o.id)&&!o.locked).map(o=>o.id),o=>({x:o.x+direction[0]*step,y:o.y+direction[1]*step}),'Moved selection');return}
  const f={v:()=>setTool('select'),m:()=>setTool('move'),r:()=>setTool('rotate'),s:()=>setTool('scale'),g:()=>prefs({grid:!layout.grid}),c:()=>prefs({colliders:!layout.colliders}),f:()=>view.current?.focus(),'0':()=>view.current?.reset(),delete:state.deleteObjects,backspace:state.deleteObjects,escape:()=>{state.select([]);setFocus(false);setMobilePanel('')},f2:()=>object&&rename(object),f5:()=>play()}[k];if(f){e.preventDefault();f()}
 };
 useEffect(()=>{const fn=e=>actions.current(e);window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[]);
 function startResize(e,axis){e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);resize.current={axis,x:e.clientX,y:e.clientY,value:layout[axis]}}
 function doResize(e){const r=resize.current;if(!r)return;const delta=r.axis==='bottom'?r.y-e.clientY:r.axis==='right'?r.x-e.clientX:e.clientX-r.x;const max=r.axis==='bottom'?Math.max(145,size.current.clientHeight*.57):Math.max(180,size.current.clientWidth*.35);prefs({[r.axis]:Math.round(Math.min(max,Math.max(r.axis==='bottom'?125:170,r.value+delta)))})}
 function grip(axis){return <div role="separator" aria-label={'Resize '+axis+' panel'} aria-orientation={axis==='bottom'?'horizontal':'vertical'} className={'gf-grip gf-grip-'+axis} onPointerDown={e=>startResize(e,axis)} onPointerMove={doResize} onPointerUp={()=>{resize.current=null}} onPointerCancel={()=>{resize.current=null}}/>}
 const shownLog=log.filter(e=>(logLevel==='all'||e.level===logLevel)&&(!logSearch||e.message.toLowerCase().includes(logSearch.toLowerCase())||(e.source||'').toLowerCase().includes(logSearch.toLowerCase())));
 const checklistDoneCount=[checklist.addedObject,checklist.addedEvent,checklist.played].filter(Boolean).length;
 return <div className="gf-editor"><header className="gf-edhead"><button className="gf-edbrand" title="Leave editor" aria-label="GameForge — Leave editor" onClick={()=>leave()}><img alt="" src="/favicon.svg"/>GameForge</button><i/><div className="gf-edproject"><FileBox size={14}/><span>{doc.name}</span></div><nav>{Object.entries(menus).map(([name,items])=><Menu key={name} label={name} items={items}/>)}</nav><div className="gf-edright"><SavedIndicator compact status={status} isDirty={isDirty()} projectId={projectId} onRetry={flush}/><button type="button" className="gf-edback" title="Back to workspace dashboard" onClick={()=>leave()}><ArrowLeft size={13}/><span>Back to workspace</span></button>{user&&<AccountControls user={user} compact onNavigate={path=>leave(path)} onSignOut={()=>leave('/',()=>api.logout())}/>}<Menu className="gf-mobilemenu" align="right" icon={MenuIcon} label="Editor menu" items={[...menus.File,...menus.Scene,...menus.Help]}><span/></Menu></div></header>
 <input ref={importArchive} type="file" accept=".gameforge,.zip" hidden onChange={e=>{onArchivePicked(e.target.files[0]);e.target.value=''}}/>
 <div className="gf-toolbar"><div className="gf-toolgroup"><Tool label="Save project (Ctrl+S)" icon={Save} onClick={save}/><Tool label="Undo (Ctrl+Z)" icon={Undo2} disabled={!state.past.length} onClick={state.undo}/><Tool label="Redo (Ctrl+Shift+Z)" icon={Redo2} disabled={!state.future.length} onClick={state.redo}/></div><div className="gf-toolgroup gf-edittools">{tools.map(([id,name,Icon,key])=><Tool key={id} label={name+' tool ('+key+')'} active={tool===id} icon={Icon} onClick={()=>setTool(id)}/>)}</div><div className="gf-toolgroup gf-guidetools"><Tool icon={Grid2X2} label="Toggle grid (G)" active={layout.grid} onClick={()=>prefs({grid:!layout.grid})}/><Tool icon={Magnet} label="Toggle grid snap (hold Alt to bypass)" active={layout.snap} onClick={()=>prefs({snap:!layout.snap})}/><Tool icon={ScanLine} label="Toggle collision bounds (C)" active={layout.colliders} onClick={()=>prefs({colliders:!layout.colliders})}/></div><button className="gf-toolbaradd" title="Add object to current scene" onClick={addObj}><Plus size={14}/> <span>Add object</span></button><div className="gf-spacer"/>{projectId&&<button type="button" className="gf-publish" disabled={!!busy||publishInfo===undefined} onClick={()=>publishInfo?setPublishOpen(true):publishCurrent()}>{publishInfo?<><CheckCheck size={13}/>Share</>:<><Upload size={13}/>Publish</>}</button>}<button className="gf-play" title="Play startup scene (F5)" onClick={()=>play()}><Play size={13} fill="currentColor"/>Play</button><Menu label="Export" icon={Download} className="gf-export" align="right" items={[menu('Export single HTML5 file (.html)',()=>exportFile('html'),'',!!busy),menu('Export HTML5 archive (.zip)',()=>exportFile('game'),'',!!busy),menu('Export editable project (.gameforge)',()=>exportFile('project'),'',!!busy)]}/></div>
 <div ref={size} className={'gf-layout '+(focus?'gf-focus ':'')+(layout.showLeft?'show-left ':'')+(layout.showRight?'show-right ':'')+(layout.showBottom?'show-bottom ':'')+(mobilePanel?'mobile-'+mobilePanel:'')} style={{'--left':(layout.showLeft&&!focus?layout.left:0)+'px','--right':(layout.showRight&&!focus?layout.right:0)+'px','--bottom':(layout.showBottom&&!focus?layout.bottom:0)+'px'}}>
 <aside className="gf-left"><Hierarchy doc={doc} scene={scene} store={store} selected={selected} onAdd={addObj} onSceneChange={state.setScene} onSceneMenu={()=>setDialog('scenes')} onRename={rename} onPrefab={()=>setDialog('prefabs')}/>{grip('left')}</aside>
 <main className="gf-center"><div className="gf-scenetab"><span><Clapperboard size={13}/>{scene.name}</span><div className="gf-spacer"/><small>2D</small><Tool icon={PanelLeft} label="Toggle hierarchy panel" active={layout.showLeft} onClick={()=>window.innerWidth<=850?setMobilePanel(mobilePanel==='left'?'':'left'):prefs({showLeft:!layout.showLeft})}/><Tool icon={PanelRight} label="Toggle inspector panel" active={layout.showRight} onClick={()=>window.innerWidth<=850?setMobilePanel(mobilePanel==='right'?'':'right'):prefs({showRight:!layout.showRight})}/></div>
 <Viewport ref={view} doc={doc} scene={scene} selected={selected} store={store} tool={tool} grid={layout.grid} snap={layout.snap} gridSize={layout.gridSize} colliders={layout.colliders} assetUrls={urls} tileSession={tab==='tiles'?tileSession:null} onAssetDrop={addAt} onFiles={files} onPosition={p=>{if(coords.current)coords.current.textContent='X '+Math.round(p.x)+'  Y '+Math.round(p.y)}} onZoom={setZoom} onFocusMode={()=>setFocus(!focus)} onPlaceStarter={()=>addAt(art[0])}/>
 {!checklist.dismissed&&(
  <aside className="gf-checklist" aria-label="First-run setup checklist">
   <div className="gf-checklist-head">
    <strong>Quick start ({checklistDoneCount}/3)</strong>
    <Tool label="Dismiss checklist" icon={X} onClick={dismissChecklist}/>
   </div>
   <ol className="gf-checklist-steps">
    <li className={checklist.addedObject?'is-done':''}><button type="button" title="Place a sprite or add an object to the scene" onClick={()=>scene.objects.length?addObj():addAt(art[0])}><span className="gf-check-dot" aria-hidden="true">{checklist.addedObject?<Check size={12}/>:'1'}</span><span>Add an object</span></button></li>
    <li className={checklist.addedEvent?'is-done':''}><button type="button" title="Open the Events panel" onClick={()=>{showTab('events');window.setTimeout(()=>document.querySelector('.gf-events-empty button, .gf-events .gf-import')?.focus?.(),60);}}><span className="gf-check-dot" aria-hidden="true">{checklist.addedEvent?<Check size={12}/>:'2'}</span><span>Add an event</span></button></li>
    <li className={checklist.played?'is-done':''}><button type="button" title="Playtest this project" onClick={()=>play()}><span className="gf-check-dot" aria-hidden="true">{checklist.played?<Check size={12}/>:'3'}</span><span>Press Play</span></button></li>
   </ol>
  </aside>
 )}
 </main>
 <aside className="gf-right"><Inspector doc={doc} scene={scene} selected={selected} store={store} art={art} assetUrls={urls} onSceneSettings={()=>setDialog('scenes')} onOpenPrefabs={()=>setDialog('prefabs')}/>{grip('right')}</aside>
 <section className="gf-dock">{grip('bottom')}<div className="gf-docktabs"><div className="gf-docktablist" role="tablist">{tabs.map(([key,label,Icon])=>{const isEvents=key==='events';const eventCount=(scene.events||[]).length;return <button role="tab" aria-selected={key===tab} key={key} className={(key===tab?'active ':'')+(isEvents?'gf-tab-events':'')} onClick={()=>setTab(key)}><Icon size={13}/>{label}{isEvents&&<span className="gf-tab-badge">{eventCount>0?eventCount:'New'}</span>}</button>})}</div><div className="gf-spacer"/><Tool label="Collapse bottom panel" icon={X} onClick={()=>prefs({showBottom:false})}/></div>
 {tab==='assets'&&<Assets doc={doc} store={store} assetUrls={urls} onFiles={files} onUse={addAt} onDeleteAsset={removeAsset} busy={busy==='import'||busy==='delete'}/>}
 {tab==='tiles'&&<Suspense fallback={<div className="gf-empty">Loading tile painter…</div>}><Tiles doc={doc} scene={scene} store={store} assetUrls={urls} art={art} onSession={setTileSession}/></Suspense>}
 {tab==='events'&&<Suspense fallback={<div className="gf-empty">Loading events…</div>}><Events doc={doc} scene={scene} store={store} onVariables={()=>setDialog('variables')}/></Suspense>}
 {tab==='animations'&&<Suspense fallback={<div className="gf-empty">Loading animations…</div>}><Animations doc={doc} scene={scene} store={store} art={art} selected={selected} assetUrls={urls}/></Suspense>}
 {tab==='scripts'&&<Suspense fallback={<div className="gf-empty">Loading code editor…</div>}><Scripts doc={doc} scene={scene} store={store} selected={selected}/></Suspense>}
 {tab==='console'&&<div className="gf-log"><div className="gf-dockbar"><Terminal size={13}/>Editor log<select aria-label="Filter log level" value={logLevel} onChange={e=>setLogLevel(e.target.value)}><option value="all">All levels</option><option value="info">Info</option><option value="warn">Warnings</option><option value="error">Errors</option></select><span className="gf-filter"><Search size={12}/><input aria-label="Search logs" placeholder="Search logs…" value={logSearch} onChange={e=>setLogSearch(e.target.value)}/></span><button onClick={()=>navigator.clipboard?.writeText(shownLog.map(e=>`[${e.time}] [${e.level}] ${e.message}`).join('\n')).then(()=>notify('Copied log to clipboard')).catch(()=>{})}><Copy size={12}/>Copy</button><button onClick={()=>setLog([])}>Clear</button></div>{shownLog.map((entry,i)=><div className={'gf-logline gf-log-'+entry.level} key={i}><time>{entry.time}</time><em className="gf-loglevel">{entry.level}</em><span>{entry.message}</span>{entry.count>1&&<b className="gf-logcount">×{entry.count}</b>}</div>)}{!shownLog.length&&<div className="gf-empty">No console entries.</div>}</div>}</section>
 {mobilePanel&&<button className="gf-mobileback" aria-label="Close panel" onClick={()=>setMobilePanel('')}/>}</div>
 <footer className="gf-status"><span className={'gf-statusdot '+(!online?'offline':'')}/><span>{online?'Ready':'Offline'}</span><i/><span>{scene.name}</span><i/><span>{scene.objects.length} objects</span><span className="gf-statuscoords" ref={coords}>X 0  Y 0</span><div className="gf-spacer"/>{(!layout.showBottom||focus)&&<button onClick={()=>showTab('assets')}><Folder size={12}/>Assets</button>}<span>{zoom}%</span><i/><SavedIndicator status={status} isDirty={isDirty()} projectId={projectId} onRetry={flush}/></footer>
 {!desktopNoticeDismissed&&(
  <div className="gf-desktop-notice" role="region" aria-label="Screen size notice">
   <div><strong>Best on desktop</strong><span>On mobile, use Play for a fullscreen view.</span></div>
   <div className="gf-desktop-notice-actions"><button type="button" className="gf-primary" onClick={()=>play()}><Play size={13}/>Play</button><button type="button" onClick={()=>setDesktopNoticeDismissed(true)}>Keep editing</button></div>
  </div>
 )}
 {toast&&<div className="gf-toast" role="status">{toast}<Tool label="Dismiss message" icon={X} onClick={()=>setToast('')}/></div>}
 {dialog==='object'&&<Suspense fallback={null}><AddObject onAdd={type=>{const anim=type==='sprite'?defaultHeroAnim(store.getState().doc):null;state.addObject(type,type==='sprite'?{texture:'hero',width:42,height:58,...(anim?{animationId:anim}:{})}:{});}} onAddHud={()=>setDialog('hud')} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='hud'&&<AddHud doc={doc} store={store} onClose={()=>setDialog('')}/>}
 {dialog==='scenes'&&<Suspense fallback={null}><ManageScenes store={store} doc={doc} scene={scene} onClose={()=>setDialog('')} onCreate={newScene} onRename={renameScene} onDelete={deleteScene}/></Suspense>}
 {dialog==='project'&&<Suspense fallback={null}><ProjectSettings store={store} doc={doc} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='prefs'&&<Suspense fallback={null}><PreferencesDialog prefs={themePrefs} layout={layout} onPrefs={updateThemePrefs} onLayout={prefs} onResetLayout={()=>{prefs(defaults);setFocus(false);view.current?.reset()}} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='variables'&&<Suspense fallback={null}><Variables store={store} doc={doc} scene={scene} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='prefabs'&&<Suspense fallback={null}><Prefabs doc={doc} scene={scene} selected={selected} store={store} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='tour'&&<Suspense fallback={null}><GuideTour onClose={()=>{dismissChecklist();setDialog('')}}/></Suspense>}
 {dialog==='versions'&&projectId&&<Suspense fallback={null}><Versions projectId={projectId} api={api} flush={flush} revision={revision} adopt={restoreVersion} onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='shortcuts'&&<Suspense fallback={null}><Shortcuts onClose={()=>setDialog('')}/></Suspense>}
 {dialog==='viewport'&&<Dialog title="Viewport settings" onClose={()=>setDialog('')}><NumberField label="Grid size" value={layout.gridSize} min={2} max={256} onChange={v=>prefs({gridSize:v})}/>{[['grid','Show grid'],['snap','Snap transforms to grid'],['colliders','Show collision bounds']].map(([k,n])=><label key={k} className="gf-inlinecheck"><input type="checkbox" checked={layout[k]} onChange={e=>prefs({[k]:e.target.checked})}/>{n}</label>)}</Dialog>}
 {publishOpen&&publishInfo&&<Dialog title="Your game is published" onClose={()=>setPublishOpen(false)}><p>Share this public link. Anyone with the link can play the exported game.</p><Field label="Public game link"><input readOnly value={publishedUrl} onFocus={e=>e.target.select()}/></Field><footer className="gf-publish-actions"><button type="button" onClick={copyPublishedLink}>{linkCopied?<CheckCheck size={14}/>:<Copy size={14}/>} {linkCopied?'Copied':'Copy link'}</button><a className="gf-primary" href={publishedUrl} target="_blank" rel="noopener noreferrer">Open game</a><button type="button" disabled={!!busy} onClick={publishCurrent}>Update published game</button><button type="button" className="gf-unpublish" disabled={!!busy} onClick={()=>{setPublishOpen(false);setConfirm({title:'Unpublish this game?',message:'The public link will stop working. You can publish it again from the editor.',label:'Unpublish',run:unpublishCurrent})}}>Unpublish</button></footer></Dialog>}
 {prompt&&<Prompt {...prompt} onClose={()=>setPrompt(null)}/>}
 {confirm&&<Dialog title={confirm.title} onClose={()=>setConfirm(null)}><p>{confirm.message}</p><footer><button onClick={()=>setConfirm(null)}>Cancel</button><button className="gf-primary" onClick={()=>{confirm.run();setConfirm(null)}}>{confirm.label}</button></footer></Dialog>}
 {preview&&<Suspense fallback={<div className="gf-previewload"><LoaderCircle/>Starting preview…</div>}><Preview project={preview.doc} startSceneId={preview.startSceneId} assetUrls={urls} onClose={()=>{setPreview(null);logLine('Stopped preview')}} onLog={m=>logLine(m,'info','runtime')}/></Suspense>}
 </div>
}




