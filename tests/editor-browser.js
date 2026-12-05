import assert from 'node:assert/strict';
import {browser} from './browser.js';
import {mkdir} from 'node:fs/promises';
const base=process.env.TEST_CLIENT_ORIGIN||'http://localhost:5173';
const b=await browser(),page=await b.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);
const errors=[],failures=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=500)failures.push([r.status(),r.url()])});const btn=(name)=>page.getByRole('button',{name,exact:true});const label=(name)=>page.getByLabel(name,{exact:true});
try{
 await page.goto(base+'/editor/demo/platformer');await page.locator('.gf-world').waitFor();
 await page.getByRole('treeitem').filter({hasText:'Wayfarer'}).click();
 assert.equal(await label('Object name').inputValue(),'Wayfarer');
 const player=page.locator('.gf-world [aria-label="Wayfarer"]');let box=await player.boundingBox();let x=Number(await label('Position X').inputValue());
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+45,box.y+box.height/2+10,{steps:4});await page.mouse.up();await page.waitForFunction(old=>Number(document.querySelector('input[aria-label="Position X"]').value)>old+20,x);
 await btn('Undo').click();await page.waitForFunction(old=>Number(document.querySelector('input[aria-label="Position X"]').value)===old,x);await btn('Redo').click();await page.waitForFunction(old=>Number(document.querySelector('input[aria-label="Position X"]').value)>old,x);
 await btn('Scale (S)').click();const handle=player.locator('.gf-handle.se');box=await handle.boundingBox();const w=Number(await label('Width').inputValue());await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+12,box.y+box.height/2+19,{steps:3});await page.mouse.up();await page.waitForFunction(old=>Number(document.querySelector('input[aria-label="Width"]').value)>old,w);
 await btn('Rotate (R)').click();box=await player.locator('.gf-handle.rotation').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+35,box.y+box.height/2+20,{steps:3});await page.mouse.up();await page.waitForFunction(()=>Number(document.querySelector('input[aria-label="Rotation °"]').value)!==0);
 await page.getByRole('tab',{name:'Scripts',exact:true}).click();await btn('Create script').click();await label('Script name').fill('Behavior.js');await page.locator('dialog[open]').getByRole('button',{name:'Save',exact:true}).click();await page.locator('.monaco-editor').waitFor();await btn('Attach to Wayfarer').click();await btn('Detach from Wayfarer').waitFor();console.log('PASS · select, move, scale, rotate, inspector, history and lazy Monaco editing');
 await page.getByRole('tab',{name:'Animation'}).click();await btn('New clip').click();await btn('Append frame').click();await label('New frame source').selectOption('slime');await btn('Append frame').click();await btn('Play animation').click();await btn('Pause animation').click();await btn('Assign to selected sprite').click();
 await page.getByRole('tab',{name:'Assets'}).click();await label('Search assets').fill('Trail pine');assert.equal(await page.locator('.gf-assetgrid>button').count(),1);await page.locator('.gf-assetgrid>button').dragTo(page.locator('.gf-view'));assert.equal(await label('Object name').inputValue(),'Trail pine');console.log('PASS · animation clip, frame playback, assignment, asset filtering and drag/drop');
 await page.setViewportSize({width:390,height:844});await btn('Toggle hierarchy panel').click();await page.getByRole('treeitem').filter({hasText:'Wayfarer'}).click();await btn('Close panel').click({position:{x:355,y:18}});await btn('Toggle inspector panel').click();assert(await label('Object name').isVisible());await btn('Close panel').click({position:{x:12,y:18}});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);await mkdir('.local',{recursive:true});await page.screenshot({path:'.local/editor-mobile.png'});console.log('PASS · mobile hierarchy, inspector drawers and viewport width');
 assert.deepEqual(errors,[]);console.log('Browser 5xx',failures);if(failures.length&&process.env.STRICT_TEST_HTTP)assert.deepEqual(failures,[]);
}finally{await b.close()}


