import React,{useCallback,useEffect,useState} from 'react';
import {History,Flag,RotateCcw,Trash2} from 'lucide-react';
import {Dialog,Field,Tool} from './controls.jsx';

export function Versions({projectId,api,flush,revision,adopt,onClose}){
 const [items,setItems]=useState([]),[name,setName]=useState(''),[pending,setPending]=useState(true),[error,setError]=useState(''),[restore,setRestore]=useState(null),[remove,setRemove]=useState(null);
 const refresh=useCallback(async()=>{setItems((await api.listVersions(projectId)).versions)},[api,projectId]);
 useEffect(()=>{let alive=true;api.listVersions(projectId).then(r=>{if(alive)setItems(r.versions)}).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setPending(false)});return()=>{alive=false}},[api,projectId]);
 async function operation(fn){setPending(true);setError('');try{await fn();await refresh()}catch(e){setError(e.message)}finally{setPending(false)}}
 async function snapshot(e){e.preventDefault();if(!name.trim())return;await operation(async()=>{if(!await flush())throw new Error('Save the current changes before creating a version.');await api.createVersion(projectId,name.trim());setName('')})}
 return <Dialog title="Version history" onClose={pending?()=>{}:onClose} wide><form className="gf-versioncreate" onSubmit={snapshot}><Field label="Version name"><input maxLength={120} value={name} required disabled={pending} onChange={e=>setName(e.target.value)} placeholder="e.g. First playable build"/></Field><button disabled={pending||!name.trim()} className="gf-primary">Save version</button></form>{error&&<p className="gf-danger" role="alert">{error}</p>}
 <div className="gf-versions">{items.map(v=><div key={v.id}><Flag size={15}/><div><strong>{v.name}</strong><small>Revision {v.revision} · {new Date(v.createdAt).toLocaleString()}</small></div><Tool label={'Restore '+v.name} icon={RotateCcw} disabled={pending} onClick={()=>{setRestore(v);setRemove(null)}}/><Tool label={'Delete '+v.name} icon={Trash2} disabled={pending} onClick={()=>{setRemove(v);setRestore(null)}}/></div>)}{!items.length&&<div className="gf-empty"><History/>{pending?'Loading versions…':'No saved versions yet.'}</div>}</div>
 {restore&&<div className="gf-versionconfirm"><p>Restore “{restore.name}” as the current project?</p><footer><button onClick={()=>setRestore(null)}>Cancel</button><button disabled={pending} className="gf-primary" onClick={()=>operation(async()=>{if(!await flush())throw new Error('Save the current changes before restoring a version.');const result=await api.restoreVersion(projectId,restore.id,revision());await adopt(result);setRestore(null)})}>Restore version</button></footer></div>}
 {remove&&<div className="gf-versionconfirm"><p>Delete the saved version “{remove.name}”?</p><footer><button onClick={()=>setRemove(null)}>Cancel</button><button disabled={pending} className="gf-primary" onClick={()=>operation(async()=>{await api.deleteVersion(projectId,remove.id);setRemove(null)})}>Delete version</button></footer></div>}</Dialog>
}
const steps=[
 ['Scene hierarchy','Organize the objects in your scene. Select a row to edit its properties, or drag it onto another object to group them.'],
 ['Viewport','Drag an object to move it. Use the corner handles to resize it, scroll to zoom and hold Space while dragging to pan.'],
 ['Inspector','Type precise positions and dimensions, select a texture and configure a static, dynamic or sensor body.'],
 ['Assets','Drag a sprite from the Assets tab into the scene. Import your own images or audio with Import.'],
 ['Events','Open Events to define triggers, conditions and actions. Select Other collided object to target the coin a player just touched.'],
 ['Play','Press Play or F5 to run the startup scene. Stop the game to return to your edit.'],
 ['Export','Use Export HTML5 game to download the game and its runtime. Use Export editable project to share or back up the source.']
];
export function GuideTour({onClose}){const [page,setPage]=useState(0);return <Dialog title={steps[page][0]} onClose={onClose}><small className="gf-tourstep">Editor guide · {page+1} of {steps.length}</small><p>{steps[page][1]}</p><footer><button onClick={onClose}>Skip</button>{page>0&&<button onClick={()=>setPage(n=>n-1)}>Back</button>}<button className="gf-primary" onClick={()=>page===steps.length-1?onClose():setPage(n=>n+1)}>{page===steps.length-1?'Done':'Next'}</button></footer></Dialog>}
