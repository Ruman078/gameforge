import React,{useEffect,useRef,useState,lazy,Suspense} from 'react';
import {SpeedInsights} from '@vercel/speed-insights/react';
import {BrowserRouter,Routes,Route,Navigate,useLocation,useNavigate} from 'react-router-dom';
import NotFound from '../pages/NotFound.jsx';
import {api} from '../lib/api.js';
import {EditorLoading,Loading} from '../ui/Common.jsx';
import {applyTheme} from '../lib/theme.js';
import {useReducedMotion} from '../lib/motion.js';
const loadAuth=()=>import('../pages/Auth.jsx'),loadRecovery=()=>import('../pages/PasswordRecovery.jsx'),loadDashboard=()=>import('../pages/Dashboard.jsx'),loadLibrary=()=>import('../pages/Library.jsx'),loadGuide=()=>import('../pages/Guide.jsx'),loadSettings=()=>import('../pages/Settings.jsx'),loadEditorRoute=()=>import('./EditorRoute.jsx'),loadHome=()=>import('../pages/Home.jsx');
const loadLegal=()=>import('../pages/Legal.jsx');
const LazyHome=lazy(loadHome),LazyAuth=lazy(loadAuth),LazyDashboard=lazy(loadDashboard),LazyLibrary=lazy(loadLibrary),LazyGuide=lazy(loadGuide),LazySettings=lazy(loadSettings),LazyEditorRoute=lazy(loadEditorRoute);
const LazyForgotPassword=lazy(async()=>({default:(await loadRecovery()).ForgotPasswordPage}));
const LazyResetPassword=lazy(async()=>({default:(await loadRecovery()).ResetPasswordPage}));
const LazyLegal=lazy(loadLegal);
const ROUTE_TITLES={
  '/':'GameForge — Build & Export 2D Browser Games Visually',
  '/welcome':'GameForge — Build & Export 2D Browser Games Visually',
  '/templates':'Starter Templates — GameForge',
  '/guide':'Documentation — GameForge',
  '/about':'About — GameForge',
  '/terms':'Terms of Service — GameForge',
  '/privacy':'Privacy Notice — GameForge',
  '/signin':'Sign in — GameForge',
  '/signup':'Create account — GameForge',
  '/forgot-password':'Reset your password — GameForge',
  '/reset-password':'Choose a new password — GameForge',
  '/projects':'Project library — GameForge',
  '/projects/new':'New project — GameForge',
  '/settings':'Account settings — GameForge'
};
function Scroll(){const {pathname,hash}=useLocation();useEffect(()=>{if(typeof document!=='undefined'){document.title=ROUTE_TITLES[pathname]||(pathname.startsWith('/editor')?'Editor — GameForge':'GameForge');}if(!hash){window.scrollTo(0,0);return;}let timer=setInterval(()=>{const el=document.getElementById(decodeURIComponent(hash.slice(1)));if(el){el.scrollIntoView();clearInterval(timer);}},40);const stop=setTimeout(()=>clearInterval(timer),2000);return()=>{clearInterval(timer);clearTimeout(stop);};},[pathname,hash]);return null;}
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
function Protected({ready,user,children,loading}){const loc=useLocation();return !ready?(loading||<Loading>Restoring session…</Loading>):user?children:<Navigate to="/signin" replace state={{from:loc.pathname}}/>;}
export function AppShell({prerendered={}}){
 const [user,setUser]=useState(api.user),[ready,setReady]=useState(false),[projectBootstrap,setProjectBootstrap]=useState(null),[hydrated,setHydrated]=useState(false),nav=useNavigate(),draft=useRef(null),focusRequest=useRef(null),location=useLocation(),reduce=useReducedMotion(),firstPath=useRef(location.pathname),[navigated,setNavigated]=useState(false);
 const Home=prerendered.Home||LazyHome;
 const Legal=prerendered.Legal||LazyLegal;
 const Auth=prerendered.Auth||LazyAuth;
 const ForgotPassword=prerendered.ForgotPassword||LazyForgotPassword;
 const ResetPassword=prerendered.ResetPassword||LazyResetPassword;
 const Dashboard=prerendered.Dashboard||LazyDashboard;
 const Library=prerendered.Library||LazyLibrary;
 const Guide=prerendered.Guide||LazyGuide;
 const Settings=prerendered.Settings||LazySettings;
 const EditorRoute=prerendered.EditorRoute||LazyEditorRoute;
 useEffect(()=>{if(location.pathname.startsWith('/projects'))loadDashboard();else if(location.pathname==='/settings')loadSettings();else if(location.pathname.startsWith('/editor'))loadEditorRoute();},[location.pathname]);
 useEffect(()=>{setHydrated(true);},[]);
 useEffect(()=>{if(location.pathname!==firstPath.current)setNavigated(true);},[location.pathname]);
 useEffect(()=>{if(!location.state?.focusCreateProject||focusRequest.current===location.key)return;focusRequest.current=location.key;const frame=window.requestAnimationFrame(()=>{document.querySelector('[data-create-project]')?.focus({preventScroll:true});nav(location.pathname,{replace:true,state:null});});return()=>window.cancelAnimationFrame(frame);},[location.key,location.pathname,location.state,nav]);
  useEffect(()=>{let active=true;const off=api.subscribe(setUser);(async()=>{try{const restored=await api.restore();if(restored&&firstPath.current.startsWith('/projects')){try{const projects=await api.listProjects();if(active)setProjectBootstrap({userId:restored.id,projects});}catch(error){if(active)setProjectBootstrap({userId:restored.id,error:error.message});}}}catch(error){/* A missing or expired session is the normal signed-out startup state. */}finally{if(active)setReady(true);}})();return()=>{active=false;off();};},[]);
  useEffect(()=>{let active=true;if(user)api.getPrefs().then(p=>{if(active)applyTheme(p);}).catch(()=>{/* Preferences are optional; keep the current theme. */});else applyTheme();return()=>{active=false;};},[user?.id]);
 async function promote(){if(!draft.current)return null;const {document,files}=draft.current;const result=files.length?await api.importProject(document,files):await api.createProject(document);draft.current=null;return '/editor/'+result.id;}
 async function handleSaveGuest(document,urls={}){const files=[];for(const a of document.assets||[]){if(!urls[a.id])throw Error('Missing imported asset: '+a.name);const response=await fetch(urls[a.id]);if(!response.ok)throw Error('Could not read '+a.name);files.push({assetId:a.id,file:new File([await response.blob()],a.name,{type:a.mime||a.type||'application/octet-stream'})});}draft.current={document:structuredClone(document),files};if(api.user){const path=await promote();nav(path);}else nav('/signup');}
 const protect=(children,loading)=><Protected ready={ready} user={user} loading={loading}>{children}</Protected>;
 const initialProjects=projectBootstrap?.userId===user?.id?projectBootstrap:null;
 const DemoEditor=prerendered.EditorDemo&&!hydrated?prerendered.EditorDemo:EditorRoute;
 const routeTree=<Routes location={location}><Route path="/" element={<Home user={user}/>}/><Route path="/welcome" element={<Home user={user}/>}/><Route path="/templates" element={<Library user={user}/>}/><Route path="/guide" element={<Guide user={user}/>}/><Route path="/about" element={<Guide user={user} about/>}/><Route path="/terms" element={<Legal user={user} kind="terms"/>}/><Route path="/privacy" element={<Legal user={user} kind="privacy"/>}/>{['signin','signup'].map(mode=><Route key={mode} path={'/'+mode} element={<Auth key={mode} mode={mode} hasDraft={!!draft.current} onAuthenticated={promote}/>}/>)}<Route path="/forgot-password" element={<ForgotPassword/>}/><Route path="/reset-password" element={<ResetPassword/>}/><Route path="/projects/*" element={protect(<Dashboard user={user} initialProjects={initialProjects}/>,<Dashboard user={null} sessionReady={false} initialProjects={null}/>)}/><Route path="/settings" element={protect(<Settings user={user}/>)}/><Route path="/editor" element={<Navigate replace to="/editor/demo/platformer"/>}/><Route path="/editor/demo/:template" element={<DemoEditor guest user={user} handleSaveGuest={handleSaveGuest}/>}/><Route path="/editor/:id" element={protect(<EditorRoute user={user} handleSaveGuest={handleSaveGuest}/>,<EditorLoading/>)}/><Route path="*" element={<NotFound user={user}/>}/></Routes>;
 const editorPath=location.pathname.startsWith('/editor');
 const noGlowPath=editorPath||location.pathname.startsWith('/projects')||location.pathname.startsWith('/settings');
 return <><Scroll/><Suspense fallback={editorPath?<EditorLoading/>:<Loading/>}>{editorPath||reduce||!navigated?routeTree:<div key={location.pathname} className="gf-route-transition gf-route-enter">{routeTree}</div>}</Suspense><MouseGlow enabled={!noGlowPath}/></>;
}
export default function App({prerendered}){return <BrowserRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><AppShell prerendered={prerendered}/><SpeedInsights/></BrowserRouter>;}
