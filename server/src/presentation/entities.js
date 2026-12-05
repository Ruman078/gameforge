import { Router } from 'express';
import { z } from 'zod';
import { createObject, createScene, duplicateScene } from '../../../shared/game.js';
import { invalid, missing } from '../domain/errors.js';

const fields=z.record(z.unknown());
const revision=z.number().int().positive();
function find(items,id) {
  const result=items.find(item=>item.id===id);
  if(!result) throw missing();
  return result;
}
function removeObject(scene,id) {
  find(scene.objects,id);
  scene.objects=scene.objects.filter(o=>o.id!==id);
  if(scene.camera?.followId===id)scene.camera.followId=null;
  for(const o of scene.objects) if(o.parentId===id) o.parentId=null;
}

export function entityRoutes(projects) {
  const router=Router({mergeParams:true});
  const sceneOf=(doc,p)=>find(doc.scenes,p.sceneId);
  const edit=mutate=>async(req,res)=>{
    const expected=revision.parse(req.body?.revision);
    const envelope=await projects.edit(req.owner,req.params.id,expected,doc=>mutate(doc,req.params,req.body));
    res.json(envelope);
  };
  const read=select=>async(req,res)=>{
    const {document,revision:current}=await projects.get(req.owner,req.params.id);
    res.json({revision:current,...select(document,req.params)});
  };
  router.get('/',read(doc=>({scenes:doc.scenes})));
  router.post('/',edit((doc,p,body)=>{
    const source=fields.parse(body.scene);
    doc.scenes.push(createScene(source.name,{...source}));
  }));
  router.get('/:sceneId',read((doc,p)=>({scene:sceneOf(doc,p)})));
  router.patch('/:sceneId',edit((doc,p,body)=>{
    const scene=sceneOf(doc,p), changes=fields.parse(body.changes);
    if(['id','objects','events'].some(k=>k in changes)) throw invalid('Use the project state route to replace entities or events.');
    Object.assign(scene,changes);
  }));
  router.post('/:sceneId/duplicate',edit((doc,p)=>doc.scenes.push(duplicateScene(sceneOf(doc,p)))));
  router.delete('/:sceneId',edit((doc,p)=>{
    sceneOf(doc,p);
    if(doc.scenes.length<=1) throw invalid('A project requires at least one scene.');
    doc.scenes=doc.scenes.filter(s=>s.id!==p.sceneId);
    if(doc.startupSceneId===p.sceneId) doc.startupSceneId=doc.scenes[0].id;
  }));
  router.get('/:sceneId/objects',read((doc,p)=>({objects:sceneOf(doc,p).objects})));
  router.post('/:sceneId/objects',edit((doc,p,body)=>{
    const source=fields.parse(body.object);
    sceneOf(doc,p).objects.push(createObject(source.type,source));
  }));
  router.post('/:sceneId/objects/batch',edit((doc,p,body)=>{
    const updates=z.array(z.object({id:z.string(),changes:fields})).min(1).max(4000).parse(body.updates);
    const scene=sceneOf(doc,p);
    for(const item of updates) {
      if('id' in item.changes) throw invalid('An object ID is immutable.');
      Object.assign(find(scene.objects,item.id),item.changes);
    }
  }));
  router.patch('/:sceneId/objects/:objectId',edit((doc,p,body)=>{
    const changes=fields.parse(body.changes);
    if('id' in changes) throw invalid('An object ID is immutable.');
    Object.assign(find(sceneOf(doc,p).objects,p.objectId),changes);
  }));
  router.delete('/:sceneId/objects/:objectId',edit((doc,p)=>removeObject(sceneOf(doc,p),p.objectId)));
  return router;
}
