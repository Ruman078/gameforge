import React,{lazy,Suspense,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {AnimatePresence,motion,useInView,useReducedMotion,useScroll,useSpring,useTransform} from 'framer-motion';
import {ArrowDown,ArrowUpRight,Boxes,ChevronRight,Gamepad2,Layers3,MousePointer2,Play,Workflow} from 'lucide-react';
import {createProject} from '../../../shared/game.js';
import {templates} from '../lib/catalog.js';
import {LinkButton,Logo,Loading} from '../ui/Common.jsx';
import Header from '../ui/Header.jsx';
import TemplateCard from '../ui/TemplateCard.jsx';
import HeroLiveCanvas from '../ui/HeroLiveCanvas.jsx';

const Preview=lazy(()=>import('../engine/Preview.jsx'));
const steps=[
 {number:'01',icon:Layers3,title:'Shape a scene',copy:'Arrange sprites, objects, terrain, and HUD on a live canvas.'},
 {number:'02',icon:Workflow,title:'Give it rules',copy:'Connect keys, collisions, and variables in a visual event editor.'},
 {number:'03',icon:Gamepad2,title:'Play it anywhere',copy:'Test the game in place, then export a standalone HTML5 build.'}
];
function Reveal({as='div',className='',children,reduce=false,delay=0,amount=.24,id}){
 const ref=useRef(null),visible=useInView(ref,{once:false,amount,margin:'-8% 0px -8% 0px'}),Component=motion[as];
 const variants={hidden:{opacity:0,y:34,scale:.985},show:{opacity:1,y:0,scale:1,transition:{duration:.64,delay,ease:[.22,.72,.2,1]}}};
 return <Component ref={ref} id={id} className={className} initial={reduce?false:'hidden'} animate={reduce?'show':visible?'show':'hidden'} variants={variants}>{children}</Component>;
}

export function Footer(){return <footer className="gf-footer"><Logo/><span>Imagine. Build. Play.</span><nav><Link to="/guide">Documentation</Link><Link to="/guide#shortcuts">Shortcuts</Link><Link to="/about#privacy">Privacy</Link><Link to="/about#credits">Credits</Link></nav></footer>;}

export default function Home({user}) {
 const [preview,setPreview]=useState(null),[active,setActive]=useState(templates[0]),reduce=useReducedMotion();
 const tabRefs=useRef([]);
 const {scrollYProgress}=useScroll(),pageProgress=useSpring(scrollYProgress,{stiffness:130,damping:28,restDelta:.001});
 const launch=()=>setPreview({project:createProject({template:active.key}),fullscreen:true});
 const lineMotion=delay=>reduce?{}:{initial:{y:'110%',opacity:0},animate:{y:0,opacity:1},transition:{duration:.46,delay,ease:[.22,.72,.2,1]}};
 const onTabKeyDown=(index,event)=>{
  const last=templates.length-1;
  let nextIndex=index;
  if(event.key==='ArrowRight'||event.key==='ArrowDown')nextIndex=index===last?0:index+1;
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp')nextIndex=index===0?last:index-1;
  else if(event.key==='Home')nextIndex=0;
  else if(event.key==='End')nextIndex=last;
  else return;
  event.preventDefault();
  setActive(templates[nextIndex]);
  tabRefs.current[nextIndex]?.focus();
 };
 return <div className="gf-site"><motion.div className="gf-scroll-progress" aria-hidden="true" style={{scaleX:pageProgress}}/><Header user={user}/><main className="site-main gf-home">
  <section className="hero gf-hero">
   <motion.div className="hero-copy" initial={reduce?false:{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.42,ease:[.22,.72,.2,1]}}>
    <div className="engine-label"><span className="pixel-star"/>A 2D game studio in your browser</div>
    <h1 className="hero-title"><span className="hero-title-line"><motion.span className="hero-title-word" {...lineMotion(.05)}>Build</motion.span>{' '}<motion.span className="hero-title-word" {...lineMotion(.1)}>a</motion.span>{' '}<motion.span className="hero-title-word" {...lineMotion(.15)}>world.</motion.span></span><span className="hero-title-line accent"><motion.span className="hero-title-word" {...lineMotion(.22)}>Make</motion.span>{' '}<motion.span className="hero-title-word" {...lineMotion(.27)}>it</motion.span>{' '}<motion.span className="hero-title-word" {...lineMotion(.32)}>playable.</motion.span></span></h1>
    <p>Shape scenes, connect visual events, and playtest inside a real browser engine. Open a live starter or build from an empty canvas.</p>
    <div className="hero-actions"><LinkButton to={'/editor/demo/'+active.key} title={'Edit '+active.title+' in editor'} aria-label={'Start creating — Edit '+active.title+' scene'}><Boxes size={16}/>Start creating<ArrowUpRight size={15}/></LinkButton><button type="button" className="gf-button ghost" onClick={launch}><Play size={15} fill="currentColor"/>Play it</button></div>
    <div className="hero-proof"><span><i/>Runs in your browser</span><b/><span>Exports one HTML5 file</span><b/><span>No install</span></div>
   </motion.div>
   <motion.div className="hero-showcase" initial={reduce?false:{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} transition={{duration:.42,delay:.08,ease:[.22,.72,.2,1]}}>
    <div className="showcase-window">
     <button type="button" className="showcase-play" aria-label={'Play '+active.title+' in fullscreen preview'} onClick={launch}><Play size={15} fill="currentColor"/></button>
     <HeroLiveCanvas item={active} reducedMotion={reduce}/>
     <div className="float-chip" aria-label="Edit this scene"><span className="float-icon"><Layers3 size={14}/></span><span>Every scene is editable</span></div>
     <div className="showcase-label" style={{'--showcase-accent':active.color}}><span>{active.genre}</span><b>{active.title}</b></div>
     <div className="showcase-status"><i/>{reduce?'Static preview':'Live engine'}</div>
    </div>
    <div className="hero-picker" role="tablist" aria-label="Starter game scenes">{templates.map((item,index)=>{const selected=item.key===active.key;return <button key={item.key} ref={el=>{tabRefs.current[index]=el;}} type="button" role="tab" aria-selected={selected} tabIndex={selected?0:-1} onClick={()=>setActive(item)} onKeyDown={e=>onTabKeyDown(index,e)} style={{'--picker-accent':item.color}}><span aria-hidden="true"/>{item.title}</button>;})}</div>
   </motion.div>
  </section>

  <Reveal as="section" className="feature-rail gf-feature-reveal" id="features" reduce={reduce}>
   {[[MousePointer2,'Visual scene editor','Build with drag and drop'],[Workflow,'Visual events','Bring your game to life'],[Gamepad2,'Instant playtest','Run your world in one click'],[Boxes,'HTML5 export','Take your game anywhere']].map(([Icon,name,copy])=><Link key={name} to="/guide#features"><span className="rail-icon"><Icon size={19}/></span><div><b>{name}</b><small>{copy}</small></div><ChevronRight className="rail-arrow" size={14}/></Link>)}
  </Reveal>

  <section className="template-section gf-template-section" id="templates"><Reveal as="div" className="section-bar" reduce={reduce}><div><div className="section-kicker"><span/>Start somewhere</div><h2>Pick a world to make yours<span>.</span></h2><p>Each starter opens as a real, editable GameForge project.</p></div><Link className="text-action" to="/templates">Browse all templates<ChevronRight size={14}/></Link></Reveal>
   <div className="template-grid">{templates.map((item,index)=><Reveal key={item.key} className="template-reveal" reduce={reduce} delay={index*.075} amount={.22}><TemplateCard item={item}/></Reveal>)}</div>
  </section>

  <Reveal as="section" className="how-section" reduce={reduce} amount={.16}>
   <div className="how-heading"><div className="section-kicker"><span/>A simple loop</div><h2>Make a little.<br/><em>Play a lot.</em></h2><p>GameForge keeps making and testing in one quick loop, so your next idea is always close.</p><LinkButton to={user?'/projects/new':'/signup'} tone="secondary">Open your studio<ArrowUpRight size={15}/></LinkButton></div>
   <div className="how-steps">{steps.map(({number,icon:Icon,title,copy},index)=><Reveal as="article" key={number} className="how-step-reveal" reduce={reduce} delay={index*.1} amount={.3}><span className="step-number">{number}</span><i><Icon size={19}/></i><h3>{title}</h3><p>{copy}</p><div className="step-track"><span style={{'--step-progress':(index+1)*33.3+'%'}}/></div></Reveal>)}</div>
  </Reveal>

  <Reveal as="section" className="closing-banner" reduce={reduce} amount={.2}><div><div className="section-kicker"><span/>Ready when you are</div><h2>Make the game you<br/>want to play.</h2></div><div><LinkButton to={user?'/projects/new':'/signup'}>Start building<ArrowUpRight size={16}/></LinkButton><Link to="/editor/demo/platformer">Explore a playable project<ChevronRight size={15}/></Link></div></Reveal>
 </main><Footer/>{preview&&<Suspense fallback={<Loading>Starting game…</Loading>}><Preview project={preview.project} fullscreen={preview.fullscreen} assetUrls={{}} onClose={()=>setPreview(null)} onLog={()=>{}}/></Suspense>}</div>;
}
