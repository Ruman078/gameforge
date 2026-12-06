import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {join,dirname,resolve,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import express from 'express';
import JSZip from 'jszip';
import {browser,observePhaser} from './browser.js';
import {serveTest,listen,close} from './serve-test.js';

const env=await serveTest(),b=await browser(),page=await b.newPage({viewport:{width:1440,height:960},acceptDownloads:true});
await observePhaser(page);
page.setDefaultTimeout(10000);
const temp=await mkdtemp(join(tmpdir(),'gameforge-acceptance-')),email='qa-'+randomUUID()+'@example.test',password=randomUUID()+'a9';
const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
let throttleSession;
const button=name=>page.getByRole('button',{name,exact:true});
const input=name=>page.getByLabel(name,{exact:true});
const activeDialog=()=>page.locator('dialog[open]').last();
let standalone,step='start';
function phase(note){step=note;console.log('• '+note);}
function testTone(){
 const rate=8000,samples=rate/2,buf=Buffer.alloc(44+samples);
 buf.write('RIFF',0);buf.writeUInt32LE(36+samples,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);
 buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);buf.writeUInt32LE(rate,28);
 buf.writeUInt16LE(1,32);buf.writeUInt16LE(8,34);buf.write('data',36);buf.writeUInt32LE(samples,40);
 for(let i=0;i<samples;i++)buf[44+i]=128+Math.round(32*Math.sin(i*2*Math.PI*440/rate));
 return buf;
}
async function menu(name,item){await button(name).click();await page.getByRole('menuitem',{name:item,exact:false}).click();}
async function newScene(name){await menu('Scene','New scene');const dlg=activeDialog();await dlg.getByLabel('Scene name').fill(name);await dlg.getByRole('button',{name:'Create',exact:true}).click();}
async function add(type){await page.locator('.gf-toolbaradd').click();await activeDialog().getByRole('button',{name:type,exact:true}).click();}
async function edit(values){for(const [field,value] of Object.entries(values)){const el=input(field);if(await el.evaluate(n=>n.tagName)==='SELECT')await el.selectOption(value);else await el.fill(String(value));}}
async function addBuiltIn(name){await page.getByRole('tab',{name:'Assets',exact:true}).click();await page.locator('.gf-assets .gf-assetgrid button').filter({hasText:name}).first().click();await activeDialog().getByRole('button',{name:'Add to scene'}).click();}
async function screenshotWithReveals(name,path,width,height){await page.setViewportSize({width,height});await page.goto(env.base+path);if(name==='editor-demo')await page.locator('.gf-editor').waitFor();else await page.locator('h1').first().waitFor();await page.waitForTimeout(250);await page.evaluate(async()=>{const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));const step=Math.max(280,Math.floor(window.innerHeight*0.72));for(let y=0;y<document.documentElement.scrollHeight;y+=step){window.scrollTo({top:y,behavior:'instant'});await pause(80);}window.scrollTo({top:0,behavior:'instant'});await pause(350);});await page.screenshot({path:`.local/audit/round4-step11/${name}-${width}.png`,fullPage:true});}
async function rule(name,trigger,args,actions,condition){
 await button('Add event').click();const d=activeDialog();await d.getByLabel('Event name').fill(name);await d.getByLabel('Trigger',{exact:true}).selectOption(trigger);
 async function fields(scope,props){for(const [label,value] of Object.entries(props)){const el=scope.getByLabel(label,{exact:true});if(await el.evaluate(n=>n.tagName)==='SELECT')await el.selectOption(value);else await el.fill(String(value));}}
 await fields(d.locator('section').first(),args);
 if(condition){await d.getByRole('button',{name:'Add condition'}).click();const c=d.locator('.gf-entry').last();await c.getByLabel('Condition',{exact:true}).selectOption(condition.type);await fields(c,condition.fields);}
 for(const [type,props] of actions){await d.getByRole('button',{name:'Add action'}).click();const row=d.locator('.gf-entry').last();await row.getByLabel('Action',{exact:true}).selectOption(type);await fields(row,props);}
 await d.getByRole('button',{name:'Save event'}).click();
}
async function actualGameTest(target){
 async function waitStep(label,predicate,arg){
  try { await target.waitForFunction(predicate,arg); }
  catch(error) {
   const state=await target.evaluate(()=>{const s=window.acceptanceGame.scene.getScenes(true)[0];return {variables:{...s.worldVariables},entities:[...s.records.values()].map(e=>({tag:e.def.tag,x:e.view.x,y:e.view.y,blocked:e.view.body?.blocked,alive:e.alive}))};});
    throw new Error(label+' failed: '+error.message+' Runtime state: '+JSON.stringify(state),{cause:error});
  }
 }
 await waitStep('create entities',()=>window.acceptanceGame?.scene.getScenes(true)[0]?.records?.size>=7);
 await waitStep('initial grounded',()=>{const s=window.acceptanceGame.scene.getScenes(true)[0];const p=[...s.records.values()].find(e=>e.def.tag==='player');return !!p.view.body?.blocked.down;});
 await target.locator('canvas').click();
 await target.keyboard.press('P');
 try{await target.waitForFunction(()=>{
  const sound=window.acceptanceGame?.sound,playing=sound?.getAllPlaying().find(item=>item.key.startsWith('asset:'));
  return sound?.context?.state==='running'&&playing&&playing.volume>0;
 },null,{timeout:3000});}catch(error){
  console.error('Uploaded audio diagnostic:',await target.evaluate(()=>{const sound=window.acceptanceGame?.sound;return {context:sound?.context?.state,locked:sound?.locked,muted:sound?.mute,cache:sound?.game?.cache?.audio?.getKeys?.(),playing:sound?.getAllPlaying?.().map(item=>({key:item.key,volume:item.volume}))};}));
  throw error;
 }
 const audio=await target.evaluate(()=>({state:window.acceptanceGame.sound.context?.state,playing:window.acceptanceGame.sound.getAllPlaying().some(item=>item.key.startsWith('asset:')&&item.volume>0)}));
 assert.deepEqual(audio,{state:'running',playing:true});
 const y=await target.evaluate(()=>[...window.acceptanceGame.scene.getScenes(true)[0].records.values()].find(e=>e.def.tag==='player').view.y);
 await target.keyboard.down('Space');
 await waitStep('jump',y=>[...window.acceptanceGame.scene.getScenes(true)[0].records.values()].find(e=>e.def.tag==='player')?.view.y<y-12,y);
 await target.keyboard.up('Space');
 await waitStep('landing',()=>[...window.acceptanceGame.scene.getScenes(true)[0].records.values()].find(e=>e.def.tag==='player')?.view.body.blocked.down);
 await target.keyboard.down('ArrowRight');
 await waitStep('first pickup',()=>window.acceptanceGame.scene.getScenes(true)[0]?.worldVariables?.Score===1);
 await target.keyboard.up('ArrowRight');
 const lives=await target.evaluate(()=>{const s=window.acceptanceGame.scene.getScenes(true)[0];return {coins:[...s.records.values()].filter(e=>e.def.tag==='coin').length,text:[...s.records.values()].filter(e=>e.def.type==='text').map(e=>e.view.text)};});
 assert.equal(lives.coins,2);assert(lives.text.includes('Score 1'));
 await target.keyboard.down('ArrowRight');
 await target.waitForFunction(()=>window.acceptanceGame.scene.getScenes(true)[0]?.worldVariables?.Score===3);
 await target.waitForFunction(()=>window.acceptanceGame.scene.getScenes(true)[0]?.records && [...window.acceptanceGame.scene.getScenes(true)[0].records.values()].some(e=>e.def.text==='Game over'));
 await target.keyboard.up('ArrowRight');
}
try{
 phase('Inspect public and editor routes at 375 and 1440 pixels');await mkdir('.local/audit/round4-step11',{recursive:true});for(const [name,path] of [['landing','/'],['templates','/templates'],['guide','/guide'],['about','/about'],['editor-demo','/editor/demo/platformer']]){await screenshotWithReveals(name,path,1440,960);await screenshotWithReveals(name,path,375,812);}phase('Verify Mosslight footage advances to the next starter');await page.goto(env.base+'/');await page.locator('.gf-hero').waitFor();await page.waitForFunction(()=>document.querySelector('.hero-picker [role="tab"][aria-selected="true"]')?.textContent?.includes('Orbit Breaker'),undefined,{timeout:20000});
 phase('Register, sign out, and sign in');await page.goto(env.base+'/signup');await input('Username').fill('TestCreator');await input('Email address').fill(email);await input('Password').fill(password);await button('Create account').click();await page.waitForURL('**/projects');
 await page.getByTitle('Sign out').click();await page.waitForURL(env.base+'/');await page.goto(env.base+'/signin');await input('Email address').fill(email);await input('Password').fill(password);await button('Sign in').click();await page.waitForURL('**/projects');
 phase('Measure Projects and editor readiness under throttling');throttleSession=await page.context().newCDPSession(page);await throttleSession.send('Network.enable');await throttleSession.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular3g'});await throttleSession.send('Emulation.setCPUThrottlingRate',{rate:4});const projectsNavigationStartedAt=Date.now();await page.goto(env.base+'/projects');await page.getByRole('link',{name:'Create project'}).first().waitFor();const projectsReadyMs=Date.now()-projectsNavigationStartedAt;
 phase('Create an empty platformer and record first editor frame');await page.getByRole('link',{name:'Create project'}).first().click();await input('Project name').fill('Acceptance world');await activeDialog().getByRole('button',{name:/Advanced settings/}).click();await activeDialog().getByRole('combobox',{name:'Game type'}).click();await activeDialog().getByRole('option',{name:'Platformer'}).click();await activeDialog().getByRole('combobox',{name:'Resolution preset'}).click();await activeDialog().getByRole('option',{name:/800 × 600/}).click();await page.evaluate(()=>performance.mark('editor-navigation-start'));await activeDialog().getByRole('button',{name:'Create project'}).click();await page.waitForURL('**/editor/*');await page.waitForFunction(()=>performance.getEntriesByName('editor-ready').length>0,undefined,{timeout:60000});const editorReadyMs=await page.evaluate(()=>performance.getEntriesByName('editor-ready').at(-1).startTime-performance.getEntriesByName('editor-navigation-start').at(-1).startTime);const performanceResult={testedAt:new Date().toISOString(),throttling:{cpuRate:4,latencyMs:150,downloadKbps:1600,uploadKbps:750},projectsReadyMs:Math.round(projectsReadyMs),editorReadyMs:Math.round(editorReadyMs)};await mkdir('.local/audit',{recursive:true});await writeFile('.local/audit/editor-ready-performance.json',JSON.stringify(performanceResult,null,2));console.log('PERF '+JSON.stringify(performanceResult));await throttleSession.send('Emulation.setCPUThrottlingRate',{rate:1});await throttleSession.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await throttleSession.detach();throttleSession=null;await page.setViewportSize({width:1440,height:960});
 await newScene('Gameplay');const main=await input('Active scene').inputValue();await button('Manage scenes').click();await button('Set as startup scene').click();await activeDialog().getByRole('button',{name:'Close dialog'}).click();
 await newScene('Game over');const end=await input('Active scene').inputValue();await add('Text');await edit({'Text content':'Game over'});await input('Active scene').selectOption(main);
 phase('Upload sprite and WAV audio, configure physics, and build ground');await page.getByRole('tab',{name:'Assets',exact:true}).click();await page.locator('.gf-assets input[type=file]').setInputFiles([{name:'hero.png',mimeType:'image/png',buffer:await readFile('client/public/art/hero.png')},{name:'tone.wav',mimeType:'audio/wav',buffer:testTone()}]);await page.locator('.gf-assets .gf-assetgrid button').filter({hasText:'tone.wav'}).waitFor();
 const asset=page.locator('.gf-assets .gf-assetgrid button').filter({hasText:'hero.png'});await asset.dragTo(input('Interactive scene viewport'));
 await edit({'Object name':'Player','Tag':'player','Position X':100,'Position Y':365,'Width':42,'Height':48,'Body type':'dynamic'});
 await add('Rectangle');await edit({'Object name':'Ground','Tag':'ground','Position X':400,'Position Y':500,'Width':800,'Height':64,'Body type':'static'});
 phase('Create, duplicate, and position collectibles and an enemy');await addBuiltIn('Sun coin');await edit({'Position X':210,'Position Y':443});
 for(const x of [320,425]){await menu('Edit','Duplicate');await edit({'Position X':x,'Position Y':443});}
 await addBuiltIn('Bramble slime');await edit({'Position X':585,'Position Y':448});
 await add('Text');await edit({'Object name':'Score text','Text content':'Score {Score}','Position X':100,'Position Y':40});
 phase('Author movement, grounded jump, pickup, score, and transition rules');await page.getByRole('tab',{name:/Events/}).click();await button('Variables').click();await input('New variable').fill('Score');await button('Add variable').click();await activeDialog().getByRole('button',{name:'Close dialog'}).click();
 await rule('Walk','keyHeld',{Key:'RIGHT'},[['velocityX',{Target:'player',Value:260}]]);
 await rule('Stop','keyUp',{Key:'RIGHT'},[['velocityX',{Target:'player',Value:0}]]);
 await rule('Jump','keyDown',{Key:'SPACE'},[['jump',{Target:'player',Value:450}]],{type:'grounded',fields:{Target:'player'}});
 await rule('Play uploaded sound','keyDown',{Key:'P'},[['playSound',{Sound:{label:'tone.wav'},Volume:1}]]);
 await rule('Pick up coin','overlap',{'First object':'player','Other object':'coin'},[['addVariable',{Variable:'Score',Value:1}],['destroy',{Target:'$other'}]]);
 await rule('Enemy contact','overlap',{'First object':'player','Other object':'enemy'},[['changeScene',{'Destination scene':end}]]);
 phase('Play using the keyboard, collect individual coins, and transition');await button('Play').click();await actualGameTest(page);await button('Stop').click();
 assert.equal(await page.locator('.gf-world [data-entity]').count(),7);
 phase('Save, refresh, restore assets and scenes from PostgreSQL');await page.getByRole('button',{name:/Save project/}).click();await page.locator('.gf-status').getByText('Saved',{exact:true}).waitFor();await page.reload();await page.getByRole('tab',{name:'Assets',exact:true}).waitFor();
 assert.equal(await input('Active scene').inputValue(),main);assert.equal(await page.locator('.gf-world [data-entity]').count(),7);assert.equal(await page.locator('.gf-assets .gf-assetname').getByText('hero.png',{exact:true}).count(),1);
 phase('Publish the single-file game, open its public page, play, and unpublish');await page.getByRole('button',{name:'Publish',exact:true}).click();await page.getByRole('heading',{name:'Your game is published'}).waitFor();
 const publishLink=await page.getByLabel('Public game link').inputValue();assert.match(publishLink,/\/play\/[0-9a-f-]{36}$/i);
 await page.getByRole('button',{name:'Update published game'}).click();assert.equal(await page.getByLabel('Public game link').inputValue(),publishLink);
  const popupPromise=page.waitForEvent('popup');await page.getByRole('link',{name:'Open game'}).click();const publicPage=await popupPromise;const playDiagnostics=[];publicPage.on('pageerror',error=>playDiagnostics.push({type:'pageerror',message:error.message}));publicPage.on('requestfailed',request=>playDiagnostics.push({type:'requestfailed',url:request.url(),error:request.failure()?.errorText}));publicPage.on('response',response=>{if(response.status()>=400)playDiagnostics.push({type:'http',status:response.status(),url:response.url()})});await publicPage.waitForLoadState('domcontentloaded');await publicPage.getByRole('heading',{name:'Acceptance world'}).waitFor();
  assert.match(await publicPage.locator('meta[property="og:image"]').getAttribute('content'),/\/(?:og-image\.png|art\/cover-platformer\.png)$/);assert.equal(await publicPage.getByRole('link',{name:'Make your own'}).getAttribute('href'),'/templates');
  await observePhaser(publicPage);await publicPage.addInitScript(()=>{window.__gameforgePlayDebug={messages:[],fetches:[]};window.addEventListener('message',event=>window.__gameforgePlayDebug.messages.push({type:event.data?.type,fromFrame:event.source===document.getElementById('published-game')?.contentWindow}));const nativeFetch=window.fetch.bind(window);window.fetch=(...args)=>{const record={url:String(args[0])};window.__gameforgePlayDebug.fetches.push(record);return nativeFetch(...args).then(response=>{record.status=response.status;response.clone().arrayBuffer().then(bytes=>record.bytes=bytes.byteLength);return response;}).catch(error=>{record.error=error.message;throw error;});};});await publicPage.reload();await publicPage.getByRole('heading',{name:'Acceptance world'}).waitFor();await publicPage.waitForFunction(()=>document.getElementById('published-game')?.src.endsWith('/game'));const gameFrame=publicPage.frames().find(frame=>frame.url().includes('/play/')&&frame.url().endsWith('/game'));assert.ok(gameFrame,'published game iframe loaded: '+JSON.stringify(publicPage.frames().map(frame=>frame.url())));await gameFrame.waitForLoadState('domcontentloaded');
  try{await gameFrame.locator('canvas').waitFor({timeout:15000});}catch(error){const state=await gameFrame.evaluate(()=>({url:location.href,title:document.title,body:document.body.innerText.slice(0,1200),phaserLoaded:typeof Phaser!=='undefined',acceptedGame:!!window.acceptanceGame,scripts:[...document.scripts].map(script=>({src:script.src,hasInlineCode:!!script.textContent}))})).catch(frameError=>({frameError:frameError.message}));const parentState=await publicPage.evaluate(()=>({debug:window.__gameforgePlayDebug,scripts:[...document.scripts].map(script=>script.textContent.slice(0,600)),head:document.head.innerHTML.slice(0,1000)}));console.error('Published game diagnostics:',JSON.stringify({playDiagnostics,frames:publicPage.frames().map(frame=>frame.url()),state,parentState}));throw error;}
 const framedGame={waitForFunction:(...args)=>gameFrame.waitForFunction(...args),evaluate:(...args)=>gameFrame.evaluate(...args),locator:(...args)=>gameFrame.locator(...args),keyboard:publicPage.keyboard};
 await actualGameTest(framedGame);await publicPage.close();
 await page.getByRole('button',{name:'Unpublish',exact:true}).click();await activeDialog().getByRole('button',{name:'Unpublish',exact:true}).click();
 await page.getByRole('button',{name:'Back to workspace'}).click();await page.waitForURL('**/projects');await page.locator('.gf-published-badge').waitFor({state:'detached'});await page.getByRole('link',{name:'Acceptance world'}).click();await page.waitForURL('**/editor/*');await page.getByRole('tab',{name:'Assets',exact:true}).waitFor();
 phase('Download playable ZIP and serve it from an independent origin');
 const downloadPromise=page.waitForEvent('download');await menu('Export','Export HTML5 archive (.zip)');const download=await downloadPromise;const zip=await JSZip.loadAsync(await readFile(await download.path()));
 for(const file of ['index.html','game.js','runtime/phaser.min.js','runtime/runtime.js','data/project.json'])assert(zip.file(file),file);
 for(const entry of Object.values(zip.files)){if(entry.dir)continue;const path=resolve(temp,entry.name);assert(path.startsWith(resolve(temp)+sep));await mkdir(dirname(path),{recursive:true});await writeFile(path,await entry.async('nodebuffer'));}
 const staticApp=express();staticApp.use(express.static(temp));standalone=createServer(staticApp);const origin=await listen(standalone);const independent=await b.newContext();const game=await independent.newPage();await observePhaser(game);const urls=[];game.on('request',r=>urls.push(r.url()));game.on('pageerror',e=>pageErrors.push(e.message));await game.goto(origin);await actualGameTest(game);assert(urls.every(url=>url.startsWith(origin+'/')||url.startsWith('blob:')||url.startsWith('data:')));await independent.close();
 assert.deepEqual(pageErrors,[]);console.log('PASS · Complete authoring, persistence, preview and standalone export scenario.');
}catch(error){
 await mkdir('.local',{recursive:true});await page.screenshot({path:'.local/acceptance-failure.png'}).catch(()=>{});
 const diagnostic=await env.pool.query('SELECT definition FROM events WHERE project_id IN (SELECT p.id FROM projects p JOIN users u ON u.id=p.user_id WHERE u.email=$1) ORDER BY position',[email]);
 await writeFile('.local/acceptance-rules.json',JSON.stringify(diagnostic.rows,null,2));
 console.error('Failed during '+step);throw error;
}
finally{await throttleSession?.detach().catch(()=>{});await b.close();if(standalone)await close(standalone);await env.pool.query('DELETE FROM users WHERE email=$1',[email]);await env.stop();await rm(temp,{recursive:true,force:true});}
