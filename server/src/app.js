import express, {Router} from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { ZodError } from 'zod';
import { Authentication } from './application/authentication.js';
import { Projects } from './infrastructure/projects.js';
import { Assets } from './infrastructure/assets.js';
import { PublishedGames } from './infrastructure/published-games.js';
import { ApiError, invalid, missing } from './domain/errors.js';
import { authRoutes, requireAuth } from './presentation/auth.js';
import { projectRoutes } from './presentation/projects.js';
import { playRoutes, publicGameRoutes, sendSitemap } from './presentation/play.js';

export function createApp(pool,config,dependencies={}) {
  const app=express();
  app.set('trust proxy',1);
  const allowed=new Set([config.CLIENT_ORIGIN]);
  if(config.NODE_ENV!=='production') {
    const origin=new URL(config.CLIENT_ORIGIN);
    if(['localhost','127.0.0.1'].includes(origin.hostname)) {
      origin.hostname=origin.hostname==='localhost'?'127.0.0.1':'localhost';
      allowed.add(origin.origin);
    }
  }
  app.disable('x-powered-by');
  app.use(helmet(),cors({origin:(origin,cb)=>cb(null,!origin || allowed.has(origin)),credentials:true}));
  app.use((req,res,next)=>{
    res.set('Cache-Control','no-store');
    if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin') && !allowed.has(req.get('origin'))) throw new ApiError(403,'ORIGIN_DENIED','Request origin is not allowed.');
    next();
  });
  // express-rate-limit's default MemoryStore is per process. On Vercel it is
  // per warm function instance, so this is a best-effort burst guard rather
  // than an account-wide/global quota; use a shared store for strict limits.
  app.use(rateLimit({windowMs:60000,limit:1200,standardHeaders:'draft-7',legacyHeaders:false,message:{error:{code:'RATE_LIMITED',message:'Too many requests. Please retry shortly.'}}}));
  app.use(express.json({limit:'4mb'}));
  const auth=new Authentication(pool,config,dependencies.googleClient,dependencies.sendPasswordResetEmail), published=new PublishedGames(pool), api=Router();
  api.get('/health',async(req,res)=>{await pool.query('SELECT 1');res.json({status:'ok',database:'postgresql'});});
  api.use('/auth',authRoutes(auth,config));
  api.use('/projects',requireAuth(auth),projectRoutes(new Projects(pool),new Assets(pool),config,published));
  api.use('/public/games',publicGameRoutes(published));
  app.use(['/api/v1','/api'],api);
  app.use('/play',playRoutes(published,config));
  app.get('/sitemap.xml',(req,res)=>sendSitemap(req,res,published,config));
  app.use((req,res,next)=>next(missing()));
  app.use((err,req,res,_next)=>{
    let error=err;
    if(err instanceof ZodError) error=invalid(err.issues.slice(0,3).map(i=>i.path.join('.')+' '+i.message).join('. '));
    else if(err instanceof multer.MulterError && err.code==='LIMIT_FILE_SIZE') error=new ApiError(413,'UPLOAD_LIMIT','This file is too large for hosted uploads. Keep each asset below 3.9 MiB.');
    else if(err instanceof multer.MulterError || err.type==='entity.too.large') error=new ApiError(413,'UPLOAD_LIMIT','The request exceeds the 4 MiB hosted upload limit. Reduce the file or import smaller assets.');
    else if(err.type==='entity.parse.failed') error=invalid('Invalid JSON.');
    else if(err.code==='23505') error=new ApiError(409,'ALREADY_EXISTS','This record already exists.');
    else if(['23503','23514','22P02'].includes(err.code)) error=invalid('A submitted value or reference is invalid.');
    if(!(error instanceof ApiError)) {
      console.error('Request failed',err.code || err.name,err.message);
      error=new ApiError(500,'SERVER_ERROR','The server could not process this request.');
    }
    res.status(error.status).json({error:{code:error.code,message:error.message}});
  });
  return app;
}
