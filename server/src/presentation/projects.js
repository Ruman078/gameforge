import { Router } from 'express';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { ApiError, invalid } from '../domain/errors.js';
import { inspectAsset } from '../domain/assets.js';
import { entityRoutes } from './entities.js';

const revision=z.number().int().min(1);
const name=z.string().trim().min(1).max(120);
const hostedBodyLimit=4*1024*1024;
function limitImport(req,res,next) {
  const length=Number(req.get('content-length'));
  if(!Number.isSafeInteger(length) || length<1) throw new ApiError(411,'LENGTH_REQUIRED','Specify a Content-Length for the project import.');
  if(length>hostedBodyLimit) throw new ApiError(413,'IMPORT_TOO_LARGE','Project import exceeds the 4 MiB hosted request limit. Remove large assets or import a smaller project.');
  next();
}
function limitAssetRequest(req,res,next) {
  const length=Number(req.get('content-length'));
  if(Number.isSafeInteger(length)&&length>hostedBodyLimit) throw new ApiError(413,'UPLOAD_LIMIT','This upload exceeds the 4 MiB hosted request limit. Keep each asset below 3.9 MiB.');
  next();
}
export function projectRoutes(projects,assets,config,published) {
  const router=Router();
  const limits={fileSize:Math.min(config.MAX_ASSET_SIZE_MB*1024*1024,hostedBodyLimit-64*1024),fields:0,files:1,parts:2};
  const upload=multer({storage:multer.memoryStorage(),limits});
  const importer=multer({storage:multer.memoryStorage(),limits:{...limits,files:256,fields:1,parts:258,fieldSize:6*1024*1024}});
  for(const field of ['id','assetId','versionId']) router.param(field,(req,res,next,value)=>{z.string().uuid().parse(value);next();});
  router.get('/',async(req,res)=>{
    const {limit,offset}=z.object({limit:z.coerce.number().int().min(1).max(200).default(100),offset:z.coerce.number().int().nonnegative().default(0)}).parse(req.query);
    res.json({projects:await projects.list(req.owner,limit,offset)});
  });
  router.post('/',async(req,res)=>res.status(201).json(await projects.create(req.owner,req.body?.document)));
  router.post('/import',limitImport,importer.array('files',256),async(req,res)=>{
    let doc;
    try {doc=JSON.parse(req.body.document);} catch {throw invalid('The project document is not valid JSON.');}
    if(!doc || !Array.isArray(doc.assets)) throw invalid('Project asset manifest is missing.');
    const files=(req.files || []).map(file=>{
      const asset=doc.assets.find(a=>a?.id===file.originalname);
      if(!asset || typeof asset.name!=='string') throw invalid('An uploaded file is missing from the project asset manifest.');
      return {...inspectAsset({...file,originalname:asset.name}),originalId:file.originalname};
    });
    res.status(201).json(await projects.import(req.owner,doc,files));
  });
  router.get(['/:id','/:id/state'],async(req,res)=>res.json(await projects.get(req.owner,req.params.id)));
  router.put(['/:id','/:id/state'],async(req,res)=>res.json(await projects.save(req.owner,req.params.id,revision.parse(req.body?.revision),req.body?.document)));
  router.patch('/:id',async(req,res)=>res.json(await projects.rename(req.owner,req.params.id,revision.parse(req.body?.revision),name.parse(req.body?.name))));
  router.post('/:id/duplicate',async(req,res)=>res.status(201).json(await projects.duplicate(req.owner,req.params.id,name.optional().parse(req.body?.name))));
  router.delete('/:id',async(req,res)=>{await projects.remove(req.owner,req.params.id);res.sendStatus(204);});
  router.get('/:id/publish',async(req,res)=>res.json(await published.status(req.owner,req.params.id)));
  router.put('/:id/publish',express.raw({type:'text/html',limit:'4mb'}),async(req,res)=>{
    if(!Buffer.isBuffer(req.body) || !req.body.length) throw invalid('Upload the standalone HTML game export.');
    res.status(200).json(await published.publish(req.owner,req.params.id,req.body.toString('utf8')));
  });
  router.delete('/:id/publish',async(req,res)=>res.json(await published.unpublish(req.owner,req.params.id)));
  router.use('/:id/scenes',entityRoutes(projects));
  router.get('/:id/assets',async(req,res)=>res.json({assets:await assets.list(req.owner,req.params.id)}));
  router.post('/:id/assets',limitAssetRequest,upload.single('file'),async(req,res)=>res.status(201).json({asset:await assets.upload(req.owner,req.params.id,inspectAsset(req.file))}));
  router.get('/:id/assets/:assetId/file',async(req,res)=>{
    const row=await assets.file(req.owner,req.params.id,req.params.assetId);
    res.set({'Content-Type':row.mime_type,'Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; sandbox",'X-Content-Type-Options':'nosniff'});
    res.send(row.file_data);
  });
  router.delete('/:id/assets/:assetId',async(req,res)=>{await assets.remove(req.owner,req.params.id,req.params.assetId);res.sendStatus(204);});
  router.get('/:id/versions',async(req,res)=>res.json({versions:await projects.versions(req.owner,req.params.id)}));
  router.post('/:id/versions',async(req,res)=>res.status(201).json({version:await projects.snapshot(req.owner,req.params.id,name.parse(req.body?.name))}));
  router.post('/:id/versions/:versionId/restore',async(req,res)=>res.json(await projects.restore(req.owner,req.params.id,req.params.versionId,revision.parse(req.body?.revision))));
  router.delete('/:id/versions/:versionId',async(req,res)=>{await projects.deleteVersion(req.owner,req.params.id,req.params.versionId);res.sendStatus(204);});
  return router;
}
