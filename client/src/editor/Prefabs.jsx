import React,{useState} from 'react';
import {Boxes,Copy,Plus,RotateCcw,Unlink,Trash2} from 'lucide-react';
import {Dialog,Field,NumberField,Prompt,Tool} from './controls.jsx';
import {applyToPrefab,capturePrefab,duplicatePrefab,instantiatePrefab,memberFor,overriddenFields,prefabFor,prefabUsage,removePrefab,revertPrefabMember,unpackInstance} from '../../../shared/prefabs.js';

export function Prefabs({doc,scene,selected,store,onClose}) {
  const definitions=doc.prefabs||[];
  const source=scene.objects.find(object=>object.id===selected.at(-1));
  const linked=prefabFor(doc,source),member=memberFor(linked,source);
  const [chosen,setChosen]=useState(linked?.id||definitions[0]?.id||'');
  const [prompt,setPrompt]=useState(''),[deleting,setDeleting]=useState(false),[error,setError]=useState('');
  const [x,setX]=useState(Math.round((scene.width||doc.width)/2)),[y,setY]=useState(Math.round((scene.height||doc.height)/2));
  const definition=definitions.find(d=>d.id===chosen)||definitions[0];
  const usage=definition?prefabUsage(doc,definition.id):{objects:0,rules:0};
  const overrides=member?overriddenFields(source,member):[];
  const command=store.getState();
  function edit(label,fn) {
    setError('');
    try {command.commit(fn,label)}catch(err){setError(err.message)}
  }
  function saveName(value) {
    if (prompt==='capture') {
      edit('Created prefab',(d,s)=>setChosen(capturePrefab(d,s,selected,value).id));
    } else {
      edit('Renamed prefab',d=>{d.prefabs.find(p=>p.id===definition.id).name=value});
    }
  }
  function place(){
    const instances=instantiatePrefab(definition,x,y);
    edit('Instantiated prefab',(_,s)=>s.objects.push(...instances));
    command.select(instances.map(object=>object.id));
  }
  function sourceAction(label,fn){
    edit(label,(d,s)=>fn(d,s.objects.find(o=>o.id===source.id),s));
  }
  return <Dialog title="Prefab library" wide onClose={onClose}>
    <div className="gf-prefabbar"><Boxes size={16}/><span>{definitions.length} reusable {definitions.length===1?'prefab':'prefabs'}</span>
      <button className="gf-primary" disabled={!selected.length} onClick={()=>setPrompt('capture')}><Plus size={13}/>Create from selection</button></div>
    {definition&&<div className="gf-prefabdetails"><div className="gf-prefabpick"><Field label="Prefab"><select value={definition.id} onChange={e=>{setChosen(e.target.value);setDeleting(false)}}>{definitions.map(d=><option value={d.id} key={d.id}>{d.name}</option>)}</select></Field>
      <button onClick={()=>setPrompt('rename')}>Rename prefab</button><Tool icon={Copy} label="Duplicate prefab" onClick={()=>edit('Duplicated prefab',d=>setChosen(duplicatePrefab(d,definition).id))}/><Tool icon={Trash2} label="Delete prefab" onClick={()=>setDeleting(true)}/></div>
      <p>{definition.members.length} {definition.members.length===1?'member':'members'} · {usage.objects} linked scene {usage.objects===1?'object':'objects'}</p>
      <div className="gf-prefabplace"><NumberField label="Instance X" value={x} onChange={setX}/><NumberField label="Instance Y" value={y} onChange={setY}/><button onClick={place}><Plus size={13}/>Place instance</button></div>
    </div>}
    {linked&&member&&<section className="gf-prefablink"><h3>{source.name}</h3><p>Linked to {linked.name}. {overrides.length?'Overrides: '+overrides.join(', '):'All component properties are inherited.'}</p>
      <div><button disabled={!overrides.length} onClick={()=>sourceAction('Updated prefab definition',applyToPrefab)}>Apply to definition</button>
        <button disabled={!overrides.length} onClick={()=>sourceAction('Reverted prefab member',revertPrefabMember)}><RotateCcw size={12}/>Revert overrides</button>
        <button onClick={()=>sourceAction('Unpacked prefab instance',(_,o,s)=>unpackInstance(s,o.prefabLink.instanceRootId))}><Unlink size={12}/>Unpack instance</button></div></section>}
    {deleting&&definition&&<div className="gf-versionconfirm"><p>{usage.rules?'This prefab is used by '+usage.rules+' visual events. Remove their spawn actions before deleting it.':'Delete “'+definition.name+'” and unpack its '+usage.objects+' linked objects?'}</p><footer><button onClick={()=>setDeleting(false)}>Cancel</button><button disabled={!!usage.rules} onClick={()=>{edit('Deleted prefab',d=>removePrefab(d,definition.id));setDeleting(false)}}>Delete definition</button></footer></div>}
    {error&&<p className="gf-danger" role="alert">{error}</p>}
    {prompt&&<Prompt title={prompt==='capture'?'Create prefab':'Rename prefab'} label="Prefab name" initial={prompt==='capture'?(source?.name||'New Prefab'):(definition?.name||'Prefab')} onSubmit={saveName} onClose={()=>setPrompt('')}/>}
  </Dialog>;
}
