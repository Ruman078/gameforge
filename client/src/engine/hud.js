import {bindText} from './events.js';

export const hudKinds = {text:'HUD text',button:'UI button',image:'HUD image',rectangle:'UI rectangle',health:'Health bar',progress:'Progress bar'};
export const anchors = {'top-left':[0,0],'top-center':[0.5,0],'top-right':[1,0],center:[0.5,0.5],'bottom-left':[0,1],'bottom-center':[0.5,1],'bottom-right':[1,1]};
export function hudPosition(object,width,height) {
  const hud=object.hud || {}, [ax,ay]=anchors[hud.anchor]||anchors['top-left'];
  return {x:object.x+ax*(width-(hud.referenceWidth||width)),y:object.y+ay*(height-(hud.referenceHeight||height))};
}
export function hudRatio(object,variables) {
  const hud=object.hud||{},raw=hud.variable?variables[hud.variable]:hud.value;
  return Math.max(0,Math.min(1,(Number(raw)||0)/Math.max(1,Number(hud.maximum)||100)));
}
export function hudDefaults(kind,project) {
  const bar=kind==='health'||kind==='progress';
  return {name:hudKinds[kind],width:kind==='image'?64:180,height:bar?18:kind==='image'?64:44,x:project.width/2,y:project.height/2,
    color:kind==='health'?'#62c68f':kind==='text'?'#ffffff':'#a888ef',text:kind==='button'?'Play':kind==='text'?'Score {Score}':'',
    texture:kind==='image'?'hero':null,fontSize:22,fixedToCamera:true,body:'none',hud:{kind,anchor:'top-left',referenceWidth:project.width,
      referenceHeight:project.height,background:'#302937',textColor:'#17101d',value:75,maximum:100,variable:'',showWhen:'always',action:'restart'}};
}

// Screen-space DOM elements share the Phaser canvas bounds. UI button clicks do
// not enter the engine's world pointer pipeline, and keep native keyboard focus.
export function mountHud(scene,parent,project,urls,activate) {
  const layer=document.createElement('div'),nodes=new Map(),canvas=scene.game.canvas;
  if(getComputedStyle(parent).position==='static')parent.style.position='relative';
  Object.assign(layer.style,{position:'absolute',pointerEvents:'none',overflow:'hidden',transformOrigin:'0 0',width:project.width+'px',height:project.height+'px'});
  layer.setAttribute('aria-label','Game interface');
  parent.appendChild(layer);
  function fit(){
    const host=parent.getBoundingClientRect(),rect=canvas.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return;
    layer.style.left=(rect.left-host.left)+'px';layer.style.top=(rect.top-host.top)+'px';
    layer.style.transform='scale('+rect.width/project.width+','+rect.height/project.height+')';
  }
  const observer=new ResizeObserver(fit);observer.observe(canvas);observer.observe(parent);scene.scale.on('resize',fit);fit();requestAnimationFrame(fit);
  function attach(entity) {
    const o=entity.def,h=o.hud,bar=h.kind==='health'||h.kind==='progress',button=h.kind==='button';
    const node=document.createElement(button?'button':h.kind==='image'?'img':'div');
    node.dataset.hudId=o.id;node.setAttribute('aria-label',o.name);
    Object.assign(node.style,{position:'absolute',boxSizing:'border-box',margin:'0',padding:'0',border:'none',borderRadius:button?'4px':'0',display:'grid',
      placeItems:'center',fontFamily:'monospace',fontWeight:'bold',lineHeight:'1.1',textAlign:'center',pointerEvents:button?'auto':'none',imageRendering:'pixelated',
      color:h.kind==='text'?o.color:(h.textColor||'#17101d'),background:bar?h.background:['button','rectangle'].includes(h.kind)?o.color:'transparent'});
    if(button){
      node.type='button';
      node.addEventListener('pointerdown',e=>e.stopPropagation());
      for(const kind of ['keydown','keyup'])node.addEventListener(kind,e=>e.stopPropagation());
      node.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();activate(o);});
    }
    if(h.kind==='image'){const src=o.assetId?urls[o.assetId]:urls['texture:'+o.texture];if(src)node.src=src;node.alt=o.name;node.style.objectFit='fill';}
    let fill;
    if(bar){
      node.setAttribute('role','progressbar');node.setAttribute('aria-valuemin','0');node.setAttribute('aria-valuemax',String(h.maximum||100));
      fill=document.createElement('div');Object.assign(fill.style,{width:'100%',height:'100%',background:o.color,transformOrigin:'left'});node.appendChild(fill);
    }
    layer.appendChild(node);nodes.set(entity.id,{entity,node,fill,last:''});
  }
  function draw(variables,paused){
    for(const {entity,node,fill} of nodes.values()){
      const o=entity.def,h=o.hud,v=entity.view;
      const point=hudPosition({...o,x:v.x,y:v.y},project.width,project.height);
      const hidden=!v.visible||(h.showWhen==='paused'&&!paused)||(h.showWhen==='playing'&&paused);
      const text=bindText(entity.template,variables),ratio=fill?hudRatio(o,variables):0;
      const state=JSON.stringify([point.x,point.y,v.alpha,v.angle,v.depth,hidden,text,ratio]);
      const info=nodes.get(entity.id);if(info.last===state)continue;info.last=state;
      Object.assign(node.style,{display:hidden?'none':'grid',left:point.x+'px',top:point.y+'px',width:o.width*(o.scaleX||1)+'px',height:o.height*(o.scaleY||1)+'px',
        opacity:String(v.alpha),zIndex:String(v.depth),fontSize:(o.fontSize||22)+'px',transform:'translate(-50%,-50%) rotate('+v.angle+'deg)'});
      if(fill){fill.style.transform='scaleX('+ratio+')';node.setAttribute('aria-valuenow',String(ratio*(h.maximum||100)));}
      else if(h.kind==='button'||h.kind==='text')node.textContent=text;
    }
  }
  return {attach,draw,remove(id){nodes.get(id)?.node.remove();nodes.delete(id);},destroy(){observer.disconnect();scene.scale.off('resize',fit);nodes.clear();layer.remove();}};
}
