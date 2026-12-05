import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {browser} from './browser.js';
import {serveTest} from './serve-test.js';
import {createProject} from '../shared/game.js';
const env=await serveTest(),b=await browser(),page=await b.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));const headers={'X-GameForge-Request':'1',Origin:env.base};
const email=randomUUID()+'@example.test',btn=name=>page.getByRole('button',{name,exact:true});
try{
 const sign=await page.request.post(env.base+'/api/auth/register',{headers,data:{email,username:'player'+randomUUID().slice(0,6),password:randomUUID()+'a9'}});
 assert.equal(sign.status(),201);const auth=await sign.json();
 const created=await page.request.post(env.base+'/api/projects',{headers:{...headers,Authorization:'Bearer '+auth.accessToken},data:{document:createProject({template:'platformer'})}});
 assert.equal(created.status(),201);const project=await created.json();
 await page.goto(env.base+'/editor/'+project.id);await btn('Take editor tour').click();
 for(let i=0;i<6;i++)await btn('Next').click();await btn('Done').click();await page.reload();await page.waitForSelector('.gf-world');assert.equal(await btn('Take editor tour').count(),0);
 async function open(){await btn('Project').click();await page.getByRole('menuitem',{name:'Version history'}).click()}
 await open();await page.getByLabel('Version name',{exact:true}).fill('Baseline');await btn('Save version').click();await btn('Restore Baseline').waitFor();await btn('Close dialog').click();
 await page.getByLabel('Object name',{exact:true}).fill('Test change');await open();await btn('Restore Baseline').click();await btn('Restore version').click();await btn('Restore Before restore').waitFor();await btn('Close dialog').click();
 await page.getByRole('treeitem').filter({hasText:'Wayfarer'}).click();assert.equal(await page.getByLabel('Object name',{exact:true}).inputValue(),'Wayfarer');
 await open();await btn('Delete Baseline').click();await btn('Delete version').click();await btn('Delete Baseline').waitFor({state:'hidden'});await btn('Close dialog').click();
 await page.reload();await page.getByRole('treeitem').filter({hasText:'Wayfarer'}).waitFor();assert.deepEqual(errors,[]);
 console.log('PASS · optional seven-step guide, persisted dismissal, version create, restore, automatic before-restore backup, delete, and reload against PostgreSQL');
}catch(err){console.error(errors,await page.locator('body').innerText());throw err}finally{await b.close();await env.pool.query('DELETE FROM users WHERE email=$1',[email]);await env.stop()}

