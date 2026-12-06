// Templates only produce ordinary editable data. They have no private runtime hooks.
export function populateTemplate(project, template, factory) {
  const {createScene,createObject,createEvent}=factory;
  const sx=project.width/1280, sy=project.height/720;
  const idleAnim={id:'vale-scout-idle',name:'Scout idle',fps:3,loop:true,sheet:true,texture:'hero-sheet',frameWidth:16,frameHeight:22,margin:0,spacing:0,frames:[{frame:0},{frame:1}]};
  const walkAnim={id:'vale-scout-walk',name:'Scout walk',fps:10,loop:true,sheet:true,texture:'hero-sheet',frameWidth:16,frameHeight:22,margin:0,spacing:0,frames:[{frame:2},{frame:0},{frame:3},{frame:0}]};
  project.animations.push(idleAnim,walkAnim);
  const scene=createScene(template==='empty'?'Scene 1':({platformer:'Forest Approach',arcade:'Orbital Patrol',runner:'Sunset Pass','top-down':'Willow Crossing'}[template]||'Scene 1'),
    {background:project.background,gravity:['arcade','top-down'].includes(template)?0:1050*sy});
  project.scenes.push(scene);
  if (!['platformer','runner','arcade','top-down'].includes(template)) return;
  const object=(s,name,type,x,y,width,height,props={})=>{
    const result=createObject(type,{name,x:x*sx,y:y*sy,width:width*sx,height:height*sy,...props});s.objects.push(result);return result;
  };
  const sprite=(name,texture,tag,x,y,w,h,body='none',props={})=>object(scene,name,'sprite',x,y,w,h,{texture,tag,body,...props});
  const event=(s,name,trigger,actions,conditions=[])=>s.events.push(createEvent(trigger.type,{name,trigger,actions,conditions}));
  const action=(type,target,value)=>({type,target,value});
  const bind=(name,text,x,y,size=24)=>object(scene,name,'text',x,y,210,50,{text,fontSize:size*sy,color:'#fff3d5',fixedToCamera:true});
  function endScene(name,caption,backdrop){
    const s=createScene(name,{backdrop,background:scene.background,gravity:0});project.scenes.push(s);
    object(s,'Shade','rectangle',640,360,1280,720,{color:'#211b36',opacity:0.65});
    object(s,'Title','text',640,310,720,80,{text:name,fontSize:52*sy,color:'#fff5d6'});
    object(s,'Result','text',640,390,840,64,{text:caption,fontSize:25*sy,color:'#e8dfef'});
    event(s,'Play again',{type:'keyDown',key:'SPACE'},[{type:'setVariable',variable:'Score',value:0},{type:'setVariable',variable:'Health',value:3},{type:'changeScene',sceneId:scene.id}]);
    return s;
  }
  const move=(axis,negative,positive,speed)=>{
    event(scene,'Stop '+(axis==='X'?'horizontal':'vertical')+' movement',{type:'frame'},[action('velocity'+axis,'player',0)]);
    for(const [key,sign] of [[negative,-1],[positive,1]]) event(scene,'Move '+key.toLowerCase(),{type:'keyHeld',key},[action('velocity'+axis,'player',sign*speed)]);
  };
  function jump(){for(const key of ['SPACE','UP','W'])event(scene,'Jump · '+key,{type:'keyDown',key},[action('jump','player',650*sy)],[{type:'grounded',target:'player'}]);}
  project.variables={Score:0,Health:3};
  if (template==='platformer') {
    scene.backdrop='hollow';
    const victory=endScene('Hollow Cleared','Coins: {Score}   ·   Press Space to play again','hollow');
    const defeat=endScene('Journey Over','Press Space to return to the forest','hollow');
    for(const [index,x,y,w,h] of [[1,158,617,316,206],[2,498,648,348,144],[3,855,628,340,184],[4,1160,612,240,216]])sprite('Forest floor '+index,'ground','ground',x,y,w,h,'static');
    for(const [index,x,y,w] of [[1,374,449,145],[2,574,391,164],[3,809,426,177],[4,995,365,137]]) sprite('Moss shelf '+index,'platform','platform',x,y,w,38,'static');
    sprite('Trail pine','tree','scenery',235,464,63,105);sprite('Hill pine','tree','scenery',1086,456,54,102);
    sprite('Wayfarer','hero','player',112,479,42,58,{type:'dynamic',worldBounds:true},{animationId:idleAnim.id});
    for(const [i,x,y] of [[1,245,466],[2,374,398],[3,572,330],[4,809,374],[5,997,312],[6,1117,449]])sprite('Sun coin '+i,'coin','coin',x,y,27,32,'sensor');
    sprite('Bramble slime','slime','enemy',738,518,52,35,'sensor');
    sprite('Summit flag','portal','exit',1196,457,50,94,'sensor');
    event(scene,'Stop horizontal movement',{type:'frame'},[action('velocityX','player',0)]);
    event(scene,'Wayfarer idle animation',{type:'frame'},[{type:'playAnimation',target:'player',animationId:idleAnim.id}],[
      {type:'keyHeld',key:'LEFT',negate:true},{type:'keyHeld',key:'RIGHT',negate:true},
      {type:'keyHeld',key:'A',negate:true},{type:'keyHeld',key:'D',negate:true}
    ]);
    for(const [label,key,sign,flip] of [['Move left','LEFT',-1,true],['Move right','RIGHT',1,false],['Walk A','A',-1,true],['Walk D','D',1,false]]){
      event(scene,label,{type:'keyHeld',key},[action('velocityX','player',sign*315*sx),{type:'playAnimation',target:'player',animationId:walkAnim.id},{type:'flip',target:'player',flipX:flip}]);
    }
    jump();
    event(scene,'Collect a sun coin',{type:'overlap',a:'player',b:'coin'},[{type:'addVariable',variable:'Score',value:1},{type:'destroy',target:'$other'}]);
    event(scene,'Touch bramble slime',{type:'overlap',a:'player',b:'enemy'},[{type:'addVariable',variable:'Health',value:-1},{type:'setPosition',target:'player',x:112*sx,y:479*sy}]);
    event(scene,'No health remaining',{type:'frame'},[{type:'changeScene',sceneId:defeat.id}],[{type:'variableLess',variable:'Health',value:1}]);
    event(scene,'Reach the flag',{type:'overlap',a:'player',b:'exit'},[{type:'changeScene',sceneId:victory.id}]);
    bind('Score display','COINS  {Score}',103,52,21);
  }
  if (template==='arcade') {
    const level1=scene;
    const level2=createScene('Nebula Gauntlet',{backdrop:'orbit',background:'#121029',gravity:0});
    const level3=createScene('Overlord Core',{backdrop:'orbit',background:'#1b0e24',gravity:0});
    project.scenes.push(level2,level3);
    const victory=endScene('Sector Liberated','All 3 waves cleared! Press Space to fly again','orbit');
    const defeat=endScene('Signal Lost','Reached Stage {Level} · Press Space to relaunch','orbit');
    for(const end of [victory,defeat]){
      end.events.at(-1).actions=[
        {type:'setVariable',variable:'Score',value:0},
        {type:'setVariable',variable:'Health',value:3},
        {type:'setVariable',variable:'Level',value:1},
        {type:'setVariable',variable:'Spread',value:1},
        {type:'changeScene',sceneId:level1.id}
      ];
    }
    project.variables={Score:0,Health:3,Level:1,Spread:1};

    const buildOrbitStage=({s,targetScore,nextScene,nextLevel,spawnRate,droneSpeed,diagChance,rows,tint})=>{
      s.backdrop='orbit';
      if(tint) object(s,'Sector haze','rectangle',640,360,1280,720,{color:tint,opacity:0.22,zIndex:-100});
      const add=(name,texture,tag,x,y,w,h,body='none',props={})=>
        object(s,name,'sprite',x,y,w,h,{texture,tag,body,...props});

      add('Starfighter','ship','player',640,606,65,72,{type:'dynamic',worldBounds:true,gravity:false});
      for(let row=0;row<rows;row++){
        for(let i=0;i<6;i++){
          add('Drone '+(row*6+i+1),'drone','drone',240+i*158,125+row*88,54,43,{type:'dynamic',gravity:false},{velocityY:(24+(nextLevel?0:8))*sy});
        }
      }

      // WASD + Arrow movement in X and Y
      event(s,'Stop X thrust',{type:'frame'},[action('velocityX','player',0)]);
      event(s,'Stop Y thrust',{type:'frame'},[action('velocityY','player',0)]);
      for(const [label,key,axis,v] of [
        ['Move left','LEFT','X',-440*sx],['Strafe A','A','X',-440*sx],
        ['Move right','RIGHT','X',440*sx],['Strafe D','D','X',440*sx],
        ['Thrust up','UP','Y',-320*sy],['Thrust W','W','Y',-320*sy],
        ['Reverse down','DOWN','Y',320*sy],['Reverse S','S','Y',320*sy]
      ]){
        event(s,label,{type:'keyHeld',key},[action('velocity'+axis,'player',v)]);
      }

      // Center blaster + Spread Triple-Laser Powerup (Spread >= 3)
      event(s,'Fire pulse',{type:'keyDown',key:'SPACE'},[{type:'spawn',target:'player',offsetY:-53*sy,object:{type:'sprite',name:'Pulse',tag:'beam',texture:'beam',width:10*sx,height:30*sy,body:{type:'dynamic',gravity:false},velocityY:-640*sy}}]);
      event(s,'Fire wing spread',{type:'keyDown',key:'SPACE'},[
        {type:'spawn',target:'player',offsetX:-20*sx,offsetY:-46*sy,object:{type:'sprite',name:'Left pulse',tag:'beam',texture:'beam',width:9*sx,height:26*sy,body:{type:'dynamic',gravity:false},velocityX:-105*sx,velocityY:-620*sy}},
        {type:'spawn',target:'player',offsetX:20*sx,offsetY:-46*sy,object:{type:'sprite',name:'Right pulse',tag:'beam',texture:'beam',width:9*sx,height:26*sy,body:{type:'dynamic',gravity:false},velocityX:105*sx,velocityY:-620*sy}}
      ],[{type:'variableGreater',variable:'Spread',value:1}]);

      // Escalating enemy spawners
      const drone={type:'sprite',name:'Incoming drone',tag:'drone',texture:'drone',width:54*sx,height:43*sy,body:{type:'dynamic',gravity:false},velocityY:droneSpeed*sy};
      event(s,'Reinforcements',{type:'timer',seconds:spawnRate},[{type:'spawn',randomX:true,y:15*sy,object:drone}]);
      if(diagChance>0){
        event(s,'Flanking raider L',{type:'timer',seconds:spawnRate*1.6},[{type:'spawn',x:60*sx,y:25*sy,object:{type:'sprite',name:'Flanker L',tag:'drone',texture:'flyer',width:52*sx,height:36*sy,body:{type:'dynamic',gravity:false},velocityX:165*sx,velocityY:(droneSpeed+25)*sy}}],[{type:'probability',value:diagChance}]);
        event(s,'Flanking raider R',{type:'timer',seconds:spawnRate*1.6},[{type:'spawn',x:1220*sx,y:25*sy,object:{type:'sprite',name:'Flanker R',tag:'drone',texture:'flyer',width:52*sx,height:36*sy,body:{type:'dynamic',gravity:false},velocityX:-165*sx,velocityY:(droneSpeed+25)*sy}}],[{type:'probability',value:diagChance}]);
      }

      // Power-ups: Spread Blaster (3x) and Hull Repair (+1 HP)
      event(s,'Drop triple laser power-up',{type:'timer',seconds:7.5},[{type:'spawn',randomX:true,y:18*sy,object:{type:'sprite',name:'Triple Laser Cell',tag:'powerSpread',texture:'coin',width:30*sx,height:34*sy,body:{type:'dynamic',gravity:false,sensor:true},velocityY:118*sy}}]);
      event(s,'Drop hull shield power-up',{type:'timer',seconds:10.5},[{type:'spawn',randomX:true,y:18*sy,object:{type:'sprite',name:'Hull Repair Kit',tag:'powerShield',texture:'lantern',width:34*sx,height:38*sy,body:{type:'dynamic',gravity:false,sensor:true},velocityY:112*sy}}]);
      event(s,'Collect triple laser',{type:'overlap',a:'player',b:'powerSpread'},[{type:'destroy',target:'$other'},{type:'setVariable',variable:'Spread',value:3},{type:'addVariable',variable:'Score',value:15}]);
      event(s,'Collect hull repair',{type:'overlap',a:'player',b:'powerShield'},[{type:'destroy',target:'$other'},{type:'addVariable',variable:'Health',value:1},{type:'addVariable',variable:'Score',value:10}]);
      event(s,'Cap hull health',{type:'frame'},[{type:'setVariable',variable:'Health',value:5}],[{type:'variableGreater',variable:'Health',value:5}]);

      // Combat & Stage Progression
      event(s,'Strike drone',{type:'overlap',a:'beam',b:'drone'},[{type:'destroy',target:'$self'},{type:'destroy',target:'$other'},{type:'addVariable',variable:'Score',value:10}]);
      event(s,'Hull damage',{type:'overlap',a:'player',b:'drone'},[{type:'destroy',target:'$other'},{type:'addVariable',variable:'Health',value:-1},{type:'setVariable',variable:'Spread',value:1},{type:'cameraShake',duration:180,intensity:0.008}]);
      const advance=nextLevel
        ? [{type:'setVariable',variable:'Score',value:0},{type:'setVariable',variable:'Level',value:nextLevel},{type:'changeScene',sceneId:nextScene.id}]
        : [{type:'changeScene',sceneId:nextScene.id}];
      event(s,'Stage cleared',{type:'frame'},advance,[{type:'variableGreater',variable:'Score',value:targetScore-1}]);
      event(s,'Lose signal',{type:'frame'},[{type:'changeScene',sceneId:defeat.id}],[{type:'variableLess',variable:'Health',value:1}]);

      object(s,'Stage display','text',105,52,180,44,{text:'STAGE  {Level} / 3',fontSize:20*sy,color:'#93c5fd',fixedToCamera:true});
      object(s,'Score display','text',640,52,290,44,{text:'SCORE  {Score} / '+targetScore,fontSize:22*sy,color:'#fff3d5',fixedToCamera:true});
      object(s,'Hull display','text',1165,52,210,44,{text:'HULL {Health} · {Spread}x',fontSize:20*sy,color:'#c4b5fd',fixedToCamera:true});
    };

    buildOrbitStage({s:level1,targetScore:120,nextLevel:2,nextScene:level2,spawnRate:1.85,droneSpeed:74,diagChance:0,rows:2,tint:null});
    buildOrbitStage({s:level2,targetScore:180,nextLevel:3,nextScene:level3,spawnRate:1.38,droneSpeed:112,diagChance:0.55,rows:2,tint:'#142544'});
    buildOrbitStage({s:level3,targetScore:240,nextLevel:null,nextScene:victory,spawnRate:1.05,droneSpeed:148,diagChance:0.85,rows:3,tint:'#2c1138'});
  }
  if (template==='runner') {
    scene.backdrop='ember';
    scene.backdropScrollX=48;
    scene.gravity=1420*sy;
    const crouchAnim={id:'vale-scout-crouch',name:'Runner crouch',fps:10,loop:true,sheet:true,texture:'hero-sheet',frameWidth:16,frameHeight:22,margin:0,spacing:0,frames:[{frame:4},{frame:5}]};
    const flyerAnim={id:'ember-flyer-flap',name:'Ember flyer flap',fps:6,loop:true,sheet:true,texture:'flyer-sheet',frameWidth:24,frameHeight:16,margin:0,spacing:0,frames:[{frame:0},{frame:1}]};
    project.animations.push(crouchAnim,flyerAnim);
    const defeat=endScene('Trail’s End','Distance: {Score}   ·   Press Space to retry','ember');
    defeat.events.at(-1).actions=[
      {type:'setVariable',variable:'Score',value:0},
      {type:'setVariable',variable:'Health',value:3},
      {type:'setVariable',variable:'Pace',value:225*sx},
      {type:'setVariable',variable:'Wave',value:0},
      {type:'changeScene',sceneId:scene.id}
    ];
    object(scene,'Desert haze','emitter',1260,290,80,360,{
      particles:{rate:7,lifetime:3400,speed:140,direction:180,spread:14,gravity:0,tint:'#ffbe76',scale:0.55,opacity:0.45,areaWidth:40,areaHeight:320,maxParticles:24,playing:true}
    });
    sprite('Desert floor','sand','ground',640,645,1280,150,'static',{scrollX:225*sx,scrollVariable:'Pace'});
    sprite('Desert runner','hero','player',210,536,44,60,{type:'dynamic',worldBounds:true},{animationId:walkAnim.id});
    for(const [i,x] of [[1,658],[2,1074]])sprite('Trail cactus '+i,'cactus','cactus',x,542,42,56,{type:'dynamic',gravity:false,sensor:true},{velocityX:-225*sx});

    // Variable-height jump: tap for crisp ~95px cactus hop, hold for ~214px pipe arc, hard-capped (no flying)
    for(const key of ['SPACE','UP','W']){
      event(scene,'Jump · '+key,{type:'keyDown',key},[action('jump','player',780*sy)],[{type:'grounded',target:'player'}]);
      event(scene,'Variable jump cut · '+key,{type:'keyUp',key},[{type:'jumpCut',target:'player',factor:0.62}],[
        {type:'keyHeld',key:'SPACE',negate:true},
        {type:'keyHeld',key:'UP',negate:true},
        {type:'keyHeld',key:'W',negate:true}
      ]);
    }
    project.variables.Pace=225*sx;
    project.variables.Wave=0;

    // Responsive crouch (Down / S): immediately tucks pose + shrinks hitbox to 52% anchored bottom; fast-falls if airborne
    event(scene,'Runner stand stride',{type:'frame'},[
      {type:'playAnimation',target:'player',animationId:walkAnim.id},
      {type:'hitbox',target:'player',widthRatio:1,heightRatio:1,anchor:'bottom'}
    ],[{type:'keyHeld',key:'DOWN',negate:true},{type:'keyHeld',key:'S',negate:true}]);
    for(const key of ['DOWN','S']){
      event(scene,'Crouch · '+key,{type:'keyHeld',key},[
        {type:'playAnimation',target:'player',animationId:crouchAnim.id},
        {type:'hitbox',target:'player',widthRatio:0.95,heightRatio:0.52,anchor:'bottom'}
      ]);
      event(scene,'Fast fall · '+key,{type:'keyHeld',key},[
        action('velocityY','player',660*sy)
      ],[{type:'grounded',target:'player',negate:true}]);
    }

    event(scene,'Distance travelled',{type:'timer',seconds:1},[{type:'addVariable',variable:'Score',value:1},{type:'addVariable',variable:'Pace',value:4*sx}]);

    // Non-overlapping Chrome Dino + Super Mario Bros obstacle cadence (no Flappy Bird traps)
    const obBody={type:'dynamic',gravity:false,sensor:true};
    event(scene,'Wave · Single cactus',{type:'timer',seconds:1.95},[
      {type:'spawn',x:1330*sx,y:541*sy,object:{type:'sprite',name:'Cactus',tag:'cactus',texture:'cactus',width:44*sx,height:58*sy,body:obBody}}
    ],[{type:'variableEquals',variable:'Wave',value:0}]);
    event(scene,'Wave · Warp pipe',{type:'timer',seconds:1.95},[
      {type:'spawn',x:1330*sx,y:528*sy,object:{type:'sprite',name:'Warp pipe',tag:'cactus',texture:'pipe',width:56*sx,height:84*sy,body:obBody}}
    ],[{type:'variableEquals',variable:'Wave',value:1}]);
    event(scene,'Wave · Floating ? brick row',{type:'timer',seconds:1.95},[
      {type:'spawn',x:1330*sx,y:445*sy,object:{type:'sprite',name:'Question brick row',tag:'brick',texture:'brick',width:114*sx,height:38*sy,body:obBody}}
    ],[{type:'variableEquals',variable:'Wave',value:2}]);
    event(scene,'Wave · Swooping ember flyer',{type:'timer',seconds:1.95},[
      {type:'spawn',x:1330*sx,y:505*sy,object:{type:'sprite',name:'Ember flyer',tag:'cactus',texture:'flyer',animationId:flyerAnim.id,width:58*sx,height:38*sy,body:obBody}}
    ],[{type:'variableEquals',variable:'Wave',value:3}]);
    event(scene,'Wave · Bramble slime & tall pipe',{type:'timer',seconds:1.95},[
      {type:'spawn',x:1318*sx,y:552*sy,object:{type:'sprite',name:'Bramble goomba',tag:'cactus',texture:'slime',width:50*sx,height:34*sy,body:obBody}},
      {type:'spawn',x:1388*sx,y:523*sy,object:{type:'sprite',name:'Tall warp pipe',tag:'cactus',texture:'pipe',width:58*sx,height:94*sy,body:obBody}}
    ],[{type:'variableEquals',variable:'Wave',value:4}]);
    event(scene,'Advance obstacle wave',{type:'timer',seconds:1.95},[{type:'addVariable',variable:'Wave',value:1}]);
    event(scene,'Wrap obstacle wave',{type:'frame'},[{type:'setVariable',variable:'Wave',value:0}],[{type:'variableGreater',variable:'Wave',value:4}]);

    event(scene,'Set trail speed',{type:'frame'},[{type:'velocityX',target:'cactus',variableValue:'Pace',factor:-1},{type:'velocityX',target:'brick',variableValue:'Pace',factor:-1}]);
    event(scene,'Hit ? brick for bonus coin',{type:'overlap',a:'player',b:'brick'},[
      {type:'addVariable',variable:'Score',value:5},
      {type:'spawn',target:'$other',offsetY:-28*sy,object:{type:'sprite',name:'Bonus coin',tag:'bonusCoin',texture:'coin',width:26*sx,height:30*sy,body:{type:'dynamic',gravity:true,sensor:true},velocityY:-380*sy}},
      {type:'destroy',target:'$other'}
    ]);
    event(scene,'Hit cactus',{type:'overlap',a:'player',b:'cactus'},[{type:'changeScene',sceneId:defeat.id}]);
    bind('Distance display','DISTANCE  {Score}',145,54);
    object(scene,'Controls guide','text',1020,692,460,40,{text:'Hold W/Space higher jump · S/↓ crouch',fontSize:16*sy,color:'#fef3c7',fixedToCamera:true});
  }
  if (template==='top-down') {
    const level1=scene;
    const level2=createScene('Misty Bend',{backdrop:'vale',background:'#1b2c31',width:1600*sx,height:900*sy,gravity:0});
    const level3=createScene('Shadowed Weir',{backdrop:'vale',background:'#1d1930',width:1600*sx,height:900*sy,gravity:0});
    project.scenes.push(level2,level3);
    const victory=endScene('Beacon Awakened','All three stages cleared. Press Space to explore again.','vale');
    const defeat=endScene('Lanterns Dimmed','Reached Stage {Level} · Press Space to restart','vale');
    for(const act of defeat.events.at(-1)?.actions||[]) if(act.type==='setVariable' && act.variable==='Level') act.value=1;
    for(const end of [victory,defeat]){
      end.events.at(-1).actions=[
        {type:'setVariable',variable:'Score',value:0},
        {type:'setVariable',variable:'Health',value:3},
        {type:'setVariable',variable:'Level',value:1},
        {type:'changeScene',sceneId:level1.id}
      ];
    }
    project.variables={Score:0,Health:3,Level:1};

    const buildValeLevel=({s,targetCount,scoutSpeed,nextScene,nextLevel,boulders,lanterns,enemies,hintText,shadeColor,shadeOpacity})=>{
      s.backdrop='vale';
      s.width=1600*sx;
      s.height=900*sy;
      if(shadeColor && shadeOpacity>0){
        object(s,'Atmosphere tint','rectangle',800,450,1600,900,{color:shadeColor,opacity:shadeOpacity,zIndex:-100});
      }
      const addSprite=(name,texture,tag,x,y,w,h,body='none',props={})=>
        object(s,name,'sprite',x,y,w,h,{texture,tag,body,...props});

      // Aligned riverbanks leave a 130px bridge opening (y: 460..590) matching the vale.png wooden bridge
      addWall(s,'Riverbank North',755,230,64,460);
      addWall(s,'Riverbank South',755,745,64,310);
      addWall(s,'Forest North',800,42,1600,84);
      addWall(s,'Forest South',800,858,1600,84);

      for(let i=0;i<boulders.length;i++){
        const [bx,by,bw,bh]=boulders[i];
        addSprite('Mossy boulder '+(i+1),'boulder','wall',bx,by,bw,bh,'static');
      }
      for(let i=0;i<lanterns.length;i++){
        const [lx,ly]=lanterns[i];
        addSprite('Lost lantern '+(i+1),'lantern','lantern',lx,ly,38,43,'sensor');
      }
      addSprite('Willow beacon','beacon','beacon',1340,390,68,88,'sensor');
      object(s,'Beacon aura','emitter',1340,375,72,72,{
        particles:{rate:8,lifetime:1400,speed:26,direction:-90,spread:120,gravity:-10,tint:'#85f2cc',scale:0.9,opacity:0.75,areaWidth:44,areaHeight:40,maxParticles:18,playing:true}
      });

      addSprite('Willow scout','hero','player',255,524,40,56,{type:'dynamic',worldBounds:true,gravity:false},{animationId:idleAnim.id});
      for(const enemy of enemies){
        addSprite(enemy.name,enemy.texture||'slime','enemy',enemy.x,enemy.y,enemy.w||48,enemy.h||34,
          {type:'dynamic',gravity:false,bounce:1,worldBounds:true},
          {velocityX:(enemy.vx||0)*sx,velocityY:(enemy.vy||0)*sy});
      }

      // WASD + Arrow keys movement + idle/walk animation & facing
      event(s,'Stop horizontal movement',{type:'frame'},[action('velocityX','player',0)]);
      event(s,'Stop vertical movement',{type:'frame'},[action('velocityY','player',0)]);
      event(s,'Scout idle animation',{type:'frame'},[{type:'playAnimation',target:'player',animationId:idleAnim.id}],[
        {type:'keyHeld',key:'LEFT',negate:true},{type:'keyHeld',key:'RIGHT',negate:true},
        {type:'keyHeld',key:'UP',negate:true},{type:'keyHeld',key:'DOWN',negate:true},
        {type:'keyHeld',key:'A',negate:true},{type:'keyHeld',key:'D',negate:true},
        {type:'keyHeld',key:'W',negate:true},{type:'keyHeld',key:'S',negate:true}
      ]);
      for(const [keys,axis,sign,flip] of [
        [['LEFT','A'],'velocityX',-1,true],
        [['RIGHT','D'],'velocityX',1,false],
        [['UP','W'],'velocityY',-1,null],
        [['DOWN','S'],'velocityY',1,null]
      ]){
        for(const key of keys){
          const acts=[action(axis,'player',sign*scoutSpeed),{type:'playAnimation',target:'player',animationId:walkAnim.id}];
          if(flip!==null)acts.push({type:'flip',target:'player',flipX:flip});
          event(s,'Move '+key.toLowerCase(),{type:'keyHeld',key},acts);
        }
      }

      event(s,'Follow the scout',{type:'start'},[{type:'follow',target:'player'}]);
      event(s,'Recover lantern',{type:'overlap',a:'player',b:'lantern'},[
        {type:'addVariable',variable:'Score',value:1},
        {type:'destroy',target:'$other'}
      ]);
      const goalPrompt=object(s,'Objective hint','text',640,676,680,40,{text:hintText,fontSize:18*sy,color:'#d8f3e8',fixedToCamera:true});
      event(s,'Beacon needs lanterns',{type:'overlap',a:'player',b:'beacon'},[
        {type:'setText',target:goalPrompt.id,text:'Gather all '+targetCount+' lanterns first! ('+targetCount+' needed)'}
      ],[{type:'variableLess',variable:'Score',value:targetCount}]);

      const advanceActions=nextLevel
        ? [{type:'setVariable',variable:'Score',value:0},{type:'setVariable',variable:'Level',value:nextLevel},{type:'changeScene',sceneId:nextScene.id}]
        : [{type:'changeScene',sceneId:nextScene.id}];
      event(s,'Light the beacon',{type:'overlap',a:'player',b:'beacon'},advanceActions,[{type:'variableGreater',variable:'Score',value:targetCount-1}]);

      event(s,'Enemy strike',{type:'overlap',a:'player',b:'enemy'},[
        {type:'addVariable',variable:'Health',value:-1},
        {type:'cameraShake',duration:180,intensity:0.008},
        {type:'setPosition',target:'player',x:255*sx,y:524*sy}
      ]);
      event(s,'Out of lanterns (defeat)',{type:'frame'},[{type:'changeScene',sceneId:defeat.id}],[{type:'variableLess',variable:'Health',value:1}]);

      object(s,'Stage display','text',108,52,180,44,{text:'STAGE  {Level} / 3',fontSize:20*sy,color:'#a7f3d0',fixedToCamera:true});
      object(s,'Lantern count','text',640,52,280,44,{text:'LANTERNS  {Score} / '+targetCount,fontSize:22*sy,color:'#fff3d5',fixedToCamera:true});
      object(s,'Health display','text',1170,52,160,44,{text:'HP  {Health}',fontSize:20*sy,color:'#fda4af',fixedToCamera:true});
    };

    function addWall(targetScene,name,x,y,w,h){
      object(targetScene,name,'rectangle',x,y,w,h,{visible:false,body:'static',tag:'wall'});
    }

    // Stage 1: Willow Crossing (introduces bridge crossing + 1 slow east-bank patroller)
    buildValeLevel({
      s:level1,
      targetCount:3,
      nextLevel:2,
      nextScene:level2,
      scoutSpeed:285*sx,
      hintText:'Stage 1 · Cross the bridge, avoid Bramble slime, light the shrine',
      boulders:[[505,405,76,44],[920,655,110,58],[1195,270,86,54],[360,700,78,45]],
      lanterns:[[390,524],[565,285],[1055,524]],
      enemies:[
        {name:'East bank slime',texture:'slime',x:1090,y:585,vx:0,vy:150}
      ]
    });

    // Stage 2: Misty Bend (4 lanterns + 3 faster patrols guarding glade & bridge)
    buildValeLevel({
      s:level2,
      targetCount:4,
      nextLevel:3,
      nextScene:level3,
      scoutSpeed:300*sx,
      shadeColor:'#102a30',
      shadeOpacity:0.22,
      hintText:'Stage 2 · Misty Bend — 4 lanterns, faster patrols guarding the bridge',
      boulders:[[485,375,82,48],[475,650,92,52],[960,365,86,50],[975,650,98,54],[1225,575,84,48]],
      lanterns:[[385,295],[585,524],[1060,260],[1120,695]],
      enemies:[
        {name:'West prowler',texture:'slime',x:340,y:235,vx:190,vy:0},
        {name:'Bridge sentinel',texture:'slime',x:860,y:524,vx:0,vy:205},
        {name:'Mist wisp',texture:'drone',x:1120,y:310,w:46,h:38,vx:210,vy:130}
      ]
    });

    // Stage 3: Shadowed Weir (5 lanterns + 5 fast slimes & diagonal drones)
    buildValeLevel({
      s:level3,
      targetCount:5,
      nextLevel:null,
      nextScene:victory,
      scoutSpeed:315*sx,
      shadeColor:'#1a1233',
      shadeOpacity:0.32,
      hintText:'Stage 3 · Shadowed Weir — Gather all 5 lanterns to awaken the Vale',
      boulders:[[420,395,84,48],[535,645,94,54],[960,335,88,50],[975,630,96,54],[1165,450,86,48],[1340,615,82,46]],
      lanterns:[[355,265],[590,220],[560,745],[1045,250],[1210,730]],
      enemies:[
        {name:'West stalker',texture:'slime',x:645,y:524,vx:0,vy:245},
        {name:'West wisp',texture:'drone',x:320,y:225,w:46,h:38,vx:230,vy:150},
        {name:'Bridge keeper',texture:'slime',x:855,y:524,vx:0,vy:260},
        {name:'Shrine guard',texture:'slime',x:1260,y:260,vx:270,vy:0},
        {name:'Shadow wisp',texture:'drone',x:1120,y:710,w:46,h:38,vx:280,vy:-175}
      ]
    });
  }
}
