// Templates only produce ordinary editable data. They have no private runtime hooks.
export function populateTemplate(project, template, factory) {
  const {createScene,createObject,createEvent}=factory;
  const sx=project.width/1280, sy=project.height/720;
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
  function jump(){for(const key of ['SPACE','UP'])event(scene,'Jump · '+key,{type:'keyDown',key},[action('jump','player',650*sy)],[{type:'grounded',target:'player'}]);}
  project.variables={Score:0,Health:3};
  if (template==='platformer') {
    scene.backdrop='hollow';
    const victory=endScene('Hollow Cleared','Coins: {Score}   ·   Press Space to play again','hollow');
    const defeat=endScene('Journey Over','Press Space to return to the forest','hollow');
    for(const [index,x,y,w,h] of [[1,158,617,316,206],[2,498,648,348,144],[3,855,628,340,184],[4,1160,612,240,216]])sprite('Forest floor '+index,'ground','ground',x,y,w,h,'static');
    for(const [index,x,y,w] of [[1,374,449,145],[2,574,391,164],[3,809,426,177],[4,995,365,137]]) sprite('Moss shelf '+index,'platform','platform',x,y,w,38,'static');
    sprite('Trail pine','tree','scenery',235,464,63,105);sprite('Hill pine','tree','scenery',1086,456,54,102);
    sprite('Wayfarer','hero','player',112,479,42,58,{type:'dynamic',worldBounds:true});
    for(const [i,x,y] of [[1,245,466],[2,374,398],[3,572,330],[4,809,374],[5,997,312],[6,1117,449]])sprite('Sun coin '+i,'coin','coin',x,y,27,32,'sensor');
    sprite('Bramble slime','slime','enemy',738,518,52,35,'sensor');
    sprite('Summit flag','portal','exit',1196,457,50,94,'sensor');
    move('X','LEFT','RIGHT',315*sx);jump();
    for(const [key,sign] of [['A',-1],['D',1]])event(scene,'Walk '+key,{type:'keyHeld',key},[action('velocityX','player',sign*315*sx)]);
    event(scene,'Collect a sun coin',{type:'overlap',a:'player',b:'coin'},[{type:'addVariable',variable:'Score',value:1},{type:'destroy',target:'$other'}]);
    event(scene,'Touch bramble slime',{type:'overlap',a:'player',b:'enemy'},[{type:'addVariable',variable:'Health',value:-1},{type:'setPosition',target:'player',x:112*sx,y:479*sy}]);
    event(scene,'No health remaining',{type:'frame'},[{type:'changeScene',sceneId:defeat.id}],[{type:'variableLess',variable:'Health',value:1}]);
    event(scene,'Reach the flag',{type:'overlap',a:'player',b:'exit'},[{type:'changeScene',sceneId:victory.id}]);
    bind('Score display','COINS  {Score}',103,52,21);
  }
  if (template==='arcade') {
    scene.backdrop='orbit';const defeat=endScene('Signal Lost','Score: {Score}   ·   Press Space to relaunch','orbit');
    sprite('Starfighter','ship','player',640,606,65,72,{type:'dynamic',worldBounds:true,gravity:false});
    for (let row=0;row<2;row++)for(let i=0;i<6;i++)sprite('Drone '+(row*6+i+1),'drone','drone',288+i*138,138+row*93,54,43,{type:'dynamic',gravity:false}, {velocityY:25*sy});
    move('X','LEFT','RIGHT',440*sx);
    const drone={type:'sprite',name:'Incoming drone',tag:'drone',texture:'drone',width:54*sx,height:43*sy,body:{type:'dynamic',gravity:false},velocityY:72*sy};
    event(scene,'Reinforcements',{type:'timer',seconds:1.8},[{type:'spawn',randomX:true,y:15*sy,object:drone}]);
    event(scene,'Fire pulse',{type:'keyDown',key:'SPACE'},[{type:'spawn',target:'player',offsetY:-53*sy,object:{type:'sprite',name:'Pulse',tag:'beam',texture:'beam',width:10*sx,height:30*sy,body:{type:'dynamic',gravity:false},velocityY:-620*sy}}]);
    event(scene,'Strike drone',{type:'overlap',a:'beam',b:'drone'},[{type:'destroy',target:'$self'},{type:'destroy',target:'$other'},{type:'addVariable',variable:'Score',value:10}]);
    event(scene,'Hull damage',{type:'overlap',a:'player',b:'drone'},[{type:'destroy',target:'$other'},{type:'addVariable',variable:'Health',value:-1}]);
    event(scene,'Lose signal',{type:'frame'},[{type:'changeScene',sceneId:defeat.id}],[{type:'variableLess',variable:'Health',value:1}]);
    bind('Score display','SCORE  {Score}',110,54);bind('Hull display','HULL  {Health}',1160,54);
  }
  if (template==='runner') {
    scene.backdrop='ember';const defeat=endScene('Trail’s End','Distance: {Score}   ·   Press Space to retry','ember');
    sprite('Desert floor','sand','ground',640,645,1280,150,'static');
    sprite('Desert runner','hero','player',210,536,44,60,{type:'dynamic',worldBounds:true});
    for(const [i,x] of [[1,658],[2,1074]])sprite('Trail cactus '+i,'cactus','cactus',x,542,42,56,{type:'dynamic',gravity:false,sensor:true},{velocityX:-225*sx});
    jump();project.variables.Pace=225*sx;
    event(scene,'Distance travelled',{type:'timer',seconds:1},[{type:'addVariable',variable:'Score',value:1},{type:'addVariable',variable:'Pace',value:3*sx}]);
    event(scene,'Spawn cactus',{type:'timer',seconds:2.15},[{type:'spawn',x:1310*sx,y:542*sy,object:{type:'sprite',name:'Cactus',tag:'cactus',texture:'cactus',width:42*sx,height:56*sy,body:{type:'dynamic',gravity:false,sensor:true}}}]);
    event(scene,'Set trail speed',{type:'frame'},[{type:'velocityX',target:'cactus',variableValue:'Pace',factor:-1}]);
    event(scene,'Hit cactus',{type:'overlap',a:'player',b:'cactus'},[{type:'changeScene',sceneId:defeat.id}]);
    bind('Distance display','DISTANCE  {Score}',145,54);
  }
  if (template==='top-down') {
    scene.backdrop='vale';scene.width=1600*sx;scene.height=900*sy;
    const end=endScene('Beacon Awakened','All three lanterns shine. Press Space to explore again.','vale');
    project.variables={Score:0};
    sprite('Willow scout','hero','player',255,524,40,56,{type:'dynamic',worldBounds:true,gravity:false});
    for(const [i,x,y] of [[1,390,524],[2,601,336],[3,1006,474]])sprite('Lost lantern '+i,'lantern','lantern',x,y,38,43,'sensor');
    for(const [i,x,y,w,h] of [[1,510,441,76,44],[2,893,607,118,62],[3,1197,349,86,54],[4,364,670,78,45]])sprite('Mossy boulder '+i,'boulder','wall',x,y,w,h,'static');
    for(const [i,x,y,w,h] of [[1,752,249,62,496],[2,752,727,62,353]])object(scene,'Riverbank '+i,'rectangle',x,y,w,h,{visible:false,body:'static',tag:'wall'});
    sprite('Willow beacon','beacon','beacon',1311,397,68,88,'sensor');
    move('X','LEFT','RIGHT',285*sx);move('Y','UP','DOWN',285*sy);
    event(scene,'Follow the scout',{type:'start'},[{type:'follow',target:'player'}]);
    event(scene,'Recover lantern',{type:'overlap',a:'player',b:'lantern'},[{type:'addVariable',variable:'Score',value:1},{type:'destroy',target:'$other'}]);
    event(scene,'Light the beacon',{type:'overlap',a:'player',b:'beacon'},[{type:'changeScene',sceneId:end.id}],[{type:'variableGreater',variable:'Score',value:2}]);
    bind('Lantern count','LANTERNS  {Score} / 3',164,54,22);
  }
}
