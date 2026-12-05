import React from 'react';
import {Activity,Image,MousePointer2,Square,Type,BarChart3} from 'lucide-react';
import {Field,NumberField,Dialog} from './controls.jsx';
import {hudKinds,anchors,hudDefaults,hudRatio,hudPosition} from '../engine/hud.js';
import {bindText} from '../engine/events.js';
const icons={text:Type,button:MousePointer2,image:Image,rectangle:Square,health:Activity,progress:BarChart3};
export function AddHud({doc,store,onClose}){
 return <Dialog title="Add game interface element" onClose={onClose}><div className="gf-objecttypes">{Object.entries(hudKinds).map(([kind,label])=>{const Icon=icons[kind];return <button type="button" key={kind} onClick={()=>{store.getState().addObject('hud',hudDefaults(kind,doc));onClose();}}><Icon size={18}/>{label}</button>;})}</div></Dialog>;
}
export function HudArtwork({object:o,variables,source}) {
 const h=o.hud,bar=h.kind==='health'||h.kind==='progress';
 const style={display:'grid',placeItems:'center',width:'100%',height:'100%',fontFamily:'monospace',fontWeight:'bold',fontSize:o.fontSize||22,
   color:h.kind==='text'?o.color:h.textColor,background:bar?h.background:['button','rectangle'].includes(h.kind)?o.color:'transparent',borderRadius:h.kind==='button'?4:0,overflow:'hidden'};
 return <span style={style}>{bar?<span style={{justifySelf:'start',width:hudRatio(o,variables)*100+'%',height:'100%',background:o.color}}/>:h.kind==='image'&&source?<img src={source} alt="" draggable="false" style={{width:'100%',height:'100%',objectFit:'fill',imageRendering:'pixelated'}}/>:['text','button'].includes(h.kind)?bindText(o.text,variables):null}</span>;
}
export function HudInspector({o,doc,scene,patch,art}){
 const h=o.hud,bar=['health','progress'].includes(h.kind),text=['button','text'].includes(h.kind);
 const change=(key,value)=>patch({hud:{...h,[key]:value}});
 return <><Field label="Anchor"><select value={h.anchor} onChange={e=>{const p=hudPosition(o,doc.width,doc.height);patch({...p,hud:{...h,anchor:e.target.value,referenceWidth:doc.width,referenceHeight:doc.height}});}}>{Object.keys(anchors).map(key=><option key={key}>{key}</option>)}</select></Field>
 <Field label="Display while"><select value={h.showWhen||'always'} onChange={e=>change('showWhen',e.target.value)}><option value="always">Always</option><option value="playing">Playing</option><option value="paused">Game menu paused</option></select></Field>
 {text&&<><Field label="HUD text"><input value={o.text||''} onChange={e=>patch({text:e.target.value})}/></Field><NumberField label="HUD font size" value={o.fontSize} min={4} max={256} onChange={v=>patch({fontSize:v})}/></>}
 {h.kind==='button'&&<><Field label="Button action"><select value={h.action||'restart'} onChange={e=>change('action',e.target.value)}>{[['restart','Restart scene'],['scene','Change scene'],['pause','Pause game'],['resume','Resume game'],['audio','Play sound']].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field><Field label="Button text color"><input type="color" value={h.textColor||'#17101d'} onChange={e=>change('textColor',e.target.value)}/></Field>{h.action==='scene'&&<Field label="Button destination"><select value={h.sceneId||''} onChange={e=>change('sceneId',e.target.value)}><option value="">Select scene</option>{doc.scenes.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>}{h.action==='audio'&&<Field label="Button sound"><select value={h.assetId||''} onChange={e=>change('assetId',e.target.value)}><option value="">Select sound</option>{doc.assets.filter(a=>a.mime.startsWith('audio/')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>}</>}
 {bar&&<><Field label="Value variable"><select value={h.variable||''} onChange={e=>change('variable',e.target.value)}><option value="">Fixed value</option>{Object.entries({...doc.variables,...scene.variables}).filter(([,val])=>typeof val==='number').map(([k])=><option key={k}>{k}</option>)}</select></Field>{!h.variable&&<NumberField label="Bar value" value={h.value} onChange={v=>change('value',v)}/>}<NumberField label="Bar maximum" value={h.maximum} min={1} max={1000000} onChange={v=>change('maximum',v)}/><Field label="Track color"><input type="color" value={h.background} onChange={e=>change('background',e.target.value)}/></Field></>}
 {h.kind==='image'&&<Field label="HUD image"><select value={o.assetId||o.texture||''} onChange={e=>{const id=e.target.value;patch(doc.assets.some(a=>a.id===id)?{assetId:id,texture:null}:{texture:id,assetId:null});}}>{art.map(a=><option key={a.texture} value={a.texture}>{a.name}</option>)}{doc.assets.filter(a=>a.mime.startsWith('image/')).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>}</>;
}
