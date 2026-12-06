import React,{useEffect,useRef,useState} from 'react';
import {Play,Pause,RotateCcw,Square,Maximize,ScanLine,Gamepad2,Activity,Volume2,VolumeX} from 'lucide-react';
import { loadPhaser, mediaMap } from './media.js';
import { createRuntime } from './runtime.js';
import './preview.css';

export default function Preview({project,assetUrls={},onClose,onLog,startSceneId,fullscreen=false}) {
  const shell=useRef(null),mount=useRef(null),runtime=useRef(null),snapshot=useRef(null),closeRef=useRef(onClose);
  const [restart,setRestart]=useState(0),[ready,setReady]=useState(false),[paused,setPaused]=useState(false),[muted,setMuted]=useState(false),[debug,setDebug]=useState(false),[stats,setStats]=useState(null),[snapshotDebug,setSnapshotDebug]=useState(null),[error,setError]=useState('');
  if(!snapshot.current)snapshot.current={project:structuredClone(project),urls:mediaMap(project,assetUrls),startSceneId};
  closeRef.current=onClose;
  useEffect(()=>{
    let alive=true;const previous=document.activeElement;const host=mount.current;
    host?.focus();setReady(false);setPaused(false);setStats(null);setSnapshotDebug(null);setError('');
    loadPhaser().then(Phaser=>{
      if(!alive)return;const s=snapshot.current;
      runtime.current=createRuntime(Phaser,host,s.project,s.urls,{startSceneId:s.startSceneId,debug,onLog,
        onPauseChange:next=>{if(alive)setPaused(next);},
        onReady:()=>{if(alive){setReady(true);runtime.current?.mute(muted);}},
        onStats:next=>{if(alive){setStats(next);if(debug)setSnapshotDebug(runtime.current?.inspect()||null);}}});
    }).catch(e=>{if(alive)setError(e.message);});
    const key=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRef.current?.();}
      if(e.key==='Tab' &&shell.current){
        const els=[...shell.current.querySelectorAll('button:not(:disabled),[tabindex="0"]')];
        if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1)?.focus();}
        else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0]?.focus();}
      }
    };document.addEventListener('keydown',key,true);
    return ()=>{alive=false;document.removeEventListener('keydown',key,true);runtime.current?.destroy();runtime.current=null;previous?.focus?.();};
  },[restart]);
  function pause(){if(paused)runtime.current?.resume();else runtime.current?.pause();mount.current?.focus();}
  function toggleMute(){const next=!muted;setMuted(next);runtime.current?.mute(next);mount.current?.focus();}
  function toggleDebug(){const next=!debug;runtime.current?.debug(next);setDebug(next);setSnapshotDebug(next?runtime.current?.inspect()||null:null);mount.current?.focus();}
  async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.current.requestFullscreen();}catch(e){setError(e.message);}}
  const hasPauseHud=project.scenes.some(s=>s.objects.some(o=>o.type==='hud'&&o.hud?.showWhen==='paused'));
  const keys=project.gameType==='arcade'?'Arrows / WASD move    ·    Space fire':project.gameType==='runner'?'W / ↑ / Space jump (hold = higher)    ·    S / ↓ crouch':project.gameType==='top-down'?'Arrows / WASD move    ·    Gather lanterns & evade enemies':'Arrows / WASD move    ·    Space / W / ↑ jump';
  return <div className={'gf-playbackdrop'+(fullscreen?' is-fullscreen':'')}><section ref={shell} className="gf-playwindow" role="dialog" aria-modal="true" aria-label={'Playtest '+project.name}>
    <header className="gf-playhead"><i><Gamepad2 size={19}/></i><div><small>GAME PREVIEW</small><strong>{project.name}</strong></div><span className="gf-playstate"><b/>{paused?'Paused':ready?'Running':'Loading'}</span>
    <nav aria-label="Preview controls"><button title={paused?'Resume':'Pause'} aria-label={paused?'Resume preview':'Pause preview'} disabled={!ready} onClick={pause}>{paused?<Play size={15}/>:<Pause size={15}/>}</button><button title={muted?'Unmute audio':'Mute audio'} aria-label={muted?'Unmute audio':'Mute audio'} aria-pressed={muted} disabled={!ready} onClick={toggleMute}>{muted?<VolumeX size={15}/>:<Volume2 size={15}/>}</button><button title="Restart" aria-label="Restart preview" onClick={()=>setRestart(n=>n+1)}><RotateCcw size={15}/></button><button title="Debug outlines" aria-label="Debug outlines" aria-pressed={debug} onClick={toggleDebug}><ScanLine size={16}/></button><button title="Fullscreen" aria-label="Fullscreen preview" onClick={full}><Maximize size={15}/></button><button className="gf-playstop" onClick={onClose}><Square size={13}/> Stop</button></nav></header>
    <div className="gf-playstage"><div ref={mount} className="gf-phasermount" tabIndex="0" aria-label="Game canvas"/>{(!ready||error||(paused&&!hasPauseHud))&&<div className="gf-playmessage" role="status">{error|| (paused?'Paused':'Loading game…')}</div>}
    {debug&&stats&&<div className="gf-playdebug"><b>{stats.scene}</b><span>{stats.objects} objects · {stats.bodies} bodies</span>{Object.entries(stats.variables).map(([k,v])=><span key={k}>{k} = {String(v)}</span>)}{snapshotDebug?.entities?.slice(0,8).map(e=><span key={e.id} className="gf-debugrow">{e.name||e.tag||e.id.slice(0,6)}: ({e.x}, {e.y}) v({e.vx}, {e.vy})</span>)}</div>}</div>
    <footer className="gf-playfoot"><span><Gamepad2 size={14}/>{keys}</span><span><Activity size={13}/>{stats?stats.fps+' FPS':'Starting'}<em>Esc to stop</em></span></footer>
  </section></div>;
}
