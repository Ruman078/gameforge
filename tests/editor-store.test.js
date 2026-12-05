import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../shared/game.js';
import {createEditorStore,activeScene} from '../client/src/editor/store.js';
const workspace=()=>createEditorStore(createProject({template:'empty'}));
test('objects can be selected, moved, resized, rotated, undone and redone',()=>{
 const store=workspace(),cmd=store.getState();const id=cmd.addObject('rectangle',{name:'Platform',x:32,y:64});
 assert.deepEqual(store.getState().selected,[id]); cmd.patchObjects([id],{x:81,y:92,width:160,height:32,rotation:45});
 const read=()=>activeScene(store.getState()).objects[0];assert.equal(read().width,160);cmd.undo();assert.equal(read().x,32);cmd.redo();assert.equal(read().rotation,45);
 cmd.patchObjects([id],{name:'Renamed platform'});assert.equal(read().name,'Renamed platform');
});
test('copy and paste remap parents and reject circular nesting',()=>{
 const store=workspace(),cmd=store.getState();const parent=cmd.addObject('rectangle'),child=cmd.addObject('circle');
 cmd.reparent(child,parent);cmd.reparent(parent,child);const nodes=()=>activeScene(store.getState()).objects;
 assert.equal(nodes().find(o=>o.id===child).parentId,parent);assert.ok(!nodes().find(o=>o.id===parent).parentId);
 cmd.select([parent,child]);cmd.copy();cmd.paste();const copies=nodes().slice(-2);assert.equal(copies[1].parentId,copies[0].id);assert.notEqual(copies[0].id,parent);
 cmd.deleteObjects();assert.equal(nodes().length,2);cmd.undo();assert.equal(nodes().length,4);
});
test('scene switching preserves edits and duplication creates fresh entity and event ids',()=>{
 const store=workspace(),cmd=store.getState();const first=cmd.sceneId;const id=cmd.addObject('sprite');
 cmd.commit((_,s)=>s.events.push({id:'rule',trigger:{type:'start'},actions:[{type:'destroy',target:id}]}));cmd.duplicateScene();
 const copy=activeScene(store.getState());assert.notEqual(copy.id,first);assert.notEqual(copy.objects[0].id,id);assert.equal(copy.events[0].actions[0].target,copy.objects[0].id);assert.notEqual(copy.events[0].id,'rule');
 cmd.setScene(first);assert.equal(activeScene(store.getState()).objects[0].id,id);cmd.addScene('New level');assert.equal(activeScene(store.getState()).name,'New level');cmd.deleteScene();assert.equal(store.getState().doc.scenes.length,2);
});
test('locked objects survive deletion, undo history has a fixed limit, no-op edits do not schedule saves',()=>{
 const store=workspace(),cmd=store.getState();const id=cmd.addObject('rectangle',{locked:true});
 const before=store.getState().serial;cmd.deleteObjects();assert.equal(store.getState().serial,before);
 for(let i=0;i<120;i++)cmd.patchObjects([id],{x:i});assert.equal(store.getState().past.length,65);
});
