import React,{useEffect,useRef,useState,lazy,Suspense} from 'react';
import {BrowserRouter,Routes,Route,Navigate,useLocation,useParams,useNavigate,Link} from 'react-router-dom';
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion';
import Home from '../pages/Home.jsx';
import Auth from '../pages/Auth.jsx';
import {api,resolveAssetUrls} from '../lib/api.js';
import {createProject,templateKinds} from '../../../shared/game.js';
import {Loading,Feedback,LinkButton} from '../ui/Common.jsx';
import {applyTheme} from '../lib/theme.js';
const Dashboard=lazy(()=>import('../pages/Dashboard.jsx')),Library=lazy(()=>import('../pages/Library.jsx')),Guide=lazy(()=>import('../pages/Guide.jsx')),Settings=lazy(()=>import('../pages/Settings.jsx')),Editor=lazy(()=>import('../editor/Editor.jsx'));
function Scroll(){const {pathname,hash}=useLocation();useEffect(()=>{if(!hash){window.scrollTo(0,0);return;}let timer=setInterval(()=>{const el=document.getElementById(decodeURIComponent(hash.slice(1)));if(el){el.scrollIntoView();clearInterval(timer);}},40);const stop=setTimeout(()=>clearInterval(timer),2000);return()=>{clearInterval(timer);clearTimeout(stop);};},[pathname,hash]);return null;}
const routeMotion={hidden:{opacity:0},show:{opacity:1,transition:{duration:.22,ease:[.22,.72,.2,1]}},exit:{opacity:0,transition:{duration:.18,ease:[.4,0,1,1]}}};
function MouseGlow({enabled}){
 const ref=useRef(null),reduce=useReducedMotion(),finePointer=typeof window!=='undefined'&&!!window.matchMedia&&window.matchMedia('(pointer:fine)').matches;
 useEffect(()=>{
  const glow=ref.current;if(!enabled||reduce||!finePointer||!glow)return;
  let idleTimer=0;
  const hide=()=>glow.classList.remove('is-visible');
  const move=event=>{if(event.pointerType==='touch')return;glow.style.setProperty('--glow-x',`${event.clientX}px`);glow.style.setProperty('--glow-y',`${event.clientY}px`);glow.classList.add('is-visible');window.clearTimeout(idleTimer);idleTimer=window.setTimeout(hide,40);};
  const leave=()=>{window.clearTimeout(idleTimer);hide();};
  window.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
  return()=>{window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',leave);window.removeEventListener('blur',leave);window.clearTimeout(idleTimer);};
 },[enabled,reduce,finePointer]);
 return enabled&&!reduce&&finePointer?<div ref={ref} className="gf-mouse-glow" aria-hidden="true"/>:null;
}
function Protected({ready,user,children}){const loc=useLocation();return !ready?<Loading>Restoring session…</Loading>:user?children:<Navigate to="/signin" replace state={{from:loc.pathname}}/>;}
function EditorRoute({guest,handleSaveGuest,user}){
 const {id,template}=useParams(),nav=useNavigate(),[data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let active=true,owned={};setData(null);setError('');(async()=>{
 try{if(guest){if(!templateKinds.includes(template||'platformer'))throw Error('This template could not be found.');const key=template||'platformer',document=createProject({template:key});document.template=key;if(active)setData({document,urls:{}});}else{const item=await api.getProject(id);owned=await resolveAssetUrls(id,item.document);if(active)setData({...item,urls:owned});else Object.values(owned).forEach(URL.revokeObjectURL);}}
 catch(e){if(active)setError(e.message);}})();return()=>{active=false;Object.values(owned).forEach(URL.revokeObjectURL);};},[guest,id,template]);
 if(error)return <div className="route-error"><h1>Couldn’t open this project</h1><Feedback error={error}/><LinkButton to={user?'/projects':'/'}>Return to {user?'library':'home'}</LinkButton></div>;
 if(!data)return <Loading/>;
 return <Editor key={id||template||'guest'} initialProject={data.document} projectId={guest?null:id} initialRevision={data.revision||0} assetUrls={data.urls} api={api} onExit={()=>nav(user?'/projects':'/')} onAuthRequired={handleSaveGuest} onSaved={()=>{}}/>;
}
function AppRoutes(){
 const [user,setUser]=useState(api.user),[ready,setReady]=useState(false),nav=useNavigate(),draft=useRef(null),location=useLocation(),reduce=useReducedMotion();
 useEffect(()=>{const off=api.subscribe(setUser);api.restore().catch(()=>{}).finally(()=>setReady(true));return off;},[]);
 useEffect(()=>{let active=true;if(user)api.getPrefs().then(p=>{if(active)applyTheme(p);}).catch(()=>{});else applyTheme();return()=>{active=false;};},[user?.id]);
 async function promote(){if(!draft.current)return null;const {document,files}=draft.current;const result=files.length?await api.importProject(document,files):await api.createProject(document);draft.current=null;return '/editor/'+result.id;}
 async function handleSaveGuest(document,urls={}){const files=[];for(const a of document.assets||[]){if(!urls[a.id])throw Error('Missing imported asset: '+a.name);const response=await fetch(urls[a.id]);if(!response.ok)throw Error('Could not read '+a.name);files.push({assetId:a.id,file:new File([await response.blob()],a.name,{type:a.mime||a.type||'application/octet-stream'})});}draft.current={document:structuredClone(document),files};if(api.user){const path=await promote();nav(path);}else nav('/signup');}
 const protect=children=><Protected ready={ready} user={user}>{children}</Protected>;
 const routeTree=<Routes location={location}><Route path="/" element={<Home user={user}/>}/><Route path="/welcome" element={<Home user={user}/>}/><Route path="/templates" element={<Library user={user}/>}/><Route path="/guide" element={<Guide user={user}/>}/><Route path="/about" element={<Guide user={user} about/>}/>{['signin','signup'].map(mode=><Route key={mode} path={'/'+mode} element={<Auth key={mode} mode={mode} hasDraft={!!draft.current} onAuthenticated={promote}/>}/>)}<Route path="/projects/*" element={protect(<Dashboard user={user}/>)}/><Route path="/settings" element={protect(<Settings user={user}/>)}/><Route path="/editor" element={<Navigate replace to="/editor/demo/platformer"/>}/><Route path="/editor/demo/:template" element={<EditorRoute guest user={user} handleSaveGuest={handleSaveGuest}/>}/><Route path="/editor/:id" element={protect(<EditorRoute user={user} handleSaveGuest={handleSaveGuest}/>)}/><Route path="*" element={<div className="route-error"><h1>Page not found</h1><LinkButton to="/">Return to GameForge</LinkButton></div>}/></Routes>;
 const editorPath=location.pathname.startsWith('/editor');
 return <><Scroll/><Suspense fallback={<Loading/>}>{editorPath||reduce?routeTree:<AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} className="gf-route-transition" initial="hidden" animate="show" exit="exit" variants={routeMotion}>{routeTree}</motion.div></AnimatePresence>}</Suspense><MouseGlow enabled={!editorPath}/></>;
}
export default function App(){return <BrowserRouter><AppRoutes/></BrowserRouter>;}
