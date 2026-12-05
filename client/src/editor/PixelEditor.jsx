import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Download,Eraser,Grid3x3,PaintBucket,Pencil,Pipette,Plus,Redo2,Trash2,Undo2} from 'lucide-react';
import {Dialog,Field,Tool} from './controls.jsx';

const palette=['#000000','#ffffff','#8b5cf6','#38bdf8','#22c55e','#facc15','#fb923c','#ef4444','#ec4899','#a16207','#64748b','#1e293b'];
const sizes=[16,32,64];

function createBuffer(size){return new Uint8ClampedArray(size*size*4);}
function hexToRgba(hex){
 const n=parseInt(hex.slice(1),16);
 return [(n>>16)&255,(n>>8)&255,n&255,255];
}
function rgbaToHex(r,g,b){return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');}

export function PixelEditor({onSaveAsset,onClose}){
 const [size,setSize]=useState(32),[name,setName]=useState('sprite.png'),[tool,setTool]=useState('pencil');
 const [color,setColor]=useState('#8b5cf6'),[showGrid,setShowGrid]=useState(true),[zoom,setZoom]=useState(10);
 const [pixels,setPixels]=useState(()=>createBuffer(32)),[past,setPast]=useState([]),[future,setFuture]=useState([]);
 const [busy,setBusy]=useState(false);
 const canvas=useRef(null),drawing=useRef(false),snapshot=useRef(null);

 const draw=useCallback(()=>{
  const el=canvas.current;if(!el)return;
  const ctx=el.getContext('2d');
  const img=new ImageData(new Uint8ClampedArray(pixels),size,size);
  ctx.putImageData(img,0,0);
 },[pixels,size]);

 useEffect(()=>{draw();},[draw]);

 function resizeCanvas(nextSize){
  setSize(nextSize);setPixels(createBuffer(nextSize));setPast([]);setFuture([]);
  setZoom(nextSize===16?16:nextSize===32?10:6);
 }
 function commit(next){
  setPast(p=>[...p.slice(-29),new Uint8ClampedArray(pixels)]);
  setFuture([]);
  setPixels(next);
 }
 function undo(){if(!past.length)return;const prev=past.at(-1);setFuture(f=>[...f,new Uint8ClampedArray(pixels)]);setPast(p=>p.slice(0,-1));setPixels(prev);}
 function redo(){if(!future.length)return;const next=future.at(-1);setPast(p=>[...p,new Uint8ClampedArray(pixels)]);setFuture(f=>f.slice(0,-1));setPixels(next);}

 function point(e){
  const r=canvas.current.getBoundingClientRect();
  return {x:Math.floor(((e.clientX-r.left)/r.width)*size),y:Math.floor(((e.clientY-r.top)/r.height)*size)};
 }
 function paintAt(buf,x,y,rgba){
  if(x<0||y<0||x>=size||y>=size)return;
  const i=(y*size+x)*4;
  buf[i]=rgba[0];buf[i+1]=rgba[1];buf[i+2]=rgba[2];buf[i+3]=rgba[3];
 }
 function flood(buf,sx,sy,rgba){
  if(sx<0||sy<0||sx>=size||sy>=size)return;
  const si=(sy*size+sx)*4,target=[buf[si],buf[si+1],buf[si+2],buf[si+3]];
  if(target.every((v,i)=>v===rgba[i]))return;
  const queue=[[sx,sy]],seen=new Set();
  while(queue.length){
   const [x,y]=queue.pop(),k=y*size+x;
   if(x<0||y<0||x>=size||y>=size||seen.has(k))continue;
   const i=k*4;
   if(buf[i]!==target[0]||buf[i+1]!==target[1]||buf[i+2]!==target[2]||buf[i+3]!==target[3])continue;
   seen.add(k);
   paintAt(buf,x,y,rgba);
   queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
 }
 function down(e){
  if(e.button!==0)return;
  const {x,y}=point(e);
  if(x<0||y<0||x>=size||y>=size)return;
  if(tool==='pick'){
   const i=(y*size+x)*4;
   if(pixels[i+3]>0)setColor(rgbaToHex(pixels[i],pixels[i+1],pixels[i+2]));
   setTool('pencil');
   return;
  }
  const rgba=tool==='eraser'?[0,0,0,0]:hexToRgba(color);
  if(tool==='fill'){
   const next=new Uint8ClampedArray(pixels);
   flood(next,x,y,rgba);
   commit(next);
   return;
  }
  e.currentTarget.setPointerCapture(e.pointerId);
  drawing.current=true;
  snapshot.current=new Uint8ClampedArray(pixels);
  const next=new Uint8ClampedArray(pixels);
  paintAt(next,x,y,rgba);
  setPixels(next);
 }
 function move(e){
  if(!drawing.current)return;
  const {x,y}=point(e);
  const rgba=tool==='eraser'?[0,0,0,0]:hexToRgba(color);
  setPixels(prev=>{const next=new Uint8ClampedArray(prev);paintAt(next,x,y,rgba);return next;});
 }
 function up(){
  if(!drawing.current)return;
  drawing.current=false;
  if(snapshot.current){
   setPast(p=>[...p.slice(-29),snapshot.current]);
   setFuture([]);
   snapshot.current=null;
  }
 }
 async function exportPng(insert){
  if(busy)return;
  setBusy(true);
  try{
   const blob=await new Promise(resolve=>canvas.current.toBlob(resolve,'image/png'));
   const safeName=(name.trim().replace(/[^\w.-]/g,'_')||'sprite').replace(/\.png$/i,'')+'.png';
   if(insert){
    await onSaveAsset(new File([blob],safeName,{type:'image/png'}));
    onClose();
   }else{
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=safeName;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
   }
  }finally{setBusy(false);}
 }

 return <Dialog title="Pixel art editor" wide onClose={onClose}>
  <div className="gf-pixelbar">
   <Tool label="Pencil" icon={Pencil} active={tool==='pencil'} onClick={()=>setTool('pencil')}/>
   <Tool label="Eraser" icon={Eraser} active={tool==='eraser'} onClick={()=>setTool('eraser')}/>
   <Tool label="Fill" icon={PaintBucket} active={tool==='fill'} onClick={()=>setTool('fill')}/>
   <Tool label="Color picker" icon={Pipette} active={tool==='pick'} onClick={()=>setTool('pick')}/>
   <Tool label="Toggle grid" icon={Grid3x3} active={showGrid} onClick={()=>setShowGrid(g=>!g)}/>
   <Tool label="Undo" icon={Undo2} disabled={!past.length} onClick={undo}/>
   <Tool label="Redo" icon={Redo2} disabled={!future.length} onClick={redo}/>
   <Tool label="Clear canvas" icon={Trash2} onClick={()=>commit(createBuffer(size))}/>
   <select aria-label="Canvas size" value={size} onChange={e=>resizeCanvas(Number(e.target.value))}>{sizes.map(s=><option key={s} value={s}>{s} × {s}</option>)}</select>
   <select aria-label="Zoom" value={zoom} onChange={e=>setZoom(Number(e.target.value))}>{[6,8,10,12,16].map(z=><option key={z} value={z}>{z}× zoom</option>)}</select>
  </div>
  <div className="gf-pixelwork">
   <div className="gf-pixelstage">
    <div className="gf-pixelboard" style={{width:size*zoom,height:size*zoom,'--cell':zoom+'px'}}>
     <canvas ref={canvas} width={size} height={size} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}/>
     {showGrid&&<div className="gf-pixelgrid"/>}
    </div>
   </div>
   <div className="gf-pixelside">
    <Field label="File name"><input value={name} onChange={e=>setName(e.target.value)} maxLength={64}/></Field>
    <Field label="Active color"><input type="color" value={color} onChange={e=>setColor(e.target.value)}/></Field>
    <div className="gf-palette">{palette.map(swatch=><button key={swatch} type="button" aria-label={'Color '+swatch} className={color.toLowerCase()===swatch?'is-active':''} style={{background:swatch}} onClick={()=>{setColor(swatch);if(tool==='eraser')setTool('pencil');}}/>)}</div>
   </div>
  </div>
  <footer>
   <button type="button" onClick={()=>exportPng(false)} disabled={busy}><Download size={13}/>Download PNG</button>
   <button type="button" onClick={onClose}>Cancel</button>
   <button type="button" className="gf-primary" onClick={()=>exportPng(true)} disabled={busy}><Plus size={13}/>{busy?'Saving…':'Save to project'}</button>
  </footer>
 </Dialog>;
}
