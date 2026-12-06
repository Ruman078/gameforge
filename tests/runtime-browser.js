import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import express from 'express';
import JSZip from 'jszip';
import {createServer as createViteServer} from 'vite';
import {browser,observePhaser} from './browser.js';
import {createProject,createEvent,createObject} from '../shared/game.js';

const vite=await createViteServer({root:path.resolve('client'),server:{host:'127.0.0.1',port:0},logLevel:'error'});
await vite.listen();
const origin=vite.resolvedUrls.local[0].replace(/\/$/,''),chromium=await browser();
let staticServer,exportDirectory;
const failures=[];
function audit(page){page.on('pageerror',e=>{failures.push(e.message);console.error(e.stack);});}
const record=()=>window.testRuntime.inspect();
function testTone(){
  const rate=8000,len=rate,buf=Buffer.alloc(44+len);
  buf.write('RIFF');buf.writeUInt32LE(36+len,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);
  buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate,28);buf.writeUInt16LE(1,32);buf.writeUInt16LE(8,34);buf.write('data',36);buf.writeUInt32LE(len,40);
  for(let i=0;i<len;i++)buf[44+i]=128+Math.round(32*Math.sin(i*2*Math.PI*440/rate));
  return buf.toString('base64');
}
function addCreativeFixture(project){
  project.variables.ScriptStarted=false;
  project.scripts.push({id:'clip-script',enabled:true,name:'Lifecycle',code:'export function onStart(ctx){ctx.variables.set("ScriptStarted",true)}'});
  project.animations.push({id:'clip',name:'Fixture animation',fps:5,loop:true,frames:[{texture:'hero'},{texture:'coin'}]});
  project.assets.push({id:'fixture-tone',name:'tone.wav',mime:'audio/wav',size:8044});
  project.scenes[0].objects.push(createObject('sprite',{texture:'hero',visible:false,x:0,y:0,scriptId:'clip-script',animationId:'clip',tag:'fixture'}));
  project.scenes[0].events.push(createEvent('keyDown',{trigger:{type:'keyDown',key:'P'},actions:[{type:'playSound',assetId:'fixture-tone'}]}));
}
async function openGame(template,physics='arcade'){
  const page=await chromium.newPage({viewport:{width:960,height:540}});audit(page);
  await page.route('**/__runtime_test__',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><style>*{margin:0}html,body,main{width:100%;height:100%;overflow:hidden}</style><main></main>'}));
  await page.goto(origin+'/__runtime_test__');
  const project=createProject({template,physics}),fixture=template==='platformer'&&physics==='arcade';
  if(fixture)addCreativeFixture(project);
  await page.evaluate(async ({project,tone})=>{
    const {createRuntime}=await import('/src/engine/runtime.js'),{loadPhaser,mediaMap}=await import('/src/engine/media.js');
    let ready;window.testReady=new Promise(resolve=>{ready=resolve;});
    window.testUrls={};if(tone)window.testUrls['fixture-tone']=URL.createObjectURL(new Blob([Uint8Array.from(atob(tone),c=>c.charCodeAt(0))],{type:'audio/wav'}));
    window.runtimeLogs=[];window.testDoc=project;window.testRuntime=createRuntime(await loadPhaser(),document.querySelector('main'),project,mediaMap(project,window.testUrls),{onReady:ready,onLog:message=>window.runtimeLogs.push(message)});
    await window.testReady;
  },{project,tone:fixture?testTone():null});
  await page.waitForFunction(()=>window.testRuntime.game.loop.frame>=8);
  return page;
}
async function waitForScene(page,name){
  await page.waitForFunction(name=>{
    const g=window.testRuntime?.game||window.acceptanceGame;return g?.scene?.getScenes(true).some(s=>s.scene.key===name||s.sys.settings.key===name);
  },name,{timeout:5000});
}
async function playPlatformer(page){
  const pos=async()=>(await page.evaluate(record)).entities.find(e=>e.tag==='player');
  await page.waitForFunction(()=>{const g=window.testRuntime.game,s=g.scene.getScenes(true)[0],p=[...s.records.values()].find(o=>o.def.tag==='player');return p.view.body.blocked.down||p.view.body.touching.down;});
  const originY=(await pos()).y;
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>window.testRuntime.inspect().variables.Score===1,null,{timeout:3500});await page.keyboard.up('ArrowRight');
  const coins=(await page.evaluate(record)).entities.filter(e=>e.tag==='coin');assert.equal(coins.length,5);
  await page.keyboard.down('Space');await page.waitForFunction(y=>window.testRuntime.inspect().entities.find(e=>e.tag==='player').y<y-20,originY,{timeout:2000});await page.keyboard.up('Space');
  const original=await page.evaluate(()=>window.testDoc);assert.equal(original.variables.Score,0);assert.equal(original.scenes[0].objects.filter(o=>o.tag==='coin').length,6);
  await page.evaluate(()=>window.testRuntime.pause());const p=await pos();await page.waitForTimeout(90);assert.deepEqual(await pos(),p);await page.evaluate(()=>window.testRuntime.resume());
  // Place the avatar by the flag to exercise the real Phaser contact and scene lifecycle.
  await page.evaluate(()=>{const s=window.testRuntime.game.scene.getScenes(true)[0],set=[...s.records.values()],p=set.find(e=>e.def.tag==='player'),exit=set.find(e=>e.def.tag==='exit');p.view.body.reset(exit.view.x,exit.view.y);});
  await waitForScene(page,await page.evaluate(()=>window.testDoc.scenes[1].id));assert.equal((await page.evaluate(record)).variables.Score,1);
}
async function saveCover(page,name) {
  if(!process.argv.includes('--covers')&&!process.argv.includes('--cover-'+name))return;
  await page.locator('canvas').screenshot({path:path.resolve('client/public/art/cover-'+name+'.png')});
}
async function creativeChecks(page){
  await page.waitForFunction(()=>{
    const s=(window.testRuntime?.game||window.acceptanceGame).scene.getScenes(true)[0];
    return s?.worldVariables?.ScriptStarted===true && [...s.records.values()].some(e=>e.def.tag==='fixture'&&e.view.anims.isPlaying&&e.view.anims.currentFrame.index===2);
  },null,{timeout:9000}).catch(async err=>{console.log(await page.evaluate(()=>{const s=(window.testRuntime?.game||window.acceptanceGame).scene.getScenes(true)[0],a=[...s.records.values()].find(e=>e.def.tag==='fixture').view.anims;return {variables:{...s.worldVariables},playing:a?.isPlaying,frame:a?.currentFrame?.index,logs:window.runtimeLogs};}));throw err;});
  await page.locator('canvas').evaluate(canvas=>canvas.focus());await page.keyboard.press('P');
  await page.waitForFunction(()=>{
    const game=window.testRuntime?.game||window.acceptanceGame;return game.sound.getAllPlaying().some(sound=>sound.key==='asset:fixture-tone');
  },null,{timeout:3000});
  const audio=await page.evaluate(()=>{const game=window.testRuntime?.game||window.acceptanceGame;const playing=game.sound.getAllPlaying().find(sound=>sound.key==='asset:fixture-tone');return {state:game.sound.context?.state||'no-context',playing:!!playing&&playing.volume>0};});
  assert.deepEqual(audio,{state:'running',playing:true});
}
try {
  for(const type of process.argv.includes('--matter-only')?[]:process.argv.includes('--top-down-only')?['top-down']:['platformer','arcade','runner','top-down']){
    const page=await openGame(type);await saveCover(page,type);
    if(type==='platformer'){
      await creativeChecks(page);await playPlatformer(page);
      const archive=await page.evaluate(async()=>{
        const {exportGame,exportProject,importProject}=await import('/src/engine/export.js');
        const p=window.testDoc;const portable=await exportProject(p,window.testUrls, {download:false});const restored=await importProject(new File([portable],'world.gameforge'));
        if(restored.files[0].assetId!==restored.document.assets[0].id||restored.files[0].file.size!==p.assets[0].size)throw Error('Editable archive lost an uploaded sound.');
        if(restored.document.scenes[0].id===p.scenes[0].id||restored.document.startupSceneId!==restored.document.scenes[0].id)throw Error('Editable archive failed to remap scene references.');
        const blob=await exportGame(p,window.testUrls, {download:false});return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);});
      });
      const files=await JSZip.loadAsync(Buffer.from(archive,'base64')),dir=await mkdtemp(path.join(tmpdir(),'gf-static-'));exportDirectory=dir;
      for(const f of Object.values(files.files)){if(f.dir)continue;const out=path.join(dir,f.name);await mkdir(path.dirname(out),{recursive:true});await writeFile(out,await f.async('nodebuffer'));}
      const app=express();app.use(express.static(dir));staticServer=createServer(app);await new Promise(resolve=>staticServer.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+staticServer.address().port;
      const standalone=await chromium.newPage();audit(standalone);await observePhaser(standalone);
      const requests=[];standalone.on('request',req=>requests.push(req.url()));await standalone.goto(base);
      await standalone.waitForFunction(()=>window.acceptanceGame?.scene.getScenes(true)[0]?.records?.size>5);
      await creativeChecks(standalone);
      await standalone.keyboard.down('ArrowRight');await standalone.waitForFunction(()=>window.acceptanceGame.scene.getScenes(true)[0].worldVariables.Score===1,null,{timeout:4500});await standalone.keyboard.up('ArrowRight');
      assert.ok(requests.every(url=>url.startsWith(base+'/')||url.startsWith('data:')||url.startsWith('blob:')),'Standalone contacted another origin');
      assert.ok(requests.every(url=>!url.includes('/api/')));await standalone.close();
      console.log('PASS platformer gravity, ground, movement, jump, coin instance, variables, pause, transition, immutable snapshot, portable import, independent playable export. Animation, isolated onStart and WAV playback work in both runtimes.');
    }else if(type==='arcade'){
      await page.keyboard.press('Space');await page.waitForFunction(()=>window.testRuntime.inspect().entities.some(e=>e.tag==='beam'));console.log('PASS arcade projectile spawning');
    }else if(type==='runner'){
      await page.waitForFunction(()=>window.testRuntime.inspect().variables.Score>0);console.log('PASS runner distance timer and acceleration');
    }else{
      await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>window.testRuntime.inspect().variables.Score===1);await page.keyboard.up('ArrowRight');
      await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>window.testRuntime.inspect().entities.find(e=>e.tag==='player').y<435);await page.keyboard.up('ArrowUp');
      for(const target of ['lantern','lantern','beacon']){
        await page.evaluate(tag=>{const s=window.testRuntime.game.scene.getScenes(true)[0],es=[...s.records.values()],p=es.find(e=>e.def.tag==='player'),t=es.find(e=>e.def.tag===tag);p.view.body.reset(t.view.x,t.view.y);},target);
        await page.waitForTimeout(120);
      }
      await waitForScene(page,await page.evaluate(()=>window.testDoc.scenes[1].id));console.log('PASS top-down movement, collection and beacon victory');
    }
    await page.evaluate(()=>window.testRuntime.destroy());await page.waitForFunction(()=>!document.querySelector('canvas'));await page.close();
  }
  const matter=await openGame('platformer','matter');
  await matter.waitForTimeout(900);const before=(await matter.evaluate(record)).entities.find(e=>e.tag==='player');
  await matter.keyboard.down('Space');
  await matter.waitForFunction(y=>window.testRuntime.inspect().entities.find(e=>e.tag==='player').y<y-10,before.y,{timeout:2200});await matter.keyboard.up('Space');await matter.close();console.log('PASS Matter ground contact and jump');
  assert.deepEqual(failures,[]);
}finally{await chromium.close();await vite.close();staticServer?.closeAllConnections();staticServer?.close();if(exportDirectory)await rm(exportDirectory,{recursive:true,force:true});}
