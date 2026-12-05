import {createStore} from 'zustand/vanilla';
import {createObject, createScene, duplicateScene} from '../../../shared/game.js';

export const activeScene = state => state.doc.scenes.find(scene => scene.id === state.sceneId) || state.doc.scenes[0];
const newId = () => crypto.randomUUID();
const clone = value => structuredClone(value);
const maxHistory = 65;

export function createEditorStore(project) {
  const startup=project.scenes.find(s=>s.id===project.startupSceneId)||project.scenes[0];
  const initialSelection=startup.objects.find(o=>o.tag==='player')||startup.objects[0];
  return createStore((set, get) => {
    function commit(fn, label) {
      const state = get();
      const next = clone(state.doc);
      fn(next, next.scenes.find(scene => scene.id === state.sceneId) || next.scenes[0]);
      if (JSON.stringify(next) === JSON.stringify(state.doc)) return;
      const scene = next.scenes.find(s => s.id === state.sceneId) || next.scenes[0];
      set({doc: next, sceneId: scene.id, selected: state.selected.filter(id => scene.objects.some(o => o.id === id)), past: [...state.past.slice(1-maxHistory), state.doc], future: [], serial: state.serial+1, lastAction: label || 'Updated project'});
    }
    function step(direction) {
      const state = get();
      const back = direction === 'undo';
      const stack = back ? state.past : state.future;
      if (!stack.length) return;
      const doc = stack.at(-1);
      const scene = doc.scenes.find(s => s.id === state.sceneId) || doc.scenes[0];
      set({doc, sceneId: scene.id, selected: state.selected.filter(id => scene.objects.some(o => o.id === id)), past: back ? stack.slice(0,-1) : [...state.past,state.doc], future: back ? [...state.future,state.doc] : stack.slice(0,-1), serial:state.serial+1,lastAction:back?'Undo':'Redo'});
    }
    function select(ids) {set({selected:[...new Set(ids)]});}
    function patchObjects(ids, changes, label) {
      commit((doc, scene) => scene.objects.forEach(o => {if (ids.includes(o.id)) Object.assign(o, typeof changes === 'function' ? changes(o) : changes);}), label);
    }
    function selectedCopies() {
      const ids=new Set(get().selected);
      return activeScene(get()).objects.filter(object=>ids.has(object.id)||ids.has(object.prefabLink?.instanceRootId));
    }
    function paste(items,offset=16) {
      if(!items?.length) return;
      const ids = new Map(items.map(o=>[o.id,newId()]));
      const copies=items.map(o=>({...clone(o),id:ids.get(o.id),parentId:ids.get(o.parentId)||o.parentId||null,name:o.name+' copy',x:o.x+offset,y:o.y+offset}));
      for(const copy of copies){
        if(!copy.prefabLink)continue;
        const root=ids.get(copy.prefabLink.instanceRootId);
        if(root)copy.prefabLink.instanceRootId=root;
        else delete copy.prefabLink;
      }
      commit((_,scene)=>scene.objects.push(...copies),'Duplicated objects');
      select(copies.map(o=>o.id));
    }
    return {
      doc:clone(project), sceneId:project.startupSceneId||project.scenes[0].id, selected:initialSelection?[initialSelection.id]:[], serial:0, lastAction:'Opened project', past:[], future:[], clipboard:[],
      commit,select,patchObjects, undo:()=>step('undo'),redo:()=>step('redo'),
      setScene:id=>set({sceneId:id,selected:[]}),
      addObject:(type,values={})=>{
        const scene=activeScene(get());
        const obj=createObject(type,{name:type[0].toUpperCase()+type.slice(1)+' '+(scene.objects.length+1),x:get().doc.width/2,y:get().doc.height/2,...values});
        commit((_,s)=>s.objects.push(obj),'Created '+obj.name);select([obj.id]); return obj.id;
      },
      deleteObjects:()=>{
        const ids=get().selected.filter(id=>!activeScene(get()).objects.find(o=>o.id===id)?.locked);
        commit((_,s)=>{s.objects=s.objects.filter(o=>!ids.includes(o.id));s.objects.forEach(o=>{if(ids.includes(o.parentId))o.parentId=null;if(ids.includes(o.prefabLink?.instanceRootId))delete o.prefabLink;});},'Deleted objects');
      },
      copy:()=>set({clipboard:clone(selectedCopies())}),
      paste:()=>paste(get().clipboard),duplicate:()=>paste(selectedCopies()),
      addScene:name=>{const s=createScene(name);commit(doc=>doc.scenes.push(s),'Created scene');set({sceneId:s.id,selected:[]});},
      duplicateScene:()=>{const s=duplicateScene(activeScene(get()));commit(doc=>doc.scenes.push(s),'Duplicated scene');set({sceneId:s.id,selected:[]});},
      deleteScene:()=>{if(get().doc.scenes.length<2)return;commit((doc,s)=>{doc.scenes=doc.scenes.filter(i=>i.id!==s.id);if(doc.startupSceneId===s.id)doc.startupSceneId=doc.scenes[0].id;},'Deleted scene');},
      reparent:(id,parentId)=>{
        const nodes=activeScene(get()).objects;
        const seen=new Set([id]);let next=parentId;
        while(next){if(seen.has(next))return;seen.add(next);next=nodes.find(o=>o.id===next)?.parentId;}
        patchObjects([id],{parentId:parentId||null},'Changed parent');
      },
      reorder:(id,delta)=>commit((_,s)=>{const index=s.objects.findIndex(o=>o.id===id);const next=index+delta;if(index>=0&&next>=0&&next<s.objects.length){const [obj]=s.objects.splice(index,1);s.objects.splice(next,0,obj);}},'Changed draw order'),
      paintTiles:(layerId, cells)=>{
        if(!cells?.length) return;
        commit((_, scene)=>{
          const map=scene.tilemap, layer=map?.layers.find(item=>item.id===layerId);
          if(!layer) return;
          for(const cell of cells){
            if(cell.x<0||cell.y<0||cell.x>=map.columns||cell.y>=map.rows) continue;
            const tile=cell.tile|0;
            if(tile<0||tile>4096) continue;
            layer.data[cell.y*map.columns+cell.x]=tile;
          }
        }, 'Painted tiles');
      }
    };
  });
}



