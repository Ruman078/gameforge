import express from 'express';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {readConfig} from '../server/src/config.js';
import {openPool} from '../server/src/infrastructure/database.js';
import {migrate} from '../server/src/infrastructure/migrate.js';
import {createApp} from '../server/src/app.js';
export const listen=server=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port));});
export const close=server=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();});
export async function serveTest(){
  const uri=process.env.TEST_DATABASE_URL;
  if(!uri || !new URL(uri).pathname.endsWith('_test') || uri===process.env.DATABASE_URL)throw Error('Set TEST_DATABASE_URL to a dedicated PostgreSQL database ending in _test.');
  const app=express(),server=createServer(app),base=await listen(server);
  const config=readConfig({...process.env,DATABASE_URL:uri,DATABASE_SSL:['127.0.0.1','localhost'].includes(new URL(uri).hostname)?'false':process.env.DATABASE_SSL,NODE_ENV:'test',CLIENT_ORIGIN:base});
  const pool=openPool(config);
  await migrate(pool);
  const api=createApp(pool,config);
  app.use((req,res,next)=>req.path.startsWith('/api/')||req.path.startsWith('/play/')||req.path==='/sitemap.xml'?api(req,res,next):next());
  const dist=fileURLToPath(new URL('../client/dist',import.meta.url));
  app.use(express.static(dist));app.get('/{*path}',(req,res)=>res.sendFile(dist+'/index.html'));
  return {base,pool,async stop(){await close(server);await pool.end();}};
}
