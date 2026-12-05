export const emitterLimit = 16;
export const particleLimits = {
  rate:[1,120], maxParticles:[1,256], lifetime:[50,10000], speed:[0,2000],
  direction:[-360,360], spread:[0,360], gravity:[-3000,3000], scale:[0.01,4],
  opacity:[0,1], areaWidth:[0,4096], areaHeight:[0,4096]
};
const base={rate:15,maxParticles:80,lifetime:900,speed:60,direction:-90,spread:70,gravity:-15,
  scale:0.2,opacity:1,tint:'#ffe38b',areaWidth:24,areaHeight:12,playing:true};
export const presets={
  Sparkles:{},Explosion:{playing:false,speed:200,spread:360,scale:.4,lifetime:620,tint:'#ff9b46',gravity:110},
  Fire:{rate:45,lifetime:750,speed:100,spread:32,tint:'#ff703b',areaWidth:30,scale:.36},
  Smoke:{rate:11,lifetime:2400,speed:50,gravity:-25,scale:.65,opacity:.4,tint:'#bbadbe'},
  Rain:{rate:80,lifetime:900,speed:450,direction:96,spread:3,gravity:230,areaWidth:520,tint:'#8ec9ff'},
  Snow:{rate:30,lifetime:4000,speed:44,direction:78,spread:42,gravity:12,areaWidth:520,scale:.12,tint:'#e8f3ff'},
  'Coin collection':{playing:false,spread:150,speed:170,gravity:210,tint:'#ffe451',lifetime:620}
};
export const particlePreset=name=>({...base,...presets[name],preset:Object.hasOwn(presets,name)?name:'Sparkles'});
export function bounded(value,min,max,fallback) {
  return Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
}
export function readEmitter(input={}) {
  const config=particlePreset(input.preset);
  for(const [key,[min,max]] of Object.entries(particleLimits)) config[key]=bounded(input[key],min,max,config[key]);
  config.maxParticles=Math.floor(config.maxParticles);
  config.playing=typeof input.playing==='boolean'?input.playing:config.playing;
  if(/^#[\da-f]{6}$/i.test(input.tint))config.tint=input.tint;
  return config;
}
export const cameraLimits={zoom:[.125,8],smoothing:[.01,1],centerX:[-65536,65536],centerY:[-65536,65536]};
export const effectActions={particleStart:'Start emitter',particleStop:'Stop emitter',particleBurst:'Emit particle burst',
  cameraShake:'Shake camera',cameraFadeIn:'Fade camera in',cameraFadeOut:'Fade camera out'};

// Shared by HTTP save, archive import, and preview-safe editor operations.
export function validateSceneEffects(scene) {
  function within(values,limits) {
    for(const [key,[min,max]] of Object.entries(limits)) {
      const value=values[key];
      if(value!==undefined && (!Number.isFinite(value)||value<min||value>max))throw Error(key+' must be between '+min+' and '+max+'.');
    }
  }
  function emitter(object) {
    if(object?.type!=='emitter')return;
    const config=object.particles??{};
    if(!config || typeof config!=='object' || Array.isArray(config))throw Error('Emitter settings must be an object.');
    within(config,particleLimits);
    if(config.maxParticles!==undefined && !Number.isInteger(config.maxParticles))throw Error('Maximum particles must be an integer.');
    if(config.tint!==undefined && !/^#[0-9a-f]{6}$/i.test(config.tint))throw Error('Invalid emitter tint.');
    if(config.playing!==undefined && typeof config.playing!=='boolean')throw Error('Invalid emitter playback setting.');
  }
  if(scene.objects.filter(o=>o.type==='emitter').length>emitterLimit)throw Error('Use at most '+emitterLimit+' emitters per scene.');
  scene.objects.forEach(emitter);
  if(scene.camera!=null) {
    if(typeof scene.camera!=='object'||Array.isArray(scene.camera))throw Error('Invalid gameplay camera settings.');
    within(scene.camera,cameraLimits);
    if(scene.camera.followId && !scene.objects.some(o=>o.id===scene.camera.followId))throw Error('Camera follow target must belong to the scene.');
  }
  for(const event of scene.events || [])for(const action of event.actions || []) {
    if(action.type==='spawn')emitter(action.object);
    if(action.type==='particleBurst')within(action,{count:[1,128]});
    if(['cameraShake','cameraFadeIn','cameraFadeOut'].includes(action.type))within(action,{duration:[16,10000],intensity:[0,.1]});
  }
}
