import React from 'react';
import {ChevronDown,Sparkles} from 'lucide-react';
import {Field, NumberField} from './controls.jsx';
import {bounded,particleLimits,particlePreset,presets,readEmitter} from '../../../shared/effects.js';

const labels={rate:'Particles per second',maxParticles:'Maximum particles',lifetime:'Lifetime (ms)',speed:'Speed (px/s)',direction:'Direction (°)',spread:'Spread (°)',gravity:'Gravity Y',scale:'Particle scale',opacity:'Particle opacity',areaWidth:'Area width',areaHeight:'Area height'};
export function ParticleFields({object,doc,patch,art}) {
  const values=readEmitter(object.particles);
  function change(key,value){patch({particles:{...values,[key]:value}});}
  return <details open className="gf-section"><summary><Sparkles size={13}/><strong>Particle emitter</strong><ChevronDown size={12}/></summary><div className="gf-sectionbody">
    <Field label="Preset"><select value={values.preset} onChange={e=>patch({particles:particlePreset(e.target.value)})}>{Object.keys(presets).map(name=><option key={name}>{name}</option>)}</select></Field>
    <Field label="Particle texture"><select value={object.assetId||object.texture||''} onChange={e=>patch(doc.assets.some(a=>a.id===e.target.value)?{assetId:e.target.value,texture:null}:{assetId:null,texture:e.target.value||null})}>
      <option value="">Glow mote</option>{art.map(a=><option key={a.texture} value={a.texture}>{a.name}</option>)}{doc.assets.filter(a=>a.mime?.startsWith('image/')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
    </select></Field>
    <div className="gf-pair" style={{flexWrap:'wrap',display:'grid',gridTemplateColumns:'1fr 1fr'}}>{Object.entries(particleLimits).map(([key,[min,max]])=><NumberField key={key} label={labels[key]} min={min} max={max} step={['scale','opacity'].includes(key)?.01:1} value={values[key]} onChange={v=>change(key,v)}/>)}</div>
    <Field label="Particle tint"><input type="color" value={values.tint} onChange={e=>change('tint',e.target.value)}/></Field>
    <label className="gf-inlinecheck"><input type="checkbox" checked={values.playing} onChange={e=>change('playing',e.target.checked)}/>Emit on scene start</label>
  </div></details>;
}
export function EmitterArt({object,src}) {
  const p=readEmitter(object.particles);
  return <span style={{display:'grid',placeItems:'center',width:'100%',height:'100%',border:'1px dashed '+p.tint,borderRadius:'50%',color:p.tint}}>
    {src?<img alt="" src={src} style={{width:24,height:24,objectFit:'contain'}}/>:<Sparkles size="55%" aria-label="Particle emitter"/>}
  </span>;
}
export function CameraFields({scene,doc,patch}) {
  const camera=scene.camera||{}, write=(key,value)=>patch({camera:{...camera,[key]:value}});
  return <details className="gf-section"><summary><strong>Gameplay camera</strong></summary><div className="gf-sectionbody">
    <div className="gf-pair">{['width','height'].map(k=><NumberField key={k} label={'World '+k} value={scene[k]??doc[k]} min={32} max={16384} onChange={v=>patch({[k]:Math.round(v)})}/>)}</div>
    <div className="gf-pair">{['X','Y'].map((axis,i)=><NumberField key={axis} label={'Center '+axis} value={camera['center'+axis]??doc[i?'height':'width']/2} min={-65536} max={65536} onChange={v=>write('center'+axis,v)}/>)}</div>
    <div className="gf-pair"><NumberField label="Game camera zoom" value={camera.zoom??1} min={.125} max={8} step={.125} onChange={v=>write('zoom',v)}/><NumberField label="Follow smoothing" value={camera.smoothing??1} min={.01} max={1} step={.01} onChange={v=>write('smoothing',v)}/></div>
    <Field label="Follow target"><select value={camera.followId||''} onChange={e=>write('followId',e.target.value||null)}><option value="">Fixed camera</option>{scene.objects.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
    <label className="gf-inlinecheck"><input type="checkbox" checked={!!camera.showBounds} onChange={e=>write('showBounds',e.target.checked)}/>Show game camera frame</label>
  </div></details>;
}
export function CameraFrame({scene,doc,width,height}){
  const c=scene.camera;
  if(!c?.showBounds)return null;
  const zoom=bounded(c.zoom,.125,8,1),w=doc.width/zoom,h=doc.height/zoom;
  const target=scene.objects.find(o=>o.id===c.followId);
  const left=width<w?(width-w)/2:bounded((target?.x??c.centerX??doc.width/2)-w/2,0,width-w,0);
  const top=height<h?(height-h)/2:bounded((target?.y??c.centerY??doc.height/2)-h/2,0,height-h,0);
  return <div aria-label="Gameplay camera bounds" style={{position:'absolute',pointerEvents:'none',left,top,width:w,height:h,outline:'2px dashed #8be4f6',zIndex:100001}}/>;
}
