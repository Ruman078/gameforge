// Original pixel artwork. Run with Node to rebuild the bundled game textures.
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const directory = fileURLToPath(new URL('../client/public/art/', import.meta.url));
let seed = 4731;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function color(hex) { const number = parseInt(hex.replace('#', ''), 16); return [number >> 16, number >> 8 & 255, number & 255, 255]; }
function chunk(type, data) {
  const bytes = Buffer.concat([Buffer.from(type), data]);
  const size = Buffer.alloc(4), crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(bytes));
  return Buffer.concat([size, bytes, crc]);
}
class Pixels {
  constructor(w, h) { this.w = w; this.h = h; this.data = Buffer.alloc(w * h * 4); }
  put(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.data.set(typeof c === 'string' ? color(c) : c, (y * this.w + x) * 4);
  }
  rect(x, y, w, h, c) { const a = color(c); for (let j=0;j<h;j++) for(let i=0;i<w;i++) this.put(x+i,y+j,a); }
  ellipse(x, y, rx, ry, c) { const a = color(c); for(let j=-ry;j<=ry;j++) for(let i=-rx;i<=rx;i++) if(i*i/(rx*rx)+j*j/(ry*ry)<=1) this.put(x+i,y+j,a); }
  poly(points,c) {
    const min = Math.max(0,Math.min(...points.map(p=>p[1]))), max=Math.min(this.h-1,Math.max(...points.map(p=>p[1])));
    for(let y=min;y<=max;y++) {
      let xs=[]; for(let i=0;i<points.length;i++) { const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length]; if((ay<=y&&by>y)||(by<=y&&ay>y)) xs.push(ax+(y-ay)*(bx-ax)/(by-ay)); }
      xs.sort((a,b)=>a-b); for(let i=0;i+1<xs.length;i+=2) this.rect(Math.ceil(xs[i]),y,Math.floor(xs[i+1])-Math.ceil(xs[i])+1,1,c);
    }
  }
  save(name) {
    const head=Buffer.alloc(13);head.writeUInt32BE(this.w);head.writeUInt32BE(this.h,4);head[8]=8;head[9]=6;
    const rows=Buffer.alloc((this.w*4+1)*this.h);
    for(let y=0;y<this.h;y++) this.data.copy(rows,y*(this.w*4+1)+1,y*this.w*4,(y+1)*this.w*4);
    fs.writeFileSync(path.join(directory,name+'.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]));
  }
}
function sprite(name, rows, palette) {
  const image=new Pixels(Math.max(...rows.map(r=>r.length)),rows.length);
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{if(palette[ch])image.put(x,y,palette[ch])}));image.save(name);
}
fs.mkdirSync(directory,{recursive:true});
sprite('hero',[
 '       ddddd    ','      dgggggd   ','    ddgllggggd  ','   dglllllggggd ','  dgllllllggggd ','  dgllldddddggd ','   dgddfffffgd  ','   ddffbfbffdd  ','    dfffffffbd  ','     drrooord   ','  ddrroooorrd   ','drrrooddgggdd   ','drooddgglgggd   ',' dd dffglgggdd  ','    dffddddffbd ','     dbbbbdfffd ','     ddbbddddd  ','    dbbbbdbbbd  ','    dbbbddbbbd  ','   ddkkkd dkkkd ','   dkkkkd dkkkd ','   ddddd  ddddd '
],{d:'20233a',g:'278d84',l:'77e2b0',f:'ffd294',b:'a26856',r:'ad4465',o:'ff9667',k:'3b3b55'});
sprite('coin',[
 '    dddd    ','  ddoooodd  ',' dooyyyyood ',' doywyyoood ','doywwyoooyod','doywwyooyyod','doywwyooyyod','doywwyooyyod','doywyoooyyod',' doyyoooyod ',' dooyyyyood ','  ddoooodd  ','    dddd    '
],{d:'835035',o:'ed9a3e',y:'ffdb70',w:'fff4ba'});
sprite('slime',[
 '      dddd      ','   dddhhhhddd   ','  dhhhlllhhhhdd ',' dhhllllhhhhhhhd','dhhllhhhhhddhhhd','dhhhddhhhhwdhhhd','dhhhwdhhhhddhhhd','dhhhddhhhshhhhhd',' dshhhhdhhhhhssd',' dssshhhhhhssssd','  dsssssssssssd ','  dddddddddddd  '
],{d:'302945',h:'a261bf',l:'e1a0d5',w:'f7dfcf',s:'764782'});
sprite('ship',[
 '        l        ','       lwl       ','       lml       ','      lmmlm      ','      lwwml      ','     lwwwwml     ','    lmlddlmml    ','    lmlddlmml    ','   lmldbbdlmml   ',' lllmldbbdlmmlll ','lmmmmmlddlmmmmmml','lmmlmmmllmmmmlmml','lmlllmmoommmllmml','ll  llooooll   ll','      off o      ','      offo       ','       oo        '
],{l:'385177',w:'f3eedd',m:'91bdd3',d:'243957',b:'47d7e2',o:'ee8a6b',f:'ffce80'});
sprite('drone',[' d          d ','  ddd    ddd  ','  dppddddppd  ',' dppplllppppd ','dppplwwwlppppd','dpppldwdlppppd',' ddpplllpppdd ','   dpddddpd   ','   od    do   '],{d:'312c51',p:'bc739c',l:'e5998c',w:'ffe6b1',o:'fcbd76'});
sprite('beam',[' c ','cwc','cwc','cwc','cwc',' c '],{c:'65e5e1',w:'fff4d9'});
function ground(name,sand=false) {
  const p=new Pixels(96,32),base=sand?'7a4944':'494152', shade=sand?'613c43':'383448', top=sand?'e9ad69':'57a781',lit=sand?'ffd38b':'92d6a6',moss=sand?'bd8259':'347d6e';
  p.rect(0,0,96,32,base);
  for(let row=0;row<5;row++) for(let x=-14;x<100;x+=12+Math.floor(random()*9)){
    const y=8+row*5+Math.floor(random()*2);p.rect(x+(row%2)*6,y,8+random()*8,1,shade); p.rect(x+(row%2)*6,y,2,3,shade);
  }
  for(let i=0;i<50;i++){const x=random()*96,y=6+random()*25;p.rect(x,y,2+random()*3,1,sand?'a56856':'715969');}
  for(let x=0;x<96;x+=3){const h=3+Math.floor(random()*4);p.rect(x,0,3,h+3,moss);p.rect(x,0,3,h,top);if(random()>.22)p.rect(x,0,3,2,lit);}
  p.save(name);
}
ground('ground');ground('platform');ground('sand',true);
const tree=new Pixels(30,54);
tree.rect(13,16,4,38,'624c60');tree.rect(15,16,2,38,'937366');
for(let j=0;j<4;j++){const w=6+j*3,y=1+j*7;tree.poly([[15,y],[15+w,y+16],[15+w-3,y+16],[15+w-2,y+19],[15-w,y+18]],'456b69');tree.poly([[15,y],[18,y+12],[11,y+12],[12,y+15],[15-w,y+16]],'739787');}
tree.save('tree');
const portal=new Pixels(30,46);
portal.rect(14,0,2,43,'654955');portal.rect(15,1,1,41,'e8bf8f');portal.poly([[16,2],[29,2],[25,6],[29,10],[16,10]],'79d8bb');portal.rect(16,2,12,2,'ccf0bc');portal.rect(11,42,8,2,'9e8090');portal.rect(8,44,13,2,'5d5368');portal.save('portal');
const cactus=new Pixels(20,28);
cactus.rect(9,1,6,27,'385b56');cactus.rect(10,0,3,26,'589078');cactus.rect(3,10,3,10,'467667');cactus.rect(5,17,6,4,'467667');cactus.rect(14,13,4,3,'3b655c');cactus.rect(17,7,3,8,'50836b');cactus.save('cactus');
function gradient(image, stops) {
  for(let y=0;y<image.h;y++){const n=y/(image.h-1)*(stops.length-1),a=color(stops[Math.floor(n)]),b=color(stops[Math.ceil(n)]); const c=a.slice(0,3).map((v,i)=>Math.round(v+(b[i]-v)*(n%1)).toString(16).padStart(2,'0')).join('');image.rect(0,y,image.w,1,c);}
}
const space=new Pixels(384,216);
gradient(space,['191d41','302653','57406f','805775']);
for(let i=0;i<175;i++){const x=Math.floor(random()*384),y=Math.floor(random()*210),v=random();space.rect(x,y,v>.91?2:1,1,v>.6?'c0aecb':'7c749d');if(v>.975){space.rect(x,y-1,1,3,'dfd6d4');space.rect(x-1,y,3,1,'dfd6d4');}}
space.ellipse(277,63,44,44,'806592');space.ellipse(271,60,41,40,'a17ca5');
for(const [x,y,rx,ry,c] of [[259,45,8,5,'b48cad'],[287,65,11,6,'8e6a96'],[269,76,6,3,'9b749e'],[280,38,5,3,'ba92ad'],[248,64,5,3,'ac80a4']])space.ellipse(x,y,rx,ry,c);
for(let x=194;x<358;x++) {const t=(x-277)/84,front=63-25*t+8*Math.sqrt(Math.max(0,1-t*t));for(let i=0;i<4;i++)space.put(x,front+i,i<2?'cb9aa8':'a77f9b');}
space.save('orbit');
const desert=new Pixels(384,216);gradient(desert,['794d75','c1787e','efa17d','ffd29c']);
desert.ellipse(270,71,35,35,'ffdf9b');
for(let y=78;y<105;y+=6)desert.rect(230,y,81,2,'f9b98c');
for(let i=0;i<12;i++){let x=random()*380,y=10+random()*62;desert.rect(x,y,5+random()*23,1,'de9e9a');}
for(let i=0;i<3;i++) {
  let pts=[[0,216]];const base=116+i*18,colors=['bd8386','a76c77','855669'];for(let x=-3;x<=391;x+=3){const y=base+Math.sin(x/(32+8*i)+i*2.4)*(8+i*2)+Math.sin(x/(14+i*3))*(3+i);pts.push([x,Math.floor(y)]);}
  pts.push([390,216]);desert.poly(pts,colors[i]);
}
for(const [x,y,w,h] of [[38,107,18,30],[61,97,10,39],[325,127,21,21],[301,118,9,27]]){desert.rect(x,y,w,h,'956978');desert.rect(x+2,y-3,w-4,3,'976c7c');desert.rect(x+w-4,y,4,h,'805967');desert.rect(x,y+7,w-3,1,'b2878a');}
desert.save('ember');

// Lantern Vale tiles use a fixed palette and seed so the world is reproducible.
const forest=new Pixels(480,270);
forest.rect(0,0,480,270,'315855');
for(let i=0;i<230;i++){const x=random()*480,y=random()*270;forest.ellipse(x,y,6+Math.floor(random()*10),2+Math.floor(random()*4),random()>.5?'345d55':'2e5553');}
function pathLine(p,points,r,c){
  for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1],[bx,by]=points[i],steps=Math.max(Math.abs(ax-bx),Math.abs(ay-by));
    for(let j=0;j<=steps;j++)p.ellipse(Math.round(ax+(bx-ax)*j/steps),Math.round(ay+(by-ay)*j/steps),r,r-2,c);
  }
}
const way=[[0,176],[53,176],[80,157],[145,156],[179,169],[235,158],[267,157],[295,143],[331,143],[377,119],[431,119],[480,109]];
pathLine(forest,way,16,'436853');pathLine(forest,way,13,'749374');pathLine(forest,way,11,'94a17b');pathLine(forest,way,8,'a4a882');
const riverX=y=>Math.round(228+Math.sin(y/35)*4+Math.sin(y/16)*2);
for(let y=0;y<270;y++){
  const x=riverX(y);forest.rect(x-20,y,40,1,'91a681');forest.rect(x-17,y,35,1,'4f8782');forest.rect(x-15,y,31,1,'376b76');forest.rect(x-10,y,21,1,'335f70');
}
for(let i=0;i<380;i++){const y=random()*270,x=riverX(y)-14+random()*28;forest.rect(x,y,1+Math.floor(random()*5),1,random()>.65?'679796':'497c84');}
for(let i=0;i<1250;i++){const x=Math.floor(random()*480),y=Math.floor(random()*270);
  if(Math.abs(x-riverX(y))<22)continue;
  const idx=(y*480+x)*4,red=forest.data[idx];if(red>95){if(random()>.55)forest.rect(x,y,1+random()*2,1,'89977b');continue;}
  forest.rect(x,y,2,1,'507765');if(random()>.4)forest.rect(x+1,y-1,1,1,'648b6c');
  if(random()>.97){forest.rect(x,y-2,2,2,'b98b8c');forest.put(x+1,y-2,'edbea2');}
}
// Footbridge has two raised rails and weathered individual planks.
forest.rect(202,150,50,18,'3d4d50');forest.rect(202,149,50,17,'9c896e');
for(let x=204;x<251;x+=4){forest.rect(x,149,1,17,'706e63');forest.rect(x+1,150,1,15,'b1a286');}
for(const y of [148,164]){forest.rect(200,y,53,2,'b49f7c');for(const x of [200,212,238,252]){forest.rect(x,y-2,2,5,'6b6257');forest.rect(x,y-3,2,2,'c1ad87');}}
function canopy(p,x,y,size){
  const scale=size/18, ellipse=(dx,dy,rx,ry,c)=>p.ellipse(Math.round(x+dx*scale),Math.round(y+dy*scale),Math.max(1,Math.round(rx*scale)),Math.max(1,Math.round(ry*scale)),c);
  ellipse(2,9,16,6,'264a48');p.rect(x-2,y+2,4,9,'5a594d');
  const clusters=[[-7,2,9,7],[5,2,10,8],[-5,-6,8,8],[5,-7,8,7],[0,-12,7,6]];
  for(const [a,b,rx,ry] of clusters)ellipse(a,b+1,rx,ry,'223f44');
  for(const [a,b,rx,ry] of clusters)ellipse(a,b-1,rx-1,ry-1,'355e55');
  for(const [a,b,rx,ry] of clusters)ellipse(a-2,b-3,rx-3,ry-3,'49765f');
  for(let i=0;i<8;i++)ellipse(-7+random()*11,-13+random()*11,2,1,'679473');
}
for(let row=0;row<6;row++){for(let x=-10;x<500;x+=13+random()*12){
  const y=row*9+random()*8-5;if(Math.abs(x-riverX(y))<24)continue;
  if(row>2 && ((x>68&&x<186)||(x>280&&x<404)))continue;canopy(forest,x,y,13+random()*9);
}}
for(let row=0;row<5;row++){for(let x=-9;x<500;x+=14+random()*10){
  const y=235+row*11+random()*9;if(Math.abs(x-riverX(y))<24)continue;
  if(row===0&&x>60&&x<310&&random()<.7)continue;canopy(forest,x,y,15+random()*7);
}}
for(const [cx,cy] of [[36,98],[114,97],[159,204],[287,64],[370,194],[444,67]])for(let j=0;j<5;j++)canopy(forest,cx+(j%3)*11+random()*4,cy+Math.floor(j/3)*10,12+random()*6);
forest.save('vale');
sprite('lantern',['    ddd    ','   d  dd   ','   d   d   ','  dlllldd  ','   dwwdd   ','  dyywyyd  ','  dywwwyd  ','  dywwwyd  ','  doyyood  ','   doood   ','  dllllld  ','   ddddd   '],{d:'493e45',l:'bb8966',o:'e89c55',y:'ffd16d',w:'fff3b5'});
sprite('boulder',['       ddddd       ','    dddlllssdd     ','  ddlllwwllsssdd   ',' dlllwwwwllssssd   ','dllllwwllllsssssdd ','dlllwllldsssssssddd','dlllllldsssssdddbbd',' ddsssdssdddbbbbbd ','   ddddddbbbbbddd  '],{d:'394f51',l:'88a493',s:'66827c',b:'4a6564',w:'b3bea1'});
const beacon=new Pixels(31,41);
beacon.ellipse(15,34,14,6,'263f47');beacon.rect(3,31,25,5,'617e78');beacon.rect(5,29,21,3,'a1ae8d');
beacon.rect(9,13,13,18,'7f9587');beacon.rect(11,13,3,18,'a7ae92');beacon.rect(18,13,3,18,'536f6d');
beacon.rect(6,12,19,3,'bdc0a0');beacon.rect(8,15,15,2,'6c897c');
beacon.poly([[15,0],[21,7],[19,12],[11,12],[9,8]],'e7a454');beacon.poly([[15,1],[18,7],[16,11],[12,10],[12,7]],'ffde80');beacon.rect(14,5,2,4,'fff4b3');beacon.save('beacon');
