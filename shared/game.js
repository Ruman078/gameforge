import { populateTemplate } from './templates.js';
import { particlePreset } from './effects.js';

export const textureNames = ['hollow','hero','hero-sheet','coin','ground','platform','slime','portal','tree','orbit','ember','sand','ship','drone','beam','cactus','pillar','pipe','brick','flyer','flyer-sheet','vale','lantern','boulder','beacon'];
export function textureUrl(texture) {
  if (!textureNames.includes(texture)) return '';
  const name = ['orbit', 'ember'].includes(texture) ? texture + '-sky' : texture;
  return '/art/' + name + '.png';
}
export const templateKinds = ['empty', 'platformer', 'arcade', 'runner', 'top-down'];
export const templates = [
  {id:'platformer', name:'Mosslight Hollow', gameType:'Platformer', description:'Run, jump and collect coins in a mountain forest.'},
  {id:'arcade', name:'Orbit Breaker', gameType:'Arcade', description:'Pilot a starfighter through an incoming drone wave.'},
  {id:'runner', name:'Ember Run', gameType:'Endless runner', description:'Leap over desert cacti as the pace builds.'},
  {id:'top-down', name:'Lantern Vale', gameType:'Top-down', description:'Brave three escalating valley stages, dodge patrolling foes, and light the shrine.'},
  {id:'empty', name:'Empty 2D', gameType:'Empty', description:'Start with one empty scene.'},
];
export const uid = () => globalThis.crypto.randomUUID();
export function createScene(name='Scene 1', overrides={}) {
  return {id:uid(),name,background:'#28273a',backdrop:null,gravity:950,objects:[],events:[],variables:{},...overrides};
}
export function createObject(type='rectangle', overrides={}) {
  const defaults = type==='emitter'
    ? {name:'Particle emitter',particles:particlePreset('Sparkles')}
    : type==='empty'
      ? {name:'Empty object',width:48,height:48,body:'none'}
      : type==='trigger'
        ? {name:'Trigger zone',width:96,height:96,body:'sensor',color:'#38bdf8',opacity:0.45}
        : type==='audio'
          ? {name:'Audio source',width:40,height:40,body:'none',audio:{volume:1,loop:false,autoplay:false,mute:false}}
          : {};
  return {id:uid(), name:type.charAt(0).toUpperCase()+type.slice(1),type,x:320,y:180,
    width:type==='text'?200:64,height:type==='text'?36:64,rotation:0,scaleX:1,scaleY:1,
    visible:true,locked:false,color:type==='text'?'#fcf4de':'#a78bfa',texture:null,assetId:null,
    body:'none',tag:'',text:type==='text'?'New text':'',fontSize:24,
    ...defaults,...overrides};
}
export function createEvent(triggerType='start', overrides={}) {
  return {id:uid(),name:'New event',enabled:true,trigger:{type:triggerType},conditions:[],actions:[],once:false,...overrides};
}
export function createProject(options={}) {
  const template=options.template ?? 'empty';
  const description=templates.find(t=>t.id===template);
  const project={formatVersion:1,name:options.name||description?.name||'Untitled project',description:options.description||'',
    gameType:options.gameType||template,width:Math.max(32,Number(options.width)||1280),height:Math.max(32,Number(options.height)||720),
    physics:options.physics||'arcade',background:options.background||'#272639',startupSceneId:null,
    variables:{},scenes:[],assets:[],scripts:[],animations:[],prefabs:[]};
  populateTemplate(project,template,{createObject,createScene,createEvent});
  project.startupSceneId=project.scenes[0].id;
  return project;
}
function remapTree(value, ids) {
  if (typeof value==='string') return ids.get(value)??value;
  if (Array.isArray(value)) return value.map(item=>remapTree(item,ids));
  if (value && typeof value==='object') return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,remapTree(v,ids)]));
  return value;
}
function collectIds(value, ids) {
  if (!value || typeof value!=='object') return;
  if (typeof value.id==='string' && !ids.has(value.id)) ids.set(value.id,uid());
  Object.values(value).forEach(v=>collectIds(v,ids));
}
export function remapIdentifiers(document) {
  const ids=new Map();collectIds(document,ids);return {document:remapTree(document,ids),ids};
}
export function duplicateScene(scene) {
  const {document}=remapIdentifiers(scene);document.name=scene.name+' copy';return document;
}

