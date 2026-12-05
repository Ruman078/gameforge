import assert from 'node:assert/strict';
import path from 'node:path';
import {createServer as createViteServer} from 'vite';
import {browser} from './browser.js';
import {createEvent,createObject,createProject} from '../shared/game.js';
import {particlePreset} from '../shared/effects.js';
import {hudDefaults} from '../client/src/engine/hud.js';

const vite=await createViteServer({root:path.resolve('client'),server:{host:'127.0.0.1',port:0},logLevel:'error'});
await vite.listen();
const origin=vite.resolvedUrls.local[0].replace(/\/$/,''),chromium=await browser(),page=await chromium.newPage({viewport:{width:960,height:640}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
  await page.route('**/__creative_test__',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><style>*{margin:0}html,body,main{width:100%;height:100%;overflow:hidden}</style><main></main>'}));
  await page.goto(origin+'/__creative_test__');
  const project=createProject({template:'empty',width:640,height:360});
  project.variables.Health=75;
  const scene=project.scenes[0];
  const emitter=createObject('emitter',{id:'smoke-emitter',name:'Smoke emitter',x:100,y:100,particles:{...particlePreset('Explosion'),playing:false,lifetime:3000}});
  const health=createObject('hud',{id:'smoke-health',...hudDefaults('health',project),name:'Health display',x:70,y:28,hud:{...hudDefaults('health',project).hud,variable:'Health'}});
  const pause=createObject('hud',{id:'smoke-pause',...hudDefaults('button',project),name:'Pause game',x:560,y:30,text:'Pause',hud:{...hudDefaults('button',project).hud,action:'pause',showWhen:'playing'}});
  const resume=createObject('hud',{id:'smoke-resume',...hudDefaults('button',project),name:'Resume game',x:560,y:30,text:'Resume',hud:{...hudDefaults('button',project).hud,action:'resume',showWhen:'paused'}});
  scene.objects.push(emitter,health,pause,resume);
  project.prefabs.push({id:'test-spark-prefab',name:'Spark prefab',rootMemberId:'spark-root',members:[{
    id:'spark-root',parentId:null,type:'circle',name:'Spawned spark',tag:'spawned-spark',x:0,y:0,width:18,height:18,color:'#ffe38b',body:'none'
  }]});
  scene.events.push(
    createEvent('keyDown',{name:'Spawn prefab',trigger:{type:'keyDown',key:'P'},actions:[{type:'spawnPrefab',prefabId:'test-spark-prefab',x:200,y:180}]}),
    createEvent('keyDown',{name:'Particle burst',trigger:{type:'keyDown',key:'E'},actions:[{type:'particleBurst',target:emitter.id,count:8}]}),
    createEvent('keyDown',{name:'Update HUD variable',trigger:{type:'keyDown',key:'H'},actions:[{type:'setVariable',variable:'Health',value:40}]}),
    createEvent('keyDown',{name:'Fade camera',trigger:{type:'keyDown',key:'F'},actions:[{type:'cameraFadeOut',duration:1000}]})
  );
  await page.evaluate(async project=>{
    const {loadPhaser,mediaMap}=await import('/src/engine/media.js');
    const {createRuntime}=await import('/src/engine/runtime.js');
    window.testSceneId=project.scenes[0].id;
    let ready;window.runtimeReady=new Promise(resolve=>{ready=resolve;});
    window.runtimeLogs=[];
    window.testRuntime=createRuntime(await loadPhaser(),document.querySelector('main'),project,mediaMap(project,{}),{onReady:ready,onLog:message=>window.runtimeLogs.push(message)});
    await window.runtimeReady;
  },project);
  await page.waitForFunction(()=>window.testRuntime?.game.loop.frame>8);
  const healthBar=page.locator('[role="progressbar"][aria-label="Health display"]');
  await healthBar.waitFor();assert.equal(await healthBar.getAttribute('aria-valuenow'),'75');
  await page.keyboard.press('H');await page.waitForFunction(()=>document.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')==='40');
  await page.keyboard.press('P');await page.waitForFunction(()=>window.testRuntime.inspect().entities.some(entity=>entity.tag==='spawned-spark'));
  await page.keyboard.press('E');await page.waitForFunction(()=>{
    const s=window.testRuntime.game.scene.getScenes(true)[0];return s.records.get('smoke-emitter').view.getAliveParticleCount()>0;
  });
  await page.keyboard.press('F');await page.waitForFunction(()=>window.testRuntime.game.scene.getScenes(true)[0].cameras.main.fadeEffect.isRunning);
  await page.getByRole('button',{name:'Pause game'}).click();
  await page.waitForFunction(()=>window.testRuntime.game.scene.getScene(window.testSceneId).paused);
  assert.equal(await page.getByRole('button',{name:'Resume game'}).isVisible(),true);
  await page.getByRole('button',{name:'Resume game'}).click();
  await page.waitForFunction(()=>!window.testRuntime.game.scene.getScene(window.testSceneId).paused);
  assert.deepEqual(errors,[]);
  console.log('PASS prefab spawning, particle burst, camera fade, variable-bound HUD bar, pause/resume HUD controls; no page errors');
}finally{
  await page.evaluate(()=>window.testRuntime?.destroy()).catch(()=>{});
  await chromium.close();await vite.close();
}
