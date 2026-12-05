import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {createProject,createObject,createEvent} from '../shared/game.js';
import {browser,observePhaser} from './browser.js';
import {serveTest,listen,close} from './serve-test.js';

const env=await serveTest(),b=await browser(),page=await b.newPage({viewport:{width:1440,height:920},acceptDownloads:true});
const email='tile-'+randomUUID()+'@example.test',password=randomUUID(),errors=[];
page.setDefaultTimeout(10000);page.on('pageerror',err=>errors.push(err.message));await observePhaser(page);
const btn=name=>page.getByRole('button',{name,exact:true}),lbl=name=>page.getByLabel(name,{exact:true});
let staticHost;
const json=async req=>{const res=await req;assert.ok(res.ok(),await res.text());return res.json();};
async function cell(col,row){
  return page.locator('.gf-tilemap').evaluate((el,[col,row])=>{const r=el.getBoundingClientRect(),k=r.width/parseFloat(el.style.width||el.width);return {x:r.x+(col+.5)*32*k,y:r.y+(row+.5)*32*k};},[col,row]);
}
async function stroke(from,to){
  const a=await cell(...from),z=await cell(...to);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(z.x,z.y,{steps:3});await page.mouse.up();
}
async function pixel(col,row,want){
  await page.waitForFunction(([x,y,want])=>{const c=document.querySelector('.gf-tilemap');return c && (c.getContext('2d').getImageData(x*32+8,y*32+8,1,1).data[3]>0)===want;},[col,row,want]);
}
async function collide(p,mode){
  const before=await p.waitForFunction(({mode})=>{
    const s=window.acceptanceGame?.scene.getScenes(true)[0],e=s?.records&&[...s.records.values()].find(e=>e.def.tag==='player');
    if(!e)return false;
    const grounded=mode==='matter'?s.game.loop.frame-(e.groundFrame??-10)<4:e.view.body.blocked.down;
    return grounded && e.view.y>299 && e.view.y<315 ? e.view.y:false;
  },{mode});
  const y=await before.jsonValue();await p.keyboard.down('Space');await p.waitForFunction(y=>[...window.acceptanceGame.scene.getScenes(true)[0].records.values()].find(e=>e.def.tag==='player').view.y<y-12,y);await p.keyboard.up('Space');
}
try{
  const auth=await json(page.request.post(env.base+'/api/auth/register',{data:{username:'tilebuilder',email,password}}));
  const headers={Authorization:'Bearer '+auth.accessToken,'X-GameForge-Request':'1'};
  const project=createProject({name:'Tile integration',width:800,height:600});const scene=project.scenes[0];
  scene.objects.push(createObject('rectangle',{name:'Scout',tag:'player',x:400,y:160,width:24,height:28,body:'dynamic'}));
  scene.events.push(createEvent('keyDown',{trigger:{type:'keyDown',key:'SPACE'},conditions:[{type:'grounded',target:'player'}],actions:[{type:'jump',target:'player',value:440}]}));
  const created=await json(page.request.post(env.base+'/api/projects',{headers,data:{document:project}}));
  await page.goto(env.base+'/editor/'+created.id);await page.getByRole('tab',{name:'Assets',exact:true}).waitFor();
  await page.locator('.gf-assets input[type=file]').setInputFiles('client/public/art/ground.png');
  await page.locator('.gf-assetname').getByText('ground.png',{exact:true}).waitFor();
  await page.getByRole('tab',{name:'Tiles',exact:true}).click();await btn('Create tilemap').click();
  const dialog=page.locator('dialog[open]').last();await dialog.getByRole('button',{name:'Create tilemap'}).click();
  await page.getByRole('option',{name:'Tile 2',exact:true}).click();await lbl('Solid tile').check();
  // The first stroke crosses the scene midpoint and creates a five-cell landing shelf.
  await stroke([10,10],[14,10]);await pixel(12,10,true);
  await btn('Undo').click();await pixel(12,10,false);await btn('Redo').click();await pixel(12,10,true);
  await btn('Add layer').click();await lbl('Layer name').fill('Details');
  await page.getByRole('option',{name:'Tile 3',exact:true}).click();await btn('Rectangle').click();await stroke([18,3],[19,5]);await pixel(19,5,true);
  const visibility=page.locator('.gf-tiles .gf-inlinecheck').nth(0).getByRole('checkbox');
  await visibility.uncheck();await pixel(19,5,false);await visibility.check();await pixel(19,5,true);
  await btn('Eraser').click();await stroke([19,4],[19,4]);await pixel(19,4,false);
  await btn('Save project').click();await page.locator('.gf-status').getByText('Saved',{exact:true}).waitFor();
  const stored=await json(page.request.get(env.base+'/api/projects/'+created.id,{headers})),m=stored.document.scenes[0].tilemap;
  assert.equal(m.tilesetAssetId,stored.document.assets[0].id);assert.deepEqual(m.solid,[2]);assert.equal(m.layers.length,2);
  assert.equal(m.layers[1].name,'Details');assert.equal(m.layers[0].data[10*m.columns+12],2);assert.equal(m.layers[1].data[5*m.columns+19],3);
  await page.reload();await page.getByRole('tab',{name:'Tiles',exact:true}).click();await pixel(12,10,true);await pixel(19,5,true);
  console.log('PASS uploaded tileset, midpoint painting, drag stroke undo/redo, rectangle, eraser, two layers and PostgreSQL refresh');
  await btn('Play').click();await collide(page,'arcade');await btn('Stop').click();
  const d=page.waitForEvent('download');await btn('Export').click();await page.getByRole('menuitem',{name:'Export HTML5 game'}).click();
  const archive=await JSZip.loadAsync(await readFile(await (await d).path())),asset='assets/'+m.tilesetAssetId+'.png';assert.ok(archive.file(asset));
  staticHost=createServer(async(req,res)=>{const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html',file=archive.file(name);if(!file){res.writeHead(404).end();return;}const ext=name.split('.').at(-1);res.setHeader('Content-Type',({png:'image/png',js:'application/javascript',html:'text/html',json:'application/json'})[ext]||'application/octet-stream');res.end(await file.async('nodebuffer'));});
  const origin=await listen(staticHost),standalone=await b.newPage();await observePhaser(standalone);const urls=[];standalone.on('request',r=>urls.push(r.url()));await standalone.goto(origin);await collide(standalone,'arcade');assert.ok(urls.includes(origin+'/'+asset));assert.ok(urls.every(u=>u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:')));await standalone.close();
  const matterDoc=structuredClone(stored.document);matterDoc.physics='matter';
  await json(page.request.put(env.base+'/api/projects/'+created.id,{headers,data:{document:matterDoc,revision:stored.revision}}));await page.reload();await btn('Play').click();await collide(page,'matter');await btn('Stop').click();
  console.log('PASS Arcade and Matter tile landing and jumping, uploaded tileset in independently served standalone game');
  assert.deepEqual(errors,[]);
}finally{await b.close();if(staticHost)await close(staticHost);await env.pool.query('DELETE FROM users WHERE email=$1',[email]);await env.stop();}
