import test from 'node:test';
import assert from 'node:assert/strict';
import {sendPlayGame,sendPlayPage,sendSitemap} from '../src/presentation/play.js';

const id='38315893-91f6-4a19-a2f9-c8ff13418e5a';
const config={CLIENT_ORIGIN:'https://gameforge.example'};
const game={title:'Wayfarer',creator:'Tester',description:'A short game',thumbnailPath:'/art/cover-platformer.png'};
function nodeResponse(){
  return {
    statusCode:200,headers:Object.create(null),body:'',
    setHeader(name,value){this.headers[name.toLowerCase()]=value;},
    end(body=''){this.body=String(body);}
  };
}

test('published page responds through the native Node response API',async()=>{
  const res=nodeResponse(),published={byId:async()=>game};
  await sendPlayPage({query:{id}},res,published,config);
  assert.equal(res.statusCode,200);
  assert.match(res.headers['content-type'],/^text\/html/);
  assert.equal(res.headers['x-content-type-options'],'nosniff');
  assert.match(res.body,/<h1>Wayfarer<\/h1>/);
  assert.match(res.body,/allow="autoplay; fullscreen; gamepad"/);
});

test('shared-runtime published page bootstraps a cached Phaser transfer through the isolated frame',async()=>{
  const res=nodeResponse();
  await sendPlayPage({query:{id}},res,{byId:async()=>({...game,sharedPhaser:true})},config);
  assert.equal(res.statusCode,200);
  assert.match(res.body,/<script src="\/play-page\.js" defer><\/script>/);
  assert.match(res.body,/runtime\/phaser-3\.90\.0\.min\.js/);
  assert.match(res.body,/data-src="\/play\/[0-9a-f-]+\/game" data-engine-src="\/runtime\/phaser-3\.90\.0\.min\.js"/);
  assert.doesNotMatch(res.body,/<script>\s*\(/, 'play-page code must be external so Helmet’s /play CSP allows it');
  const frame=nodeResponse();
  await sendPlayGame({query:{id}},frame,{htmlById:async()=>'<html>new shared game</html>'});
  assert.match(frame.headers['content-security-policy'],/script-src 'unsafe-inline' blob:/);
  assert.doesNotMatch(frame.headers['content-security-policy'],/script-src[^;]*'self'/);
});

test('missing or malformed published games return a native Node 404',async()=>{
  const absent=nodeResponse();
  await sendPlayPage({query:{id}},absent,{byId:async()=>null},config);
  assert.equal(absent.statusCode,404);
  assert.match(absent.body,/Game not found/);

  const malformed=nodeResponse();
  await sendPlayPage({query:{id:'bad'}},malformed,{byId:async()=>{throw new Error('must not query invalid id');}},config);
  assert.equal(malformed.statusCode,404);
});

test('published game HTML and sitemap respond through the native Node response API',async()=>{
  const html=nodeResponse();
  await sendPlayGame({query:{id}},html,{htmlById:async()=>'<html><h1>Playable</h1></html>'});
  assert.equal(html.statusCode,200);
  assert.match(html.headers['content-security-policy'],/sandbox allow-scripts allow-pointer-lock/);
  assert.match(html.body,/<h1>Playable<\/h1>/);

  const sitemap=nodeResponse();
  await sendSitemap({},sitemap,{allIds:async()=>[id]},config);
  assert.equal(sitemap.statusCode,200);
  assert.match(sitemap.headers['content-type'],/^application\/xml/);
  assert.match(sitemap.body,new RegExp('/play/'+id));
});
