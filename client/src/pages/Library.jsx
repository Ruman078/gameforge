import React,{useState} from 'react';
import Header from '../ui/Header.jsx';
import {templates} from '../lib/catalog.js';
import TemplateCard from '../ui/TemplateCard.jsx';
import Footer from '../ui/Footer.jsx';
import {LayoutGrid,Gamepad2} from 'lucide-react';
import {LinkButton} from '../ui/Common.jsx';
export default function Library({user}){const [filter,setFilter]=useState('All genres');const show=templates.filter(t=>filter==='All genres'||t.genre===filter);return <div className="gf-site"><Header user={user}/><main className="site-main interior"><div className="section-kicker"><span/>Template library</div><h1>Starter templates<span>.</span></h1><p>Explore a playable project. Change the scene, edit its rules, and build your own game.</p><div className="library-filters">{['All genres',...templates.map(t=>t.genre)].map(x=><button key={x} aria-pressed={x===filter} onClick={()=>setFilter(x===filter?'All genres':x)}>{x}</button>)}</div><div className="template-grid">{show.map((i,index)=><TemplateCard key={i.key} item={i} priority={index===0}/>)}</div><div className="start-empty"><div><h3>Start with an empty scene</h3><p>Set up your own objects, physics, and game rules.</p></div><LinkButton tone="secondary" to="/editor/demo/empty">Open blank project</LinkButton></div></main><Footer/></div>;}
