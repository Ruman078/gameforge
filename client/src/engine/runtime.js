import { instantiatePrefab } from '../../../shared/prefab-instances.js';
import { bindText, createInterpreter } from './events.js';
import { mountHud } from './hud.js';
import { attachScripts } from './script-host.js';
import { bounded, emitterLimit, readEmitter } from './effects.js';

const number=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
function color(value, fallback='#9a8cec') {
  return parseInt(/^#[0-9a-fA-F]{6}$/.test(value)?value.slice(1):fallback.slice(1),16);
}
function keyName(key) {
  const normalized=String(key||'').toUpperCase();
  if(/^KEY[A-Z]$/.test(normalized))return normalized.slice(3);
  if(/^DIGIT[0-9]$/.test(normalized))return normalized.slice(5);
  return ({'ARROWLEFT':'LEFT','ARROWRIGHT':'RIGHT','ARROWUP':'UP','ARROWDOWN':'DOWN',' ':'SPACE','SPACE':'SPACE','SPACEBAR':'SPACE','KEYA':'A','KEYD':'D','KEYW':'W','KEYS':'S'})[normalized]||normalized;
}
function bodyOptions(o) { return typeof o.body==='string'?{type:o.body}:o.body||{type:'none'}; }
function playableTilemap(map) {
  if(!map||!Array.isArray(map.layers)||map.layers.length<1||map.layers.length>6) return null;
  const columns=map.columns|0, rows=map.rows|0, tileWidth=map.tileWidth|0, tileHeight=map.tileHeight|0;
  if(columns<1||rows<1||columns>128||rows>96||tileWidth<1||tileHeight<1||tileWidth>256||tileHeight>256) return null;
  const size=columns*rows;
  if(map.layers.some(layer=>!Array.isArray(layer.data)||layer.data.length!==size)) return null;
  return {...map, columns, rows, tileWidth, tileHeight, margin:map.margin|0, spacing:map.spacing|0};
}
// Merges solid tiles into rectangles. Keep this in step with shared/tilemap.js collisionRects.
function solidRects(map) {
  const solid=new Set(map.solid||[]);
  if(!solid.size) return [];
  const filled=Array.from({length:map.rows},()=>Array(map.columns).fill(false));
  for(const layer of map.layers){
    if(layer.visible===false||!layer.collide) continue;
    for(let i=0;i<layer.data.length;i++) if(solid.has(layer.data[i])) filled[Math.floor(i/map.columns)][i%map.columns]=true;
  }
  const used=filled.map(row=>row.map(()=>false)), rects=[];
  for(let y=0;y<map.rows;y++) for(let x=0;x<map.columns;x++){
    if(!filled[y][x]||used[y][x]) continue;
    let w=1; while(x+w<map.columns&&filled[y][x+w]&&!used[y][x+w]) w++;
    let h=1; while(y+h<map.rows&&filled[y+h].slice(x,x+w).every((cell,i)=>cell&&!used[y+h][x+i])) h++;
    for(let yy=y;yy<y+h;yy++) for(let xx=x;xx<x+w;xx++) used[yy][xx]=true;
    rects.push({x:x*map.tileWidth,y:y*map.tileHeight,w:w*map.tileWidth,h:h*map.tileHeight});
  }
  return rects;
}
export function usedMedia(project) {
  const textures=new Set(),assets=new Set();
  function visit(value) {
    if(!value || typeof value!=='object')return;
    if(typeof value.texture==='string')textures.add(value.texture);
    if(typeof value.backdrop==='string')textures.add(value.backdrop);
    if(typeof value.assetId==='string')assets.add(value.assetId);
    if(typeof value.tilesetAssetId==='string')assets.add(value.tilesetAssetId);
    Object.values(value).forEach(visit);
  }
  visit(project.scenes);visit(project.animations);visit(project.prefabs);
  return {textures,assets};
}
export function createRuntime(Phaser,parent,source,urls={},options={}) {
  const project=structuredClone(source), variables=Object.assign(Object.create(null),project.variables);
  const matter=String(project.physics).toLowerCase()==='matter',width=project.width,height=project.height;
  const bootScene=project.scenes.find(s=>s.id===(options.startSceneId||project.startupSceneId))||project.scenes[0];
  if(!bootScene)throw new Error('The project needs at least one scene.');
  const allScenes=[bootScene,...project.scenes.filter(s=>s!==bootScene)];
  let current=null, lastStats=0, debug=!!options.debug, hasStopped=false;
  function pauseGame(){
    if(!current||current.paused)return;
    current.paused=true;current.pressed.clear();current.scene.pause();game.sound.pauseAll();
    current.hud?.draw(current.worldVariables,true);options.onPauseChange?.(true);
  }
  function resumeGame(){
    if(!current||!current.paused)return;
    current.paused=false;current.scene.resume();game.sound.resumeAll();
    current.hud?.draw(current.worldVariables,false);options.onPauseChange?.(false);
  }
  const sceneClasses=allScenes.map(data=>class extends Phaser.Scene {
    constructor(){super({key:data.id});}
    preload() {
      const {textures,assets}=usedMedia({...project,scenes:[data]});
      for(const key of textures){const url=urls['texture:'+key]; if(url&&!this.textures.exists('tex:'+key))this.load.image('tex:'+key,url);}
      for(const id of assets) {
        const a=project.assets.find(item=>item.id===id),url=urls[id];if(!a||!url)continue;
        const audio=String(a.mime||a.type).startsWith('audio/');
        if(audio&&!this.cache.audio.exists('asset:'+id))this.load.audio('asset:'+id,url);
        if(!audio&&!this.textures.exists('asset:'+id))this.load.image('asset:'+id,url);
      }
    }
    create() {
      current=this;this.leaving=false;this.paused=false;this.records=new Map();this.pressed=new Set();this.solids=[];this.movers=[];this.bodies=[];this.scrollers=[];this.backdropTile=null;this.backdropScrollSpeed=0;this.outlines=this.add.graphics().setDepth(2147483000);
      this.emitterCount=0;
      const hostNode=typeof parent==='string'?document.querySelector(parent):parent;
      this.cameras.main.setBackgroundColor(data.background||project.background);
      const tiles=playableTilemap(data.tilemap);
      this.worldWidth=Math.max(1,number(data.width,width),tiles?tiles.columns*tiles.tileWidth:0);this.worldHeight=Math.max(1,number(data.height,height),tiles?tiles.rows*tiles.tileHeight:0);
      this.cameras.main.setBounds(0,0,this.worldWidth,this.worldHeight);
      const backdrop='tex:'+data.backdrop;
      if(this.textures.exists(backdrop)){
        const scrollSpd=number(data.backdropScrollX,0);
        if(scrollSpd!==0){
          const srcImg=this.textures.get(backdrop).getSourceImage();
          const iw=srcImg.naturalWidth||srcImg.width||960, ih=srcImg.naturalHeight||srcImg.height||540;
          const loopKey='loop:'+data.backdrop;
          if(!this.textures.exists(loopKey)){
            const texCanvas=this.textures.createCanvas(loopKey,iw*2,ih);
            const c=texCanvas.getContext();
            c.drawImage(srcImg,0,0,iw,ih);
            c.save();c.translate(iw*2,0);c.scale(-1,1);c.drawImage(srcImg,0,0,iw,ih);c.restore();
            texCanvas.refresh();
          }
          const scale=this.worldHeight/Math.max(1,ih);
          this.backdropTile=this.add.tileSprite(this.worldWidth/2,this.worldHeight/2,this.worldWidth,this.worldHeight,loopKey).setDepth(-100000).setTileScale(scale,scale);
          this.backdropScrollSpeed=scrollSpd;
        }else{
          this.add.image(this.worldWidth/2,this.worldHeight/2,backdrop).setDisplaySize(this.worldWidth,this.worldHeight).setDepth(-100000);
        }
      }
      if(matter){this.matter.world.setGravity(0,number(data.gravity,950)/1000);this.matter.world.setBounds(0,0,this.worldWidth,this.worldHeight);}
      else {this.physics.world.gravity.y=number(data.gravity,950);this.physics.world.setBounds(0,0,this.worldWidth,this.worldHeight);}
      this.worldVariables=new Proxy(variables,{
        get:(v,k)=>Object.hasOwn(this.sceneVars,k)?this.sceneVars[k]:v[k],
        set:(v,k,x)=>{if(Object.hasOwn(this.sceneVars,k))this.sceneVars[k]=x;else v[k]=x;return true;},
        getOwnPropertyDescriptor:(v,k)=>Object.getOwnPropertyDescriptor(this.sceneVars,k)||Object.getOwnPropertyDescriptor(v,k),
        ownKeys:v=>[...new Set([...Object.keys(v),...Object.keys(this.sceneVars)])],
      });
      this.sceneVars=Object.assign(Object.create(null),data.variables);
      const camera=this.cameras.main, settings=data.camera || {};
      const follow=target=>camera.startFollow(target.view,false,bounded(settings.smoothing,.01,1,1),bounded(settings.smoothing,.01,1,1));
      const host={
        entities:()=>[...this.records.values()],leaving:()=>this.leaving,sceneId:()=>data.id,
        grounded:e=>matter?this.game.loop.frame-(e.groundFrame??-10)<4:!!(e.view.body?.blocked?.down||e.view.body?.touching?.down),
        held:key=>this.pressed.has(keyName(key)),refreshText:()=>{for(const e of this.records.values())if(e.view.setText)e.view.setText(bindText(e.template,this.worldVariables));this.hud?.draw(this.worldVariables,this.paused);},
        velocity:(e,axis,value,add=false)=>{
          if(!e.view.body || bodyOptions(e.def).type!=='dynamic')return;
          const v=value*(matter?1/60:1)+(add?e.view.body.velocity[axis]:0);
          if(matter)e.view[axis==='x'?'setVelocityX':'setVelocityY'](v);
          else e.view.body[axis==='x'?'setVelocityX':'setVelocityY'](v);
        },
        jumpCut:(e,factor=0.42)=>{
          if(!e.view.body || bodyOptions(e.def).type!=='dynamic')return;
          const vy=e.view.body.velocity.y;
          if(vy<(matter?-1.5:-90)){
            const next=vy*bounded(factor,0.1,0.9,0.42);
            if(matter)e.view.setVelocityY(next);
            else e.view.body.setVelocityY(next);
          }
        },
        position:(e,x,y,relative=false)=>{const xx=relative?e.view.x+number(x):number(x,e.view.x),yy=relative?e.view.y+number(y):number(y,e.view.y);e.view.setPosition(xx,yy);if(!matter&&e.view.body)e.view.body.reset(xx,yy);},
        visible:(e,v)=>{e.view.setVisible(Boolean(v));this.hud?.draw(this.worldVariables,this.paused);},
        destroy:e=>this.removeEntity(e),
        spawn:(a,from)=>{if(this.records.size>=2000)return;const d={...a.object,id:crypto.randomUUID(),x:a.randomX?24+Math.random()*(this.worldWidth-48):number(a.x,from?.view.x??this.worldWidth/2)+number(a.offsetX),y:number(a.y,from?.view.y??this.worldHeight/2)+number(a.offsetY),spawned:true};this.addEntity(d);},
        spawnPrefab:action=>{
          const definition=project.prefabs?.find(p=>p.id===action.prefabId);
          if(!definition || this.records.size+definition.members.length>2000)return;
          const x=number(action.x,this.worldWidth/2),y=number(action.y,this.worldHeight/2);
          for(const object of instantiatePrefab(definition,x,y,false))this.addEntity({...object,spawned:true});
        },
        transition:id=>{if(this.leaving||!allScenes.some(s=>s.id===id))return;this.leaving=true;this.sound.stopAll();this.scene.start(id);},
        playSound:(id,cfg)=>{if(this.cache.audio.exists('asset:'+id))this.sound.play('asset:'+id,{volume:bounded(cfg?.volume,0,1,1),loop:!!cfg?.loop});},
        stopSound:id=>this.sound.stopByKey('asset:'+id),animate:(e,id)=>{const anim=project.animations?.find(item=>item.id===id);if(anim)this.ensureAnim(anim);if(e.view.anims&&this.anims.exists(id)){e.view.play(id,true);e.view.setDisplaySize(Math.max(1,number(e.def.width,32)*Math.abs(number(e.def.scaleX,1))),Math.max(1,number(e.def.height,32)*Math.abs(number(e.def.scaleY,1))));this.applyHitbox(e);}},
        hitbox:(e,wr=1,hr=1,anchor='bottom')=>{const rx=bounded(wr,0.2,2,1),ry=bounded(hr,0.2,2,1),an=['top','center','bottom'].includes(anchor)?anchor:'bottom',cur=e.hitboxRatio;if(cur&&cur.x===rx&&cur.y===ry&&cur.anchor===an)return;e.hitboxRatio={x:rx,y:ry,anchor:an};this.applyHitbox(e);},
        follow,
        cameraEffect:a=>{
          const ms=bounded(a.duration,16,10000,400);
          if(a.type==='cameraShake')camera.shake(ms,bounded(a.intensity,0,.1,.015));
          else if(a.type==='cameraFadeIn')camera.fadeIn(ms);
          else camera.fadeOut(ms);
        },
        particles:(entity,a)=>{
          if(entity.def.type!=='emitter')return;
          if(a.type==='particleStart')entity.view.start();
          else if(a.type==='particleStop')entity.view.stop();
          else entity.view.emitParticle(Math.floor(bounded(a.count,1,128,12)));
        },
      };
      this.hud=hostNode?mountHud(this,hostNode,project,urls,o=>{
        const act=o.hud?.action;
        if(act==='pause')pauseGame();
        else if(act==='resume')resumeGame();
        else if(act==='restart'){resumeGame();host.transition(data.id);}
        else if(act==='scene'&&o.hud?.sceneId){resumeGame();host.transition(o.hud.sceneId);}
        else if(act==='audio'&&o.hud?.assetId)host.playSound(o.hud.assetId);
      }):null;
      this.events.once('shutdown',()=>{this.hud?.destroy();this.hud=null;});
      for(const anim of project.animations||[])this.ensureAnim(anim);
      for(const obj of data.objects)this.addEntity(obj);
      this.hud?.draw(this.worldVariables,false);
      camera.setZoom(bounded(settings.zoom,.125,8,1));
      camera.centerOn(number(settings.centerX,width/2),number(settings.centerY,height/2));
      const initialTarget=this.records.get(settings.followId);
      if(initialTarget)follow(initialTarget);
      this.interpreter=createInterpreter(host,data.events,this.worldVariables);
      this.scripts=attachScripts({scripts:project.scripts,scene:data,host,variables:this.worldVariables,keys:this.pressed,log:options.onLog});
      if(this.scripts)this.events.once('shutdown',()=>{this.scripts.dispose();this.scripts=null;});
      if(matter){
        const contact=event=>{
          for(const pair of event.pairs){
            const l=pair.bodyA.gameObject?.gf,r=pair.bodyB.gameObject?.gf;
            if(!l&&!r)continue;
            if(!pair.isSensor){
              if(pair.collision.normal.y<-.45&&l)l.groundFrame=this.game.loop.frame;
              else if(pair.collision.normal.y>.45&&r)r.groundFrame=this.game.loop.frame;
              if(l&&r)this.interpreter.pair('collision',l,r);
            }
            if(l&&r){this.interpreter.pair('overlap',l,r);if(event.name==='collisionstart')this.scripts?.collision(l,r);}
          }
        };
        const world=this.matter.world;
        world.on('collisionstart',contact);world.on('collisionactive',contact);
        this.events.once('shutdown',()=>{world.off('collisionstart',contact);world.off('collisionactive',contact);});
      }else{
        const onTouch=(a,b)=>{if(a.gf&&b.gf){this.interpreter.pair('overlap',a.gf,b.gf);this.scripts?.collision(a.gf,b.gf);}};
        this.physics.add.collider(this.movers,this.solids,(a,b)=>{if(a.gf&&b.gf){this.interpreter.pair('collision',a.gf,b.gf);onTouch(a,b);}},(a,b)=>!bodyOptions(a.gf.def).sensor&&!bodyOptions(b.gf.def).sensor);
        this.physics.add.overlap(this.movers,this.bodies,onTouch);
        const world=this.physics.world,step=()=>this.interpreter.step();world.on('worldstep',step);this.events.once('shutdown',()=>world.off('worldstep',step));
      }
      if (!options.embed) {
        const keyboard=this.input.keyboard;
        this.down=ev=>{const key=keyName(ev.code&&ev.code.startsWith('Key')||ev.code==='Space'?ev.code:ev.key);if(['LEFT','RIGHT','UP','DOWN','SPACE'].includes(key)&&!ev.target?.closest?.('input,textarea,select,[contenteditable=true],.monaco-editor'))ev.preventDefault?.();if(this.pressed.has(key))return;this.pressed.add(key);this.interpreter.fire('keyDown',{key});};
        this.up=ev=>{const key=keyName(ev.code&&ev.code.startsWith('Key')||ev.code==='Space'?ev.code:ev.key);if(!this.pressed.delete(key))return;this.interpreter.fire('keyUp',{key});};
        this.blur=()=>this.pressed.clear();
        keyboard?.on('keydown',this.down);keyboard?.on('keyup',this.up);
        keyboard?.addCapture(['LEFT','RIGHT','UP','DOWN','SPACE']);
        window.addEventListener('keydown',this.down,true);
        window.addEventListener('keyup',this.up,true);
        this.game.events.on('blur',this.blur);
        this.input.on('pointerdown',(pointer,views)=>this.interpreter.fire('click',{self:views[0]?.gf}));
        this.events.once('shutdown',()=>{keyboard?.off('keydown',this.down);keyboard?.off('keyup',this.up);window.removeEventListener('keydown',this.down,true);window.removeEventListener('keyup',this.up,true);this.game.events.off('blur',this.blur);this.pressed.clear();});
      } else {
        this.events.once('shutdown',()=>this.pressed.clear());
      }
      if(tiles){
        const key=tiles.tilesetAssetId?'asset:'+tiles.tilesetAssetId:'tex:'+tiles.texture;
        const solids=new Set((tiles.solid||[]).filter(n=>Number.isInteger(n)&&n>0));
        if(this.textures.exists(key)){
          tiles.layers.forEach((layer,index)=>{
            if(layer.visible===false)return;
            const rows=[];
            for(let y=0;y<tiles.rows;y++){const row=[];for(let x=0;x<tiles.columns;x++){const v=layer.data[y*tiles.columns+x]|0;row.push(v>0?v-1:-1);}rows.push(row);}
            const tilemap=this.make.tilemap({data:rows,tileWidth:tiles.tileWidth,tileHeight:tiles.tileHeight});
            const tileset=tilemap.addTilesetImage('tiles',key,tiles.tileWidth,tiles.tileHeight,tiles.margin,tiles.spacing);
            const display=tileset&&tilemap.createLayer(0,tileset,0,0);
            if(!display)return;
            display.setDepth(-8000+index);
            if(!matter&&layer.collide&&solids.size){display.setCollision([...solids].map(n=>n-1));this.physics.add.collider(this.movers,display);}
          });
          if(matter&&solids.size){
            const rects=solidRects(tiles);
            if(rects.length>2000)options.onLog?.('Tile collision was skipped because the solid area is too fragmented.');
            else for(const rect of rects)this.matter.add.rectangle(rect.x+rect.w/2,rect.y+rect.h/2,rect.w,rect.h,{isStatic:true});
          }
        }else options.onLog?.('Tilemap tileset is missing.');
      }
      this.interpreter.fire('start');options.onLog?.('Loaded '+data.name);options.onReady?.(data.name);
    }
    addEntity(obj) {
      const w=Math.max(1,number(obj.width,32)*Math.abs(number(obj.scaleX,1))),h=Math.max(1,number(obj.height,32)*Math.abs(number(obj.scaleY,1)));
      const x=number(obj.x),y=number(obj.y), key=obj.assetId?'asset:'+obj.assetId:'tex:'+obj.texture;
      let view;
      if(obj.type==='hud' && obj.hud){
        view=this.add.rectangle(x,y,w,h,0,0);
        view.setText=()=>{};
      }else if(obj.type==='empty' || obj.type==='audio' || obj.type==='trigger'){
        view=this.add.rectangle(x,y,w,h,0,0);
        if(obj.type==='audio' && obj.audio?.autoplay && !obj.audio?.mute && obj.assetId && this.cache.audio.exists('asset:'+obj.assetId)){
          this.sound.play('asset:'+obj.assetId,{volume:bounded(obj.audio.volume,0,1,1),loop:!!obj.audio.loop});
        }
      }else if(obj.type==='emitter'){
        if(this.emitterCount>=emitterLimit)return;
        this.emitterCount++;
        const p=readEmitter(obj.particles);
        const mote='gameforge:mote';
        if(!this.textures.exists(mote)){
          const brush=this.make.graphics({add:false});
          brush.fillStyle(0xffffff).fillCircle(8,8,7).generateTexture(mote,16,16);brush.destroy();
        }
        view=this.add.particles(x,y,this.textures.exists(key)?key:mote,{
          frequency:1000/p.rate,quantity:1,maxAliveParticles:p.maxParticles,maxParticles:p.maxParticles,
          lifespan:p.lifetime,speed:p.speed,angle:{min:p.direction-p.spread/2,max:p.direction+p.spread/2},
          gravityY:p.gravity,tint:color(p.tint),scale:{start:p.scale,end:p.scale*.3},alpha:{start:p.opacity,end:0},
          x:{min:-p.areaWidth/2,max:p.areaWidth/2},y:{min:-p.areaHeight/2,max:p.areaHeight/2},emitting:p.playing
        });
      }else if(obj.type==='text')view=this.add.text(x,y,bindText(obj.text,this.worldVariables),{fontFamily:obj.fontFamily||'monospace',fontSize:Math.max(3,number(obj.fontSize,24))+'px',fontStyle:'bold',color:obj.color||'#ffffff',align:obj.align||'center',shadow:{offsetX:1,offsetY:2,color:'#28213b',blur:0,fill:true}}).setOrigin(0.5);
      else if((number(obj.scrollX,0)!==0||obj.scrollVariable)&&this.textures.exists(key)){
        const fh=this.textures.getFrame(key)?.height||h, tileScale=h/Math.max(1,fh);
        view=this.add.tileSprite(x,y,w,h,key).setTileScale(tileScale,tileScale);
        this.scrollers.push({view,speed:number(obj.scrollX,0),variable:obj.scrollVariable||''});
      }
      else if(this.textures.exists(key))view=this.add.sprite(x,y,key).setDisplaySize(w,h);
      else if(obj.type==='sprite'&&obj.animationId){
        const a=project.animations?.find(item=>item.id===obj.animationId);
        const first=a?.sheet?a:a?.frames?.[0];
        const animKey=first?.assetId?'asset:'+first.assetId:first?.texture?'tex:'+first.texture:'';
        view=animKey&&this.textures.exists(animKey)?this.add.sprite(x,y,animKey).setDisplaySize(w,h):this.add.rectangle(x,y,w,h,color(obj.color));
      }else if(obj.type==='circle')view=this.add.ellipse(x,y,w,h,color(obj.color));
      else view=this.add.rectangle(x,y,w,h,color(obj.color));
      view.setVisible(obj.visible!==false).setAlpha(number(obj.opacity,1)).setDepth(number(obj.zIndex ?? obj.z,0)).setAngle(number(obj.rotation));
      if(obj.fixedToCamera)view.setScrollFactor(0);
      if(obj.flipX&&view.setFlipX)view.setFlipX(true);
      if(obj.flipY&&view.setFlipY)view.setFlipY(true);
      if(obj.tint&&/^#[0-9a-fA-F]{6}$/.test(obj.tint)&&view.setTint)view.setTint(color(obj.tint));
      const e={id:obj.id,def:obj,view,alive:true,template:obj.text};view.gf=e;this.records.set(obj.id,e);
      if(obj.type==='hud' && obj.hud){this.hud?.attach(e);this.hud?.draw(this.worldVariables,this.paused);}
      if(obj.type!=='hud' && data.events.some(r=>r.trigger?.type==='click')){
        if(obj.type==='emitter')view.setInteractive(new Phaser.Geom.Rectangle(-w/2,-h/2,w,h),Phaser.Geom.Rectangle.Contains);
        else view.setInteractive();
      }
      const config=bodyOptions(obj),kind=config.type;
      if(obj.type!=='emitter' && obj.type!=='hud' && obj.type!=='empty' && obj.type!=='audio' && kind && kind!=='none'){
        if(matter){
          const shape=obj.type==='circle'&&Math.abs(w-h)<1?{type:'circle',radius:w/2}:{type:'rectangle',width:w,height:h};
          const settings={shape,isStatic:kind!=='dynamic',isSensor:kind==='sensor'||!!config.sensor,restitution:number(config.bounce),friction:number(config.friction,.1),frictionAir:0};
          this.matter.add.gameObject(view,settings);view.setAngle(number(obj.rotation));view.setFixedRotation();
          if(config.gravity===false)view.setIgnoreGravity(true);
          if(kind==='dynamic')view.setVelocity(number(obj.velocityX)/60,number(obj.velocityY)/60);
        }else{
          this.physics.add.existing(view,kind!=='dynamic');
          if(kind==='dynamic'){
            view.body.setAllowGravity(config.gravity!==false);view.body.setBounce(number(config.bounce));view.body.setCollideWorldBounds(!!config.worldBounds);
            view.body.setVelocity(number(obj.velocityX),number(obj.velocityY));this.movers.push(view);
          }else if(kind==='static')this.solids.push(view);
          this.bodies.push(view);
        }
      }
      if(obj.animationId){
        const a=project.animations.find(a=>a.id===obj.animationId);
        if(a&&view.anims){
          this.ensureAnim(a);
          if(this.anims.exists(a.id)){view.play(a.id);view.setDisplaySize(w,h);}
        }
      }
      return e;
    }
    ensureAnim(a) {
      if(!a||this.anims.exists(a.id))return;
      let frames=[];
      if(a.sheet&&(a.assetId||a.texture)){
        const baseKey=a.assetId?'asset:'+a.assetId:'tex:'+a.texture;
        const sheetKey='sheet:'+a.id;
        if(this.textures.exists(baseKey)){
          if(!this.textures.exists(sheetKey)){
            this.textures.addSpriteSheet(sheetKey,this.textures.get(baseKey).getSourceImage(),{
              frameWidth:Math.max(1,number(a.frameWidth,32)),
              frameHeight:Math.max(1,number(a.frameHeight,32)),
              margin:Math.max(0,number(a.margin,0)),
              spacing:Math.max(0,number(a.spacing,0))
            });
          }
          const tex=this.textures.get(sheetKey);
          const indices=(a.frames||[]).map(f=>Number.isInteger(f.frame)?f.frame:0).filter(n=>tex.has(n));
          if(indices.length)frames=this.anims.generateFrameNumbers(sheetKey,{frames:indices});
        }
      }else{
        frames=(a.frames||[]).map(f=>({key:f.assetId?'asset:'+f.assetId:'tex:'+f.texture})).filter(f=>this.textures.exists(f.key));
      }
      if(frames.length)this.anims.create({key:a.id,frames,frameRate:Math.max(1,number(a.fps,8)),repeat:a.loop===false?0:-1});
    }
    applyHitbox(e) {
      if(!e?.view?.body||matter)return;
      const ratio=e.hitboxRatio||{x:1,y:1,anchor:'bottom'};
      const fw=e.view.frame?.width||number(e.def.width,32), fh=e.view.frame?.height||number(e.def.height,32);
      const bw=Math.max(1,fw*ratio.x), bh=Math.max(1,fh*ratio.y);
      const ox=(fw-bw)/2, oy=ratio.anchor==='top'?0:ratio.anchor==='center'?(fh-bh)/2:(fh-bh);
      e.view.body.setSize(bw,bh,false);
      e.view.body.setOffset(ox,oy);
    }
    removeEntity(e) {
      this.scripts?.removed(e);
      if(!e.alive)return;e.alive=false;this.records.delete(e.id);
      if(e.def.type==='emitter')this.emitterCount--;
      if(e.def.type==='hud')this.hud?.remove(e.id);
      for(const list of [this.movers,this.solids,this.bodies]){const i=list.indexOf(e.view);if(i>=0)list.splice(i,1);}
      if(!this.leaving&&!hasStopped)this.interpreter?.fire('destroy',{self:e});
      e.view.destroy();
    }
    update(time,delta) {
      if(this.leaving||hasStopped)return;
      if(this.backdropTile){const ts=this.backdropTile.tileScaleX||1;this.backdropTile.tilePositionX+=(this.backdropScrollSpeed*(delta/1000))/ts;}
      for(const sc of this.scrollers){if(!sc.view.active)continue;const spd=sc.variable&&typeof this.worldVariables[sc.variable]==='number'?this.worldVariables[sc.variable]:sc.speed;const ts=sc.view.tileScaleX||1;sc.view.tilePositionX+=(spd*(delta/1000))/ts;}
      if(matter)this.interpreter.step();
      this.interpreter.frame(Math.min(delta,100));
      if(!matter){
        const boundsOf=v=>v.body&&Number.isFinite(v.body.width)?new Phaser.Geom.Rectangle(v.body.x,v.body.y,v.body.width,v.body.height):v.getBounds();
        for(const left of this.movers){
          if(!left.gf?.alive)continue;
          const a=boundsOf(left);
          for(const right of this.bodies){
            if(left===right||!right.gf?.alive)continue;
            const b=boundsOf(right);
            if(Phaser.Geom.Intersects.RectangleToRectangle(a,b))this.interpreter.pair('overlap',left.gf,right.gf);
          }
        }
      }
      this.scripts?.tick(delta);
      this.hud?.draw(this.worldVariables,this.paused);
      this.outlines.clear();
      for(const e of this.records.values()){
        const v=e.view;if(e.def.spawned&&(v.x< -100||v.x>this.worldWidth+160||v.y< -100||v.y>this.worldHeight+120)){this.removeEntity(e);continue;}
        if(debug&&v.body){const b=v.getBounds();this.outlines.lineStyle(2,0x81f3ba,.95).strokeRect(b.x,b.y,b.width,b.height);}
      }
      if(time-lastStats>=250){lastStats=time;options.onStats?.({fps:Math.round(this.game.loop.actualFps),scene:data.name,objects:this.records.size,bodies:[...this.records.values()].filter(e=>e.view.body).length,variables:{...this.worldVariables}});}
    }
  });
  const game=new Phaser.Game({type:Phaser.AUTO,parent,width,height,backgroundColor:project.background,pixelArt:true,roundPixels:true,
    banner:false,audio:options.muted?{noAudio:true}:{disableWebAudio:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
    physics:{default:matter?'matter':'arcade',arcade:{gravity:{y:0}},matter:{gravity:{y:0}}},scene:sceneClasses});
  if(options.muted&&game.sound)game.sound.mute=true;
  return {
    game, pause:pauseGame, resume:resumeGame, mute(v){if(game.sound)game.sound.mute=!!v;}, debug(v){debug=v;},
    setInput(k,active){if(!current||current.leaving)return;const key=keyName(k);if(active){if(!current.pressed.has(key)){current.pressed.add(key);current.interpreter.fire('keyDown',{key});}}else if(current.pressed.delete(key)){current.interpreter.fire('keyUp',{key});}},
    pulseInput(k){if(!current||current.leaving)return;const key=keyName(k);current.pressed.delete(key);current.pressed.add(key);current.interpreter.fire('keyDown',{key});},
    restartBoot(){if(!current)return;Object.assign(variables,structuredClone(source.variables||{}));current.leaving=false;current.pressed.clear();current.scene.start(bootScene.id);},
    destroy(){hasStopped=true;game.destroy(true);current=null;},
    inspect(){return current?{scene:current.scene.key,variables:{...current.worldVariables},entities:[...current.records.values()].map(e=>({id:e.id,tag:e.def.tag,name:e.def.name,x:Math.round(e.view.x),y:Math.round(e.view.y),vx:Math.round(e.view.body?.velocity?.x||0),vy:Math.round(e.view.body?.velocity?.y||0)}))}:null;},
  };
}

