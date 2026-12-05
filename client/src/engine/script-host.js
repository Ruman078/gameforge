// This module also ships verbatim in the standalone game. Both bootstraps are
// self-contained functions because their source executes in a separate origin.
// Preserve native worker module imports without build-tool import rewriting.
const workerSource = String.raw`
  const reply = self.postMessage.bind(self);
  const modules = new Map();
  for (const key of ['Worker','SharedWorker','BroadcastChannel','WebSocket','EventSource','WebTransport','indexedDB','caches','importScripts','fetch','XMLHttpRequest']) {
    Object.defineProperty(self,key,{value:undefined,configurable:false,writable:false});
  }
  self.onmessage = async ({data}) => {
    try {
      if(data.kind==='init') {
        for(const item of data.scripts) {
          const url=URL.createObjectURL(new Blob([item.code],{type:'text/javascript'}));
          try {modules.set(item.id,await import(/* @vite-ignore */ url));} finally {URL.revokeObjectURL(url);}
        }
        reply({kind:'ready'});return;
      }
      const commands=[];
      for(const call of data.calls) {
        const callback=modules.get(call.script)?.[call.hook];
        if(typeof callback!=='function')continue;
        const emit=(type,value,y)=>{if(commands.length>=200)throw Error('Script command limit reached');commands.push({type,id:call.id,value,y});};
        const key=value=>String(value).toUpperCase().replace(/^ARROW/,'').replace(/^ $/,'SPACE');
        const ctx={self:{id:call.id,tag:call.tag||'',x:call.x,y:call.y,grounded:!!call.grounded,setVelocityX:v=>emit('vx',v),setVelocityY:v=>emit('vy',v),setPosition:(x,y)=>emit('position',x,y),setVisible:v=>emit('visible',Boolean(v)),destroy:()=>emit('destroy')},
          variables:{get:name=>data.variables[name],set:(name,value)=>emit('variable',name,value)},input:{isDown:k=>data.keys.includes(key(k))},
          scene:{id:data.sceneId,change:id=>emit('scene',id)},log:value=>emit('log',String(value).slice(0,500))};
        await callback(ctx,call.hook==='onCollision'?call.other:data.delta);
      }
      reply({kind:'done',commands});
    }catch(error){reply({kind:'error',message:String(error?.message||error).slice(0,500)});}
  };
`;
function frameBootstrap(){
  function attach(event) {
    if(event.source!==parent || event.data!=='gameforge-attach' || !event.ports[0])return;
    window.removeEventListener('message',attach);
    const port=event.ports[0];let worker,workerUrl;
    port.onmessage=({data})=>{
      if(data.kind==='create'){
        workerUrl=URL.createObjectURL(new Blob([data.bootstrap],{type:'text/javascript'}));worker=new Worker(workerUrl);
        worker.onmessage=e=>{const v=e.data;if(v?.kind==='ready'||v?.kind==='error'||v?.kind==='done'){if(v.kind==='done'&&(!Array.isArray(v.commands)||v.commands.length>200))return;port.postMessage(v);}};
        worker.onerror=e=>port.postMessage({kind:'error',message:String(e.message||'Script worker failed').slice(0,500)});
        worker.postMessage({kind:'init',scripts:data.scripts});
      }else if(data.kind==='close'){worker?.terminate();URL.revokeObjectURL(workerUrl);port.close();}
      else if(data.kind==='tick')worker?.postMessage(data);
    };
  }
  window.addEventListener('message',attach);
}

const finite = n => typeof n==='number' && Number.isFinite(n) && Math.abs(n)<=1e7;
export function attachScripts({scripts,scene,host,variables,keys,log}) {
  const bindings=new Map(scene.objects.filter(o=>o.scriptId).map(o=>[o.id,o.scriptId]));
  const source=(scripts||[]).filter(s=>s.enabled===true && typeof s.code==='string' && s.code.length<=64000 && [...bindings.values()].includes(s.id)).slice(0,32);
  if(!source.length)return null;
  const allowed=new Set(source.map(s=>s.id));
  const frame=document.createElement('iframe');frame.hidden=true;frame.setAttribute('sandbox','allow-scripts');frame.title='Isolated game script host';
  frame.setAttribute('referrerpolicy','no-referrer');
  frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' blob:; worker-src blob:; connect-src \'none\'; child-src \'none\'; form-action \'none\'; base-uri \'none\'"><script>('+frameBootstrap.toString()+')()<\/script>';
  const {port1,port2}=new MessageChannel();
  let stopped=false,ready=false,started=false,waiting=false,timer,last=0,total=0;
  const pending=[];
  function dispose(){if(stopped)return;stopped=true;clearTimeout(timer);port1.postMessage({kind:'close'});port1.close();frame.remove();}
  function fail(msg){log?.('Script stopped · '+String(msg).slice(0,500));dispose();}
  function watchdog(ms){clearTimeout(timer);timer=setTimeout(()=>fail('Execution exceeded its time limit.'),ms);}
  function command(c) {
    if(!c||!bindings.has(c.id)||!allowed.has(bindings.get(c.id)))return;
    const e=host.entities().find(v=>v.id===c.id&&v.alive);
    switch(c.type) {
      case 'vx':case 'vy':if(e&&finite(c.value))host.velocity(e,c.type==='vx'?'x':'y',c.value);break;
      case 'position':if(e&&finite(c.value)&&finite(c.y))host.position(e,c.value,c.y);break;
      case 'visible':if(e)host.visible?host.visible(e,Boolean(c.value)):e.view.setVisible(Boolean(c.value));break;
      case 'destroy':if(e)host.destroy(e);break;
      case 'variable':if(typeof c.value==='string'&&Object.hasOwn(variables,c.value)&&['string','boolean','number'].includes(typeof c.y)&&String(c.y).length<2048&&(typeof c.y!=='number'||finite(c.y))){variables[c.value]=c.y;host.refreshText();}break;
      case 'scene':if(typeof c.value==='string')host.transition(c.value);break;
      case 'log':if(typeof c.value==='string')log?.(c.value.slice(0,500));break;
    }
  }
  port1.onmessage=({data})=>{
    if(stopped)return;
    if(data?.kind==='error'){fail(data.message);return;}
    if(!ready && data?.kind==='ready'){clearTimeout(timer);ready=true;return;}
    if(!waiting||data?.kind!=='done'||!Array.isArray(data.commands)||data.commands.length>200)return;
    waiting=false;clearTimeout(timer);
    for(const c of data.commands){if(stopped||host.leaving())break;command(c);}
  };
  frame.onload=()=>{if(stopped)return;frame.contentWindow.postMessage('gameforge-attach','*',[port2]);port1.postMessage({kind:'create',bootstrap:workerSource,scripts:source.map(({id,code})=>({id,code}))});};
  document.body.append(frame);watchdog(7000);
  function call(hook,e,other){if(!e||!allowed.has(bindings.get(e.id))||pending.length>=256)return;pending.push({hook,id:e.id,tag:e.def.tag||'',grounded:!!host.grounded?.(e),script:bindings.get(e.id),x:e.view.x,y:e.view.y,other:other?{id:other.id,tag:other.def.tag}:undefined});}
  return {dispose,collision:(a,b)=>{call('onCollision',a,b);call('onCollision',b,a);},removed:e=>call('onDestroy',e),
    tick(delta){last+=delta;total+=delta;if(stopped||!ready||waiting||last<33)return;
      for(const e of host.entities())if(e.alive){if(!started)call('onStart',e);call('onUpdate',e);}
      started=true;last=0;if(!pending.length)return;
      waiting=true;watchdog(600);port1.postMessage({kind:'tick',calls:pending.splice(0),sceneId:scene.id,variables:{...variables},keys:[...keys],delta:Math.min(total,200)/1000});total=0;
    }
  };
}
