import React,{useEffect,useState} from 'react';
import {Plus,Film,Play,Pause,Trash2,ChevronLeft,ChevronRight,Grid3x3} from 'lucide-react';
import {textureUrl} from '../../../shared/game.js';
import {tilesetGrid} from '../../../shared/tilemap.js';
import {Tool,Field,NumberField} from './controls.jsx';

function FrameThumb({frame,clip,art,assetUrls,size=32}){
 const url=clip?.sheet?(clip.assetId?assetUrls[clip.assetId]:textureUrl(clip.texture)):(frame?.assetId?assetUrls[frame.assetId]:textureUrl(frame?.texture));
 const [sheet,setSheet]=useState(null);
 useEffect(()=>{
  if(!clip?.sheet||!url){setSheet(null);return;}
  const img=new Image();let stale=false;
  img.onload=()=>{if(!stale)setSheet({w:img.naturalWidth,h:img.naturalHeight});};
  img.src=url;return()=>{stale=true;};
 },[clip?.sheet,url]);
 if(!url)return <Film size={14}/>;
 if(clip?.sheet&&sheet){
  const fw=Math.max(1,clip.frameWidth||32),fh=Math.max(1,clip.frameHeight||32),margin=Math.max(0,clip.margin||0),spacing=Math.max(0,clip.spacing||0);
  const grid=tilesetGrid(sheet.w,sheet.h,fw,fh,margin,spacing);
  const idx=Math.max(0,Math.min(grid.count-1,frame?.frame|0));
  const col=idx%Math.max(1,grid.columns),row=Math.floor(idx/Math.max(1,grid.columns));
  const scale=Math.min(size/fw,size/fh);
  return <span style={{display:'inline-block',width:fw*scale,height:fh*scale,backgroundImage:`url("${url}")`,backgroundRepeat:'no-repeat',backgroundSize:`${sheet.w*scale}px ${sheet.h*scale}px`,backgroundPosition:`${-(margin+col*(fw+spacing))*scale}px ${-(margin+row*(fh+spacing))*scale}px`,imageRendering:'pixelated'}}/>;
 }
 return <img src={url} alt="" style={{maxWidth:size,maxHeight:size}}/>;
}

export function Animations({doc,scene,store,art,assetUrls,selected}){
 const [clipId,setClipId]=useState(doc.animations?.[0]?.id),[source,setSource]=useState('hero'),[playing,setPlaying]=useState(false),[frame,setFrame]=useState(0),[sheetInfo,setSheetInfo]=useState(null);
 const clips=doc.animations||[],clip=clips.find(c=>c.id===clipId)||clips[0];const frames=clip?.frames||[];
 const edit=fn=>store.getState().commit(d=>{d.animations ||= [];const c=d.animations.find(c=>c.id===clip?.id);fn(d,c)},'Edited animation');
 useEffect(()=>{setFrame(0);setPlaying(false)},[clip?.id]);
 useEffect(()=>{if(!playing||!frames.length)return;const timer=setInterval(()=>setFrame(i=>{if(i+1>=frames.length&&clip.loop===false){setPlaying(false);return frames.length-1}return (i+1)%frames.length}),1000/Math.max(1,clip.fps||8));return()=>clearInterval(timer)},[playing,clip?.fps,clip?.loop,frames.length]);
 const sheetSource=clip?.sheet?(clip.assetId?assetUrls[clip.assetId]:textureUrl(clip.texture)):'';
 useEffect(()=>{
  if(!sheetSource){setSheetInfo(null);return;}
  const img=new Image();let stale=false;
  img.onload=()=>{if(!stale)setSheetInfo({w:img.naturalWidth,h:img.naturalHeight});};
  img.src=sheetSource;return()=>{stale=true;};
 },[sheetSource]);
 const selectedSprites=selected.filter(id=>scene.objects.some(o=>o.id===id&&o.type==='sprite'));
 const newClip=()=>{const id=crypto.randomUUID();edit(d=>d.animations.push({id,name:'Animation '+(clips.length+1),fps:8,loop:true,frames:[]}));setClipId(id)};
 const activeFrame=frames[Math.min(frame,Math.max(0,frames.length-1))];
 const sheetGrid=clip?.sheet&&sheetInfo?tilesetGrid(sheetInfo.w,sheetInfo.h,Math.max(1,clip.frameWidth||32),Math.max(1,clip.frameHeight||32),Math.max(0,clip.margin||0),Math.max(0,clip.spacing||0)):null;
 const shiftFrame=dir=>{if(frames.length<2)return;const target=frame+dir;if(target<0||target>=frames.length)return;edit((_,c)=>{[c.frames[frame],c.frames[target]]=[c.frames[target],c.frames[frame]];});setFrame(target);};
 return <div className="gf-anims"><div className="gf-dockbar"><Film size={14}/><select value={clip?.id||''} aria-label="Animation" onChange={e=>setClipId(e.target.value)}>{!clips.length&&<option value="">No animations</option>}{clips.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="gf-import" onClick={newClip}><Plus size={13}/>New clip</button></div>
 {clip?<div className="gf-animlayout"><div className="gf-animcontent"><div className="gf-animcontrols"><Field label="Clip name"><input value={clip.name} onChange={e=>edit((_,c)=>{c.name=e.target.value})}/></Field><NumberField label="FPS" value={clip.fps} min={1} max={60} onChange={v=>edit((_,c)=>{c.fps=v})}/><label><input type="checkbox" checked={clip.loop!==false} onChange={e=>edit((_,c)=>{c.loop=e.target.checked})}/>Loop</label><label><input type="checkbox" checked={!!clip.sheet} onChange={e=>edit((_,c)=>{c.sheet=e.target.checked;if(e.target.checked){c.frameWidth=c.frameWidth||32;c.frameHeight=c.frameHeight||32;c.margin=c.margin||0;c.spacing=c.spacing||0;if(!c.assetId&&!c.texture)c.texture=source;c.frames=[];}else{c.frames=[];}})}/><Grid3x3 size={12}/>Sprite sheet</label><Tool label="Delete clip" icon={Trash2} onClick={()=>edit(d=>{d.animations=d.animations.filter(c=>c.id!==clip.id);d.scenes.forEach(s=>s.objects.forEach(o=>{if(o.animationId===clip.id)o.animationId=null}))})}/></div>
 {clip.sheet&&<div className="gf-animcontrols gf-sheetcfg"><Field label="Sheet source"><select aria-label="Sprite sheet source" value={clip.assetId||clip.texture||''} onChange={e=>edit((_,c)=>{const val=e.target.value;const isBuiltIn=['hero-sheet','flyer-sheet'].includes(val)||art.some(a=>a.texture===val);c.assetId=isBuiltIn?null:val;c.texture=isBuiltIn?val:null;c.frames=[];})}><option value="hero-sheet">Wayfarer spritesheet</option><option value="flyer-sheet">Ember flyer spritesheet</option>{art.map(a=><option key={a.texture} value={a.texture}>{a.name}</option>)}{doc.assets.filter(a=>a.mime?.startsWith('image/')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field><NumberField label="Frame W" value={clip.frameWidth||32} min={4} max={512} onChange={v=>edit((_,c)=>{c.frameWidth=Math.round(v)})}/><NumberField label="Frame H" value={clip.frameHeight||32} min={4} max={512} onChange={v=>edit((_,c)=>{c.frameHeight=Math.round(v)})}/><NumberField label="Margin" value={clip.margin||0} min={0} max={128} onChange={v=>edit((_,c)=>{c.margin=Math.round(v)})}/><NumberField label="Spacing" value={clip.spacing||0} min={0} max={128} onChange={v=>edit((_,c)=>{c.spacing=Math.round(v)})}/></div>}
 {clip.sheet&&sheetGrid&&sheetGrid.count>0&&<div className="gf-sheetgrid" aria-label="Sprite sheet frames">{Array.from({length:Math.min(sheetGrid.count,128)},(_,idx)=><button key={idx} type="button" title={'Add frame '+(idx+1)} onClick={()=>edit((_,c)=>c.frames.push({frame:idx}))}><FrameThumb frame={{frame:idx}} clip={clip} art={art} assetUrls={assetUrls} size={26}/><small>{idx+1}</small></button>)}</div>}
 <div className="gf-timeline"><Tool icon={playing?Pause:Play} label={playing?'Pause animation':'Play animation'} disabled={!frames.length} onClick={()=>{setFrame(0);setPlaying(!playing)}}/>{frames.map((f,i)=><button key={i} className={i===frame?'is-active':''} onClick={()=>{setFrame(i);setPlaying(false)}} aria-label={'Frame '+(i+1)}><FrameThumb frame={f} clip={clip} art={art} assetUrls={assetUrls} size={26}/><small>{i+1}</small></button>)}<Tool label="Move frame left" icon={ChevronLeft} disabled={frame<=0} onClick={()=>shiftFrame(-1)}/><Tool label="Move frame right" icon={ChevronRight} disabled={frame>=frames.length-1} onClick={()=>shiftFrame(1)}/>{!clip.sheet&&<><select aria-label="New frame source" value={source} onChange={e=>setSource(e.target.value)}>{art.map(a=><option key={a.texture} value={a.texture}>{a.name}</option>)}{doc.assets.filter(a=>a.mime?.startsWith('image/')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select><Tool label="Append frame" icon={Plus} onClick={()=>edit((_,c)=>c.frames.push(art.some(a=>a.texture===source)?{texture:source}:{assetId:source}))}/></>}<Tool label="Remove current frame" disabled={!frames.length} icon={Trash2} onClick={()=>{edit((_,c)=>c.frames.splice(Math.min(frame,c.frames.length-1),1));setFrame(0)}}/></div>
 <button disabled={!selectedSprites.length||!frames.length} onClick={()=>store.getState().patchObjects(selectedSprites,{animationId:clip.id},'Assigned animation')}>Assign to selected sprite</button></div>
 <div className="gf-animstage">{activeFrame?<><div className="gf-animbox"><FrameThumb frame={activeFrame} clip={clip} art={art} assetUrls={assetUrls} size={56}/></div><small>Frame {frame+1} / {frames.length}</small></>:<small>No frames</small>}</div></div>:<div className="gf-empty">Create a clip to animate a sprite.</div>}</div>
}
