import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {browser} from './browser.js';
test('isolated script lifecycle, command validation, capability boundaries and termination',{timeout:25000},async()=>{
 const module=await readFile(new URL('../client/src/engine/script-host.js',import.meta.url));
 const server=createServer((req,res)=>{const js=req.url==='/host.js';res.setHeader('content-type',js?'text/javascript':'text/html');res.end(js?module:'<!doctype html><title>Script host test</title>');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const b=await browser();
 try{const p=await b.newPage();await p.goto('http://127.0.0.1:'+server.address().port);
   await p.evaluate(async()=>{
    const {attachScripts}=await import('/host.js');window.logs=[];window.pos=[];window.vars={Score:0};
    const object={id:'a',scriptId:'s'},record={id:'a',alive:true,view:{x:1,y:2},def:object};
    const host={entities:()=>[record],leaving:()=>false,position:(_e,x,y)=>window.pos.push([x,y]),refreshText(){}};
    const code='export function onStart(ctx){ctx.log([typeof document,typeof fetch,typeof indexedDB,typeof Worker].join(","));ctx.variables.set("Score",7);ctx.self.setPosition(3,4);ctx.self.setPosition(NaN,4);} export function onCollision(ctx,other){ctx.log("hit "+other.id);}';
    window.runScript=source=>attachScripts({scripts:[{id:'s',code:source,enabled:true}],scene:{id:'level',objects:[object]},host,variables:window.vars,keys:new Set(),log:m=>window.logs.push(m)});
    window.s=window.runScript(code);window.timer=setInterval(()=>window.s.tick(34),34);window.contact=()=>window.s.collision(record,{id:'coin',def:{tag:'coin'}});
   });
   await p.waitForFunction(()=>window.vars.Score===7);await p.evaluate(()=>window.contact());await p.waitForFunction(()=>window.logs.includes('hit coin'));
   assert.deepEqual(await p.evaluate(()=>window.pos),[[3,4]]);assert((await p.evaluate(()=>window.logs)).includes('undefined,undefined,undefined,undefined'));
   await p.evaluate(()=>{window.s.dispose();window.s=window.runScript('export function onStart(){while(true){}}');});
   await p.waitForFunction(()=>window.logs.some(m=>m.includes('time limit')));assert.equal(await p.locator('iframe').count(),0);
   await p.evaluate(()=>clearInterval(window.timer));
 }finally{await b.close();await new Promise(resolve=>server.close(resolve));}
});
