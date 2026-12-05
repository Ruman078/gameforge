import React,{useEffect,useRef,useState,lazy,Suspense} from 'react';
import {BrowserRouter,Routes,Route,Navigate,useLocation,useNavigate} from 'react-router-dom';
import Home from '../pages/Home.jsx';
import NotFound from '../pages/NotFound.jsx';
import {api} from '../lib/api.js';
import {Loading} from '../ui/Common.jsx';
import {applyTheme} from '../lib/theme.js';
import {useReducedMotion} from '../lib/motion.js';
const Auth=lazy(()=>import('../pages/Auth.jsx')),Dashboard=lazy(()=>import('../pages/Dashboard.jsx')),Library=lazy(()=>import('../pages/Library.jsx')),Guide=lazy(()=>import('../pages/Guide.jsx')),Settings=lazy(()=>import('../pages/Settings.jsx')),EditorRoute=lazy(()=>import('./EditorRoute.jsx'));
function Scroll(){const {pathname,hash}=useLocation();useEffect(()=>{if(!hash){window.scrollTo(0,0);return;}let timer=setInterval(()=>{const el=document.getElementById(decodeURIComponent(hash.slice(1)));if(el){el.scrollIntoView();clearInterval(timer);}},40);const stop=setTimeout(()=>clearInterval(timer),2000);return()=>{clearInterval(timer);clearTimeout(stop);};},[pathname,hash]);return null;}
function MouseGlow({enabled}){
 const ref=useRef(null),reduce=useReducedMotion(),[finePointer,setFinePointer]=useState(false);
 useEffect(()=>{if(typeof window!=='undefined'&&window.matchMedia)setFinePointer(window.matchMedia('(pointer:fine)').matches);},[]);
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
export function AppShell(){
 const [user,setUser]=useState(api.user),[ready,setReady]=useState(false),nav=useNavigate(),draft=useRef(null),location=useLocation(),reduce=useReducedMotion(),firstPath=useRef(location.pathname),[navigated,setNavigated]=useState(false);
 useEffect(()=>{if(location.pathname!==firstPath.current)setNavigated(true);},[location.pathname]);
 useEffect(()=>{const off=api.subscribe(setUser);api.restore().catch(()=>{}).finally(()=>setReady(true));return off;},[]);
 useEffect(()=>{let active=true;if(user)api.getPrefs().then(p=>{if(active)applyTheme(p);}).catch(()=>{});else applyTheme();return()=>{active=false;};},[user?.id]);
 async function promote(){if(!draft.current)return null;const {document,files}=draft.current;const result=files.length?await api.importProject(document,files):await api.createProject(document);draft.current=null;return '/editor/'+result.id;}
 async function handleSaveGuest(document,urls={}){const files=[];for(const a of document.assets||[]){if(!urls[a.id])throw Error('Missing imported asset: '+a.name);const response=await fetch(urls[a.id]);if(!response.ok)throw Error('Could not read '+a.name);files.push({assetId:a.id,file:new File([await response.blob()],a.name,{type:a.mime||a.type||'application/octet-stream'})});}draft.current={document:structuredClone(document),files};if(api.user){const path=await promote();nav(path);}else nav('/signup');}
 const protect=children=><Protected ready={ready} user={user}>{children}</Protected>;
 const routeTree=<Routes location={location}><Route path="/" element={<Home user={user}/>}/><Route path="/welcome" element={<Home user={user}/>}/><Route path="/templates" element={<Library user={user}/>}/><Route path="/guide" element={<Guide user={user}/>}/><Route path="/about" element={<Guide user={user} about/>}/>{['signin','signup'].map(mode=><Route key={mode} path={'/'+mode} element={<Auth key={mode} mode={mode} hasDraft={!!draft.current} onAuthenticated={promote}/>}/>)}<Route path="/projects/*" element={protect(<Dashboard user={user}/>)}/><Route path="/settings" element={protect(<Settings user={user}/>)}/><Route path="/editor" element={<Navigate replace to="/editor/demo/platformer"/>}/><Route path="/editor/demo/:template" element={<EditorRoute guest user={user} handleSaveGuest={handleSaveGuest}/>}/><Route path="/editor/:id" element={protect(<EditorRoute user={user} handleSaveGuest={handleSaveGuest}/>)}/><Route path="*" element={<NotFound user={user}/>}/></Routes>;
 const editorPath=location.pathname.startsWith('/editor');
 const noGlowPath=editorPath||location.pathname.startsWith('/projects')||location.pathname.startsWith('/settings');
 return <><Scroll/><Suspense fallback={<Loading/>}>{editorPath||reduce||!navigated?routeTree:<div key={location.pathname} className="gf-route-transition gf-route-enter">{routeTree}</div>}</Suspense><MouseGlow enabled={!noGlowPath}/></>;
}
export default function App(){return <BrowserRouter><AppShell/></BrowserRouter>;}
