// Rules contain data only. This module never evaluates project text as JavaScript.
const own = (record, key) => Object.prototype.hasOwnProperty.call(record, key);
const validVariable = key => typeof key==='string' && key.length<=100 && !['__proto__','constructor','prototype'].includes(key);
export function matches(entity, selector) {
  return !!entity && (entity.id===selector || !!selector && entity.def.tag===selector);
}
export function bindText(value, variables) {
  return String(value??'').replace(/\{([^{}]{1,100})\}/g,(original,key)=>own(variables,key)?String(variables[key]):original);
}
export function createInterpreter(host, rules, variables) {
  const completed=new Set(), contacts=new Map(), activePairs=new Map(), byTrigger=new Map(), timers=new Map();
  let budget=4000, tick=0;
  for(const rule of rules||[]) if(rule?.enabled!==false && rule?.trigger?.type) {
    const key=rule.trigger.type;
    if(!byTrigger.has(key)) byTrigger.set(key,[]);
    byTrigger.get(key).push(rule);
  }
  function targets(key, context) {
    if(key==='$self') return context.self?.alive?[context.self]:[];
    if(key==='$other') return context.other?.alive?[context.other]:[];
    return host.entities().filter(e=>e.alive&&matches(e,key));
  }
  function satisfied(c,ctx) {
    const value=variables[c.variable], entities=targets(c.target,ctx);
    const tests={
      grounded:()=>entities.some(e=>host.grounded(e)),
      exists:()=>entities.length>0, keyHeld:()=>host.held(c.key),
      variableEquals:()=>value===c.value,variableGreater:()=>Number(value)>Number(c.value),variableLess:()=>Number(value)<Number(c.value),
      hasTag:()=>entities.some(e=>e.def.tag===c.value),probability:()=>Math.random()<Math.max(0,Math.min(1,Number(c.value))),
    };
    if(!own(tests,c.type)) return false;
    const yes=tests[c.type]();return c.negate?!yes:yes;
  }
  function execute(rule, ctx={}) {
    if(--budget<0||host.leaving()||completed.has(rule.id)) return;
    const predicates=rule.conditions||[];
    if(predicates.length && !(rule.conditionMode==='any'?predicates.some(c=>satisfied(c,ctx)):predicates.every(c=>satisfied(c,ctx)))) return;
    if(rule.once) completed.add(rule.id);
    for(const a of rule.actions||[]) {
      if(--budget<0 ||host.leaving()) break;
      const list=targets(a.target,ctx), n=Number(a.variableValue?variables[a.variableValue]:a.value)*(a.factor??1);
      const v=Number.isFinite(n)?n:0;
      switch(a.type) {
        case 'setVariable': case 'addVariable': case 'subtractVariable':
          if(validVariable(a.variable) && own(variables,a.variable)) {
            if(a.type==='setVariable' && ['string','number','boolean'].includes(typeof a.value))variables[a.variable]=a.value;
            else if(typeof variables[a.variable]==='number') variables[a.variable]+=(a.type==='subtractVariable'?-v:v);
            host.refreshText();
          }break;
        case 'velocityX': case 'velocityY': case 'addVelocityX': case 'addVelocityY':
          for(const e of list)host.velocity(e,a.type.endsWith('X')?'x':'y',v,a.type.startsWith('add'));break;
        case 'jump':for(const e of list) if(host.grounded(e))host.velocity(e,'y',-Math.abs(v));break;
        case 'jumpCut':for(const e of list) host.jumpCut?.(e,a.factor??0.42);break;
        case 'destroy':for(const e of list)host.destroy(e);break;
        case 'setPosition':case 'move':for(const e of list)host.position(e,a.x,a.y,a.type==='move');break;
        case 'rotate':for(const e of list)e.view.setAngle(e.view.angle+v);break;
        case 'flip':for(const e of list){if(a.flipX!==undefined&&e.view.setFlipX)e.view.setFlipX(Boolean(a.flipX));if(a.flipY!==undefined&&e.view.setFlipY)e.view.setFlipY(Boolean(a.flipY));}break;
        case 'hitbox':for(const e of list)host.hitbox?.(e,a.widthRatio,a.heightRatio,a.anchor);break;
        case 'visibility':for(const e of list)host.visible?host.visible(e,Boolean(a.value)):e.view.setVisible(Boolean(a.value));break;
        case 'setText':for(const e of list)if(e.view.setText){e.template=String(a.text??a.value??'');host.refreshText();}break;
        case 'spawn':if(a.object)host.spawn(a,list[0]);break;
        case 'spawnPrefab':host.spawnPrefab(a);break;
        case 'changeScene':host.transition(a.sceneId);break;
        case 'restart':host.transition(host.sceneId());break;
        case 'playSound':host.playSound(a.assetId,a);break;
        case 'stopSound':host.stopSound(a.assetId);break;
        case 'playAnimation':for(const e of list) host.animate(e,a.animationId);break;
        case 'stopAnimation':for(const e of list)e.view.anims?.stop();break;
        case 'follow':if(list[0])host.follow(list[0]);break;
        case 'cameraShake':case 'cameraFadeIn':case 'cameraFadeOut':host.cameraEffect(a);break;
        case 'particleStart':case 'particleStop':case 'particleBurst':for(const e of list)host.particles(e,a);break;
      }
    }
  }
  return {
    fire(type,detail={}) {
      for(const r of byTrigger.get(type)||[]) {
        if(type.startsWith('key') && String(r.trigger.key).toUpperCase()!==detail.key)continue;
        if((type==='click'||type==='destroy') && r.trigger.a && !matches(detail.self,r.trigger.a))continue;
        execute(r,detail);
      }
    },
    frame(delta) {
      budget=4000;
      this.fire('frame');
      for(const r of byTrigger.get('keyHeld')||[])if(host.held(r.trigger.key))execute(r);
      for(const r of byTrigger.get('timer')||[]) {
        const limit=Math.max(50,Number(r.trigger.ms)||(Number(r.trigger.seconds)||1)*1000),elapsed=(timers.get(r.id)||0)+delta;
        if(elapsed>=limit)execute(r);
        timers.set(r.id,elapsed>=limit?elapsed%limit:elapsed);
      }
    },
    pair(type,left,right) {
      if(!left.alive||!right.alive||left===right)return;
      for(const r of byTrigger.get(type)||[]) {
        let a=left,b=right;
        if(!matches(a,r.trigger.a)||!matches(b,r.trigger.b)) {a=right;b=left;}
        if(!matches(a,r.trigger.a)||!matches(b,r.trigger.b))continue;
        const key=JSON.stringify([r.id,a.id,b.id]);
        const previous=contacts.get(key);
        contacts.set(key,tick);
        if(previous===undefined||previous<tick-1)execute(r,{self:a,other:b});
      }
      if(type==='overlap'||type==='collision'){
        for(const r of byTrigger.get('collisionExit')||[]) {
          let a=left,b=right;
          if(!matches(a,r.trigger.a)||!matches(b,r.trigger.b)) {a=right;b=left;}
          if(!matches(a,r.trigger.a)||!matches(b,r.trigger.b))continue;
          activePairs.set(JSON.stringify([r.id,a.id,b.id]),{rule:r,a,b,seen:tick});
        }
      }
    },
    step() {
      tick++;
      for(const [k,pair] of activePairs){
        if(pair.seen<tick-1){
          activePairs.delete(k);
          execute(pair.rule,{self:pair.a,other:pair.b});
        }
      }
      if(tick%60===0)for(const [k,last] of contacts) if(last<tick-2)contacts.delete(k);
    },
  };
}

