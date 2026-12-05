import React,{useEffect,useRef,useState} from 'react';
import {Plus,Trash2,Pencil,BookOpen,Code2} from 'lucide-react';
import {Dialog,Field,Prompt,Tool} from './controls.jsx';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker';
self.MonacoEnvironment={getWorker:()=>new EditorWorker()};
const initialCode='export function onStart(ctx) {\n  ctx.log("Script ready");\n}\n\nexport function onUpdate(ctx, delta) {\n  // delta is elapsed time in seconds.\n}\n';
const names=['self','input','variables','scene','log','setVelocityX','setVelocityY','setPosition','setVisible','destroy','grounded','tag','isDown','get','set','change','onStart','onUpdate','onCollision','onDestroy'];
monaco.languages.registerCompletionItemProvider('javascript',{provideCompletionItems(model,position){const word=model.getWordUntilPosition(position);return {suggestions:names.map(name=>({label:name,insertText:name,kind:monaco.languages.CompletionItemKind.Method,range:{startLineNumber:position.lineNumber,endLineNumber:position.lineNumber,startColumn:word.startColumn,endColumn:word.endColumn}}))};}});
function Code({script,onChange}){const root=useRef(null),save=useRef(onChange),editor=useRef(),model=useRef(),timer=useRef();save.current=onChange;
 useEffect(()=>{
  model.current=monaco.editor.createModel(script.code,'javascript');
  editor.current=monaco.editor.create(root.current,{model:model.current,theme:'vs-dark',automaticLayout:true,minimap:{enabled:false},fontSize:12,tabSize:2,scrollBeyondLastLine:false,ariaLabel:'JavaScript source',fixedOverflowWidgets:true});
  const flush=()=>{clearTimeout(timer.current);if(model.current)save.current(model.current.getValue());};
  const change=model.current.onDidChangeContent(()=>{clearTimeout(timer.current);timer.current=setTimeout(flush,350);});
  const blur=editor.current.onDidBlurEditorText(flush);
  return()=>{flush();change.dispose();blur.dispose();editor.current.dispose();model.current.dispose();};
 },[script.id]);
 useEffect(()=>{if(model.current && model.current.getValue()!==script.code)model.current.setValue(script.code);},[script.code]);return <div ref={root} style={{flex:1,minHeight:95}}/>;}
export default function Scripts({doc,scene,store,selected=[]}) {
 const [chosen,setChosen]=useState(''),[dialog,setDialog]=useState('');const list=doc.scripts||[],script=list.find(s=>s.id===chosen)||list[0],cmd=store.getState(),obj=scene.objects.find(o=>selected.includes(o.id));
 const edit=(fn,msg)=>cmd.commit((d,s)=>fn(d,s),msg);
 const patch=(key,value)=>edit(d=>{d.scripts.find(x=>x.id===script.id)[key]=value;},'Edited script');
 function create(name){const id=crypto.randomUUID();edit(d=>{(d.scripts||=[]).push({id,name,code:initialCode,enabled:false});},'Created script');setChosen(id);}
 return <div style={{height:'100%',minHeight:0,display:'flex',flexDirection:'column'}}><div className="gf-scriptbar" style={{display:'flex',gap:6,alignItems:'center',padding:'5px 8px',flexWrap:'wrap'}}><Tool label="Create script" icon={Plus} onClick={()=>setDialog('new')}/>{script&&<><select aria-label="Script file" value={script.id} onChange={e=>setChosen(e.target.value)}>{list.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><Tool label="Rename script" icon={Pencil} onClick={()=>setDialog('rename')}/><Tool label="Delete script" icon={Trash2} onClick={()=>setDialog('delete')}/><label><input type="checkbox" checked={script.enabled===true} onChange={e=>patch('enabled',e.target.checked)}/> Enable</label>{obj&&<button onClick={()=>edit((d,s)=>{const o=s.objects.find(v=>v.id===obj.id);o.scriptId=o.scriptId===script.id?null:script.id;},'Changed script attachment')}>{obj.scriptId===script.id?'Detach from ':'Attach to '}{obj.name}</button>}</>}<Tool label="Scripting API" icon={BookOpen} onClick={()=>setDialog('docs')}/></div>{script?<Code script={script} onChange={v=>patch('code',v)}/>:<div style={{margin:'auto',textAlign:'center'}}><Code2 size={24}/><p>Create a script and attach it to a scene object.</p></div>}{(dialog==='new'||dialog==='rename')&&<Prompt title={dialog==='new'?'Create script':'Rename script'} label="Script name" initial={dialog==='new'?'Behavior.js':script.name} onSubmit={dialog==='new'?create:name=>patch('name',name)} onClose={()=>setDialog('')}/>}
 {dialog==='delete'&&<Dialog title="Delete script" onClose={()=>setDialog('')}><p>Delete {script.name} and detach it from every object?</p><footer><button onClick={()=>setDialog('')}>Cancel</button><button onClick={()=>{edit(d=>{d.scripts=d.scripts.filter(v=>v.id!==script.id);for(const prefab of d.prefabs||[])for(const m of prefab.members)if(m.scriptId===script.id)delete m.scriptId;for(const s of d.scenes)for(const o of s.objects)if(o.scriptId===script.id)delete o.scriptId;},'Deleted script');setDialog('');}}>Delete script</button></footer></Dialog>}
 {dialog==='docs'&&<Dialog title="Scripting API" onClose={()=>setDialog('')}><p>Select an object, attach a script, and enable it to run in preview and HTML5 exports.</p><dl className="gf-info">{[['onStart(ctx)','Once on scene entry'],['onUpdate(ctx, delta)','Elapsed seconds between script updates'],['onCollision(ctx, other)','Other participant ID and tag'],['onDestroy(ctx)','When a scripted object is removed'],['ctx.self','x, y, setVelocityX, setVelocityY, setPosition, destroy'],['ctx.input.isDown(key)','Read a held keyboard key'],['ctx.variables','get(name) and set(name, value)'],['ctx.scene.change(id)','Switch to a project scene'],['ctx.log(message)','Write to the editor console']].map(([k,v])=><React.Fragment key={k}><dt><code>{k}</code></dt><dd>{v}</dd></React.Fragment>)}</dl></Dialog>}</div>;
}

