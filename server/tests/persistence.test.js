import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { readConfig } from '../src/config.js';
import { openPool } from '../src/infrastructure/database.js';
import { migrate } from '../src/infrastructure/migrate.js';
import { createApp } from '../src/app.js';
import { createProject } from '../../shared/game.js';

let pool,app,api,owner,other,document,original,asset,config,sentResetEmail;
const email='test-'+randomUUID()+'@example.test';
const second='test-'+randomUUID()+'@example.test';
const googleEmail='google-'+randomUUID()+'@example.test';
const linkedEmail='linked-'+randomUUID()+'@example.test';
const password='integration-pass-Testing52';
const uploadedPng=await readFile(new URL('../../client/public/art/hero.png',import.meta.url));
const googleProfiles=new Map([
  ['google-credential-new-0000000000000000',{sub:'google-sub-new-'+randomUUID(),email:googleEmail,email_verified:true,name:'Google Creator'}],
  ['google-credential-repeat-000000000000000',{sub:null,email:googleEmail,email_verified:true,name:'Google Creator'}],
  ['google-credential-link-0000000000000000',{sub:'google-sub-link-'+randomUUID(),email:linkedEmail,email_verified:true,name:'Linked Google'}],
  ['google-credential-conflict-0000000000000',{sub:'google-sub-conflict-'+randomUUID(),email:linkedEmail,email_verified:true,name:'Different Account'}],
  ['google-credential-unverified-0000000000',{sub:'google-sub-unverified-'+randomUUID(),email:'unverified-'+randomUUID()+'@example.test',email_verified:false,name:'Unverified'}],
  ['google-credential-delete-0000000000000000',{sub:'google-sub-delete-'+randomUUID(),email:'delete-'+randomUUID()+'@example.test',email_verified:true,name:'Delete Account'}]
]);
googleProfiles.get('google-credential-repeat-000000000000000').sub=googleProfiles.get('google-credential-new-0000000000000000').sub;
const googleClient={async verifyIdToken({idToken,audience}){
  if(audience!=='test-google-client')throw Error('Incorrect test audience');
  const profile=googleProfiles.get(idToken);if(!profile)throw Error('Invalid test credential');
  return {getPayload:()=>profile};
}};
const privateReq=(method,path,user=owner)=>api[method]('/api/v1'+path).set('Authorization','Bearer '+user.accessToken);
const projects='/projects';
const path=()=>projects+'/'+original.id;

before(async()=>{
  const uri=process.env.TEST_DATABASE_URL;
  if(!uri || !new URL(uri).pathname.endsWith('_test') || uri===process.env.DATABASE_URL) throw Error('Set TEST_DATABASE_URL to a dedicated database ending in _test.');
  config=readConfig({...process.env,DATABASE_URL:uri,DATABASE_SSL:['127.0.0.1','localhost'].includes(new URL(uri).hostname)?'false':process.env.DATABASE_SSL,NODE_ENV:'test',GOOGLE_CLIENT_ID:'test-google-client',RESEND_API_KEY:'test-resend-key',RESEND_FROM:'GameForge <recovery@example.test>'});
  pool=openPool(config); await migrate(pool); await migrate(pool);
  app=createApp(pool,config,{googleClient,sendPasswordResetEmail:async message=>{sentResetEmail=message;}});
  api=request(app);
});
after(async()=>{
  if(!pool) return;
  try {await pool.query('DELETE FROM users WHERE email=ANY($1::text[])',[[email,second,googleEmail,linkedEmail]]);}
  finally {await pool.end();}
});
test('registration, unique email, bcrypt hashes and explicit login',async()=>{
  const a=await api.post('/api/auth/register').send({email,username:'Test Creator',password}).expect(201);
  assert.match(a.headers['set-cookie'][0],/HttpOnly/);
  await api.post('/api/auth/register').send({email:email.toUpperCase(),username:'Someone',password}).expect(409);
  await api.post('/api/auth/login').send({email,password:'wrong password'}).expect(401);
  owner=(await api.post('/api/auth/login').send({email,password}).expect(200)).body;
  other=(await api.post('/api/auth/register').send({email:second,username:'Another Creator',password}).expect(201)).body;
  const account=await pool.query('SELECT password_hash FROM users WHERE id=$1',[owner.user.id]);
  assert.match(account.rows[0].password_hash,/^\$2[aby]\$12\$/);
  assert.equal(owner.user.password_hash,undefined);
});
test('Google ID tokens are verified, linked by verified email and converted to revocable GameForge sessions',async()=>{
  const created=await api.post('/api/auth/google').send({credential:'google-credential-new-0000000000000000'}).expect(200);
  assert.match(created.headers['set-cookie'][0],/HttpOnly/);
  assert.deepEqual(created.body.user,{id:created.body.user.id,username:'Google Creator',email:googleEmail,hasPassword:false});
  assert.equal((await pool.query('SELECT google_sub,password_hash FROM users WHERE email=$1',[googleEmail])).rows[0].password_hash,null);
  await api.get('/api/auth/me').set('Authorization','Bearer '+created.body.accessToken).expect(200);
  const repeated=await api.post('/api/auth/google').send({credential:'google-credential-repeat-000000000000000'}).expect(200);
  assert.equal(repeated.body.user.id,created.body.user.id);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM users WHERE email=$1',[googleEmail])).rows[0].n,1);
  await api.post('/api/auth/register').send({email:linkedEmail,username:'Existing Creator',password}).expect(201);
  const linked=await api.post('/api/auth/google').send({credential:'google-credential-link-0000000000000000'}).expect(200);
  assert.equal(linked.body.user.username,'Existing Creator');assert.equal(linked.body.user.hasPassword,true);
  await api.post('/api/auth/google').send({credential:'google-credential-conflict-0000000000000'}).expect(409);
  await api.post('/api/auth/google').send({credential:'google-credential-unverified-0000000000'}).expect(401);
  await api.post('/api/auth/google').send({credential:'google-credential-invalid-signature'}).expect(401);
  await api.post('/api/auth/login').send({email:googleEmail,password:'not-a-google-password'}).expect(401);
  const upgraded=await api.patch('/api/auth/password').set('Authorization','Bearer '+created.body.accessToken).send({currentPassword:'',newPassword:'google-account-password-53'}).expect(200);
  assert.equal(upgraded.body.user.hasPassword,true);
  await api.post('/api/auth/login').send({email:googleEmail,password:'google-account-password-53'}).expect(200);
  const deletable=await api.post('/api/auth/google').send({credential:'google-credential-delete-0000000000000000'}).expect(200);
  await api.delete('/api/auth/account').set('Authorization','Bearer '+deletable.body.accessToken).send({confirm:'DELETE'}).expect(204);
  assert.equal((await pool.query('SELECT 1 FROM users WHERE email=$1',[googleProfiles.get('google-credential-delete-0000000000000000').email])).rowCount,0);
  const disabled=request(createApp(pool,{...config,GOOGLE_CLIENT_ID:''}));
  await disabled.post('/api/auth/google').send({credential:'google-credential-new-0000000000000000'}).expect(503);
});
test('refresh rotates, missing intent and untrusted origin are rejected, logout revokes access',async()=>{
  const agent=request.agent(app);
  const login=await agent.post('/api/auth/login').send({email,password}).expect(200);
  const first=login.headers['set-cookie'][0].split(';')[0];
  await agent.post('/api/auth/refresh').expect(403);
  await agent.post('/api/auth/refresh').set('X-GameForge-Request','1').set('Origin','https://unrelated.example').expect(403);
  const fresh=await agent.post('/api/auth/refresh').set('X-GameForge-Request','1').expect(200);
  assert.notEqual(first,fresh.headers['set-cookie'][0].split(';')[0]);
  await api.post('/api/auth/refresh').set('X-GameForge-Request','1').expect(204);
  await api.post('/api/auth/refresh').set('X-GameForge-Request','1').set('Cookie',first).expect(401);
  await agent.post('/api/auth/logout').set('X-GameForge-Request','1').expect(204);
  await api.get('/api/auth/me').set('Authorization','Bearer '+fresh.body.accessToken).expect(401);
});
test('state persists through independent reads, contains ordered objects/events and remains owner scoped',async()=>{
  document=createProject({name:"Queen's Hollow",template:'platformer'});
  original=(await privateReq('post',projects).send({document}).expect(201)).body;
  document=original.document;
  assert.equal(original.revision,1);
  assert.deepEqual((await privateReq('get',path()).expect(200)).body.document,document);
  assert.equal((await privateReq('get',projects).expect(200)).body.projects[0].name,document.name);
  await api.get('/api/projects').expect(401);
  await privateReq('get',path(),other).expect(404);
  await privateReq('delete',path(),other).expect(404);
  const count=await pool.query('SELECT count(*)::int AS n FROM game_objects WHERE project_id=$1',[original.id]);
  assert.equal(count.rows[0].n,document.scenes.reduce((n,s)=>n+s.objects.length,0));
});
test('concurrent saves have one winner; invalid scene, parent and asset references preserve the prior state',async()=>{
  document.description='Edited after opening';
  const [a,b]=await Promise.all([1,2].map(()=>privateReq('put',path()).send({document,revision:1})));
  assert.deepEqual([a.status,b.status].sort(),[200,409]);
  for(const mutate of [d=>{d.startupSceneId='missing';},d=>{d.scenes[0].objects[0].parentId='lost';},d=>{d.scenes[0].objects[0].assetId=randomUUID();}]) {
    const bad=structuredClone(document);mutate(bad);
    await privateReq('put',path()).send({document:bad,revision:2}).expect(400);
  }
  const saved=(await privateReq('get',path()).expect(200)).body;
  assert.equal(saved.revision,2);assert.deepEqual(saved.document,document);
});
test('asset signature filtering, owner authorization, BYTEA round trip, in-use protection',async()=>{
  await privateReq('post',path()+'/assets').attach('file',Buffer.from('invalid PNG'),{filename:'x.png',contentType:'image/png'}).expect(415);
  asset=(await privateReq('post',path()+'/assets').attach('file',uploadedPng,{filename:'hero.png',contentType:'image/png'}).expect(201)).body.asset;
  assert.ok(asset.width>0); assert.equal(asset.size,uploadedPng.length);
  const assetPath=path()+'/assets/'+asset.id;
  await privateReq('get',assetPath+'/file',other).expect(404);
  const file=await privateReq('get',assetPath+'/file').expect(200);
  assert.deepEqual(file.body,uploadedPng);
  document.assets=[asset]; document.scenes[0].objects[0].assetId=asset.id;
  await privateReq('put',path()).send({document,revision:2}).expect(200);
  await privateReq('delete',assetPath).expect(409);
});
test('duplicate and atomic project import remap IDs and preserve binary and gameplay references',async()=>{
  const dup=(await privateReq('post',path()+'/duplicate').send({name:'Second Hollow'}).expect(201)).body;
  const imported=(await privateReq('post',projects+'/import').field('document',JSON.stringify(document)).attach('files',uploadedPng,{filename:asset.id,contentType:'image/png'}).expect(201)).body;
  for(const copy of [dup,imported]) {
    assert.notEqual(copy.id,original.id);
    assert.notEqual(copy.document.startupSceneId,document.startupSceneId);
    assert.equal(copy.document.startupSceneId,copy.document.scenes[0].id);
    const dest=copy.document.assets[0].id;
    assert.notEqual(dest,asset.id);assert.equal(copy.document.scenes[0].objects[0].assetId,dest);
    const file=await privateReq('get',projects+'/'+copy.id+'/assets/'+dest+'/file').expect(200);
    assert.deepEqual(file.body,uploadedPng);
    assert.ok(copy.document.scenes[0].events.flatMap(e=>e.actions).filter(a=>a.type==='changeScene').every(a=>copy.document.scenes.some(s=>s.id===a.sceneId)));
    await privateReq('delete',projects+'/'+copy.id).expect(204);
    assert.equal((await pool.query('SELECT 1 FROM assets WHERE id=$1',[dest])).rowCount,0);
  }
  await privateReq('post',projects+'/import').field('document',JSON.stringify(document)).expect(400);
  assert.equal((await privateReq('get',projects)).body.projects.length,1);
});
test('snapshots retain the former document on restore and reject stale revisions',async()=>{
  const saved=(await privateReq('post',path()+'/versions').send({name:'Before edits'}).expect(201)).body.version;
  await privateReq('patch',path()).send({name:'Revised level',revision:3}).expect(200);
  const url=path()+'/versions/'+saved.id+'/restore';
  await privateReq('post',url).send({revision:3}).expect(409);
  const restored=(await privateReq('post',url).send({revision:4}).expect(200)).body;
  assert.equal(restored.document.name,document.name); assert.equal(restored.revision,5);
  assert.equal((await privateReq('get',path()+'/versions')).body.versions.length,2);
});
test('account preferences, password rotation, confirmed account deletion',async()=>{
  await privateReq('patch','/auth/preferences',other).send({preferences:{theme:'light'}}).expect(200);
  assert.equal((await privateReq('get','/auth/preferences',other)).body.preferences.theme,'light');
  const next='updated-integration-pw12';
  const changed=(await privateReq('patch','/auth/password',other).send({currentPassword:password,newPassword:next}).expect(200)).body;
  await privateReq('get','/auth/me',other).expect(401);
  await privateReq('delete','/auth/account',changed).send({password:next,confirm:'wrong'}).expect(400);
  await privateReq('delete','/auth/account',changed).send({password:next,confirm:'DELETE'}).expect(204);
  await privateReq('get','/auth/me',changed).expect(401);
});
test('publishing is owner-only, serves isolated standalone HTML, adds real sitemap URLs and unpublishes',async()=>{
  const html='<!doctype html><html><body><main id="game"></main><script id="gf-bundle" type="application/json">{"project":{},"media":{},"modules":{}}</script></body></html>';
  const outsider=(await api.post('/api/auth/register').send({email:second,username:'Another Creator',password})).body;
  await privateReq('get',path()+'/publish').expect(200).then(result=>assert.equal(result.body.published,false));
  await privateReq('put',path()+'/publish',outsider).set('Content-Type','text/html').send(html).expect(404);
  await privateReq('put',path()+'/publish').set('Content-Type','text/html').send('<!doctype html><p>not an export</p>').expect(400);
  const saved=(await privateReq('put',path()+'/publish').set('Content-Type','text/html').send(html).expect(200)).body;
  assert.equal(saved.published,true);assert.notEqual(saved.id,original.id);assert.equal(saved.creator,owner.user.username);assert.equal(saved.sharedPhaser,false);
  const sharedHtml=html.replace('<body>','<head><meta name="gameforge-phaser" content="shared"></head><body>');
  const updated=(await privateReq('put',path()+'/publish').set('Content-Type','text/html').send(sharedHtml).expect(200)).body;
  assert.equal(updated.id,saved.id);assert.equal(updated.sharedPhaser,true);
  const library=(await privateReq('get',projects).expect(200)).body.projects.find(p=>p.id===original.id);
  assert.equal(library.isPublished,true);
  const metadata=(await api.get('/api/v1/public/games/'+saved.id).expect(200)).body.game;
  assert.equal(metadata.title,document.name);assert.equal(metadata.creator,owner.user.username);
  const page=await api.get('/play/'+saved.id).expect(200);
  assert.match(page.text,/<h1>Queen&#39;s Hollow<\/h1>/);assert.match(page.text,/Created by <strong>Test Creator<\/strong>/);
  assert.match(page.text,/property="og:image"/);assert.match(page.text,/name="twitter:card"/);assert.match(page.text,/href="\/templates">Make your own/);
  assert.match(page.text,/id="report-link"/);assert.match(page.text,/id="report-dialog"/);assert.match(page.text,new RegExp('/api/public/games/'+saved.id+'/reports'));
  assert.match(page.text,/sandbox="allow-scripts allow-pointer-lock"/);assert.match(page.headers['cache-control'],/no-store/);
  const game=await api.get('/play/'+saved.id+'/game').expect(200);
  assert.equal(game.text,sharedHtml);assert.match(game.headers['content-security-policy'],/sandbox allow-scripts allow-pointer-lock/);assert.match(game.headers['content-security-policy'],/connect-src 'none'/);
  const sitemap=await api.get('/sitemap.xml').expect(200);assert.match(sitemap.text,new RegExp('/play/'+saved.id));
  assert.match(sitemap.text,/\/terms/);assert.match(sitemap.text,/\/privacy/);
  await api.post('/api/public/games/'+saved.id+'/reports').send({category:'abuse',details:'short'}).expect(400);
  await api.post('/api/public/games/'+randomUUID()+'/reports').send({category:'abuse',details:'This game needs a safety review.'}).expect(404);
  const report=(await api.post('/api/public/games/'+saved.id+'/reports').send({category:'abuse',details:'This game needs a safety review.'}).expect(201)).body.report;
  assert.ok(report.id);assert.ok(report.createdAt);
  const storedReport=(await pool.query('SELECT game_id,game_title,category,details FROM reports WHERE id=$1',[report.id])).rows[0];
  assert.equal(storedReport.game_id,saved.id);assert.equal(storedReport.game_title,'Queen\'s Hollow');assert.equal(storedReport.category,'abuse');
  await api.get('/api/public/games/'+saved.id).expect(200);
  await privateReq('delete',path()+'/publish').expect(200);
  await privateReq('get',projects).expect(200).then(result=>assert.equal(result.body.projects.find(p=>p.id===original.id).isPublished,false));
  await api.get('/play/'+saved.id).expect(404);await api.get('/play/'+saved.id+'/game').expect(404);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM reports WHERE id=$1',[report.id])).rows[0].count,1);
  await pool.query('DELETE FROM reports WHERE id=$1',[report.id]);
  const updatedSitemap=await api.get('/sitemap.xml').expect(200);assert.doesNotMatch(updatedSitemap.text,new RegExp('/play/'+saved.id));
});
test('scene and object endpoints share the aggregate revision and roll back a partially invalid batch',async()=>{
  const draft=createProject({name:'Entity API',template:'empty'});
  const created=(await privateReq('post',projects).send({document:draft}).expect(201)).body;
  const base=projects+'/'+created.id+'/scenes';
  const scene=createProject({template:'empty'}).scenes[0];
  const createdScene=(await privateReq('post',base).send({revision:1,scene}).expect(200)).body;
  assert.equal(createdScene.revision,2);
  const sceneUrl=base+'/'+scene.id;
  await privateReq('post',sceneUrl+'/objects').send({revision:2,object:{id:'sq',name:'Square',type:'rectangle'}}).expect(200);
  await privateReq('post',sceneUrl+'/objects/batch').send({revision:3,updates:[{id:'sq',changes:{x:888}},{id:'missing',changes:{y:0}}]}).expect(404);
  const current=(await privateReq('get',sceneUrl+'/objects').expect(200)).body;
  assert.equal(current.revision,3);assert.notEqual(current.objects[0].x,888);
  await privateReq('patch',sceneUrl+'/objects/sq').send({revision:3,changes:{x:42}}).expect(200);
  const duplicate=(await privateReq('post',sceneUrl+'/duplicate').send({revision:4}).expect(200)).body.document.scenes.at(-1);
  assert.notEqual(duplicate.objects[0].id,'sq');assert.equal(duplicate.objects[0].x,42);
  await privateReq('delete',sceneUrl+'/objects/sq').send({revision:5}).expect(200);
  await privateReq('delete',sceneUrl).send({revision:6}).expect(200);
  await privateReq('delete',projects+'/'+created.id).expect(204);
});
test('imported scripts require review and missing script references preserve the saved revision',async()=>{
  const doc=createProject({template:'platformer'});
  doc.scripts=[{id:'behavior',name:'Behavior.js',enabled:true,code:'export function onStart() {}'}];
  doc.scenes[0].objects[0].scriptId='behavior';
  const imported=(await privateReq('post',projects+'/import').field('document',JSON.stringify(doc)).expect(201)).body;
  const copied=imported.document.scripts[0];
  assert.notEqual(copied.id,'behavior');assert.equal(copied.enabled,false);
  assert.equal(imported.document.scenes[0].objects[0].scriptId,copied.id);
  imported.document.scripts=[];
  await privateReq('put',projects+'/'+imported.id).send({revision:1,document:imported.document}).expect(400);
  await privateReq('delete',projects+'/'+imported.id).expect(204);
});
test('password reset links are hashed, rotate, expire, and can only be used once',async()=>{
  const status=await api.get('/api/auth/password-reset/status').expect(200);
  assert.equal(status.body.enabled,true);
  const generic='If a password-based GameForge account exists for that address, a reset link will arrive shortly.';
  const unknown=await api.post('/api/auth/password-reset').send({email:'nobody@example.test'}).expect(202);
  assert.equal(unknown.body.message,generic);
  sentResetEmail=null;
  const first=await api.post('/api/auth/password-reset').send({email}).expect(202);
  assert.equal(first.body.message,generic);
  assert.equal(sentResetEmail.to,email);
  const firstToken=new URL(sentResetEmail.resetUrl).searchParams.get('token');
  const firstStored=(await pool.query('SELECT token_hash FROM password_reset_tokens WHERE user_id=(SELECT id FROM users WHERE email=$1)',[email])).rows[0];
  assert.ok(firstToken);assert.notEqual(firstStored.token_hash,firstToken);
  await api.post('/api/auth/password-reset').send({email}).expect(202);
  let token=new URL(sentResetEmail.resetUrl).searchParams.get('token');
  let stored=(await pool.query('SELECT token_hash FROM password_reset_tokens WHERE user_id=(SELECT id FROM users WHERE email=$1)',[email])).rows[0];
  await api.post('/api/auth/password-reset/confirm').send({token:firstToken,password:'new-password-Reset42',confirmPassword:'new-password-Reset42'}).expect(400);
  await pool.query("UPDATE password_reset_tokens SET expires_at=now()-interval '1 second' WHERE token_hash=$1",[stored.token_hash]);
  await api.post('/api/auth/password-reset/confirm').send({token,password:'new-password-Reset42',confirmPassword:'new-password-Reset42'}).expect(400);

  await api.post('/api/auth/password-reset').send({email}).expect(202);
  token=new URL(sentResetEmail.resetUrl).searchParams.get('token');
  await api.post('/api/auth/password-reset/confirm').send({token,password:'new-password-Reset42',confirmPassword:'mismatch'}).expect(400);
  await api.post('/api/auth/password-reset/confirm').send({token,password:'new-password-Reset42',confirmPassword:'new-password-Reset42'}).expect(200);
  await api.post('/api/auth/password-reset/confirm').send({token,password:'new-password-Reset42',confirmPassword:'new-password-Reset42'}).expect(400);
  await api.get('/api/auth/me').set('Authorization','Bearer '+owner.accessToken).expect(401);
  await api.post('/api/auth/login').send({email,password}).expect(401);
  await api.post('/api/auth/login').send({email,password:'new-password-Reset42'}).expect(200);
});
