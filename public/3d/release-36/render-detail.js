import * as T from 'three';
/* Cheap visual detail, baked once into textures. No ray tracing or extra post-processing. */
const canvases=new Map();
const limit=24,pixelBudget=12_000_000;
function cached(key,w,h,paint){
 let canvas=canvases.get(key);
 if(canvas){canvases.delete(key);canvases.set(key,canvas);return canvas;}
 canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'),w,h);
 canvases.set(key,canvas);while(canvases.size>limit||[...canvases.values()].reduce((n,c)=>n+c.width*c.height,0)>pixelBudget)canvases.delete(canvases.keys().next().value);return canvas;
}
function makeTexture(c,kind,base,extra={}){
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=4;t.userData={kind,baseColor:base,photo:true,...extra};return t;
}
const xy=(g,x,y,r,stops)=>{
 const grad=g.createRadialGradient(x-r*.16,y-r*.22,r*.04,x,y,r);
 for(const [a,b] of stops)grad.addColorStop(a,b);
 g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
};
function line(g,x1,y1,x2,y2,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();}
function dot(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
export function speakerFace(kind,w,h,drivers,look={}){
 const p={id:'generic',face:'#292e30',cone:'#5a6468',coneDark:'#30383b',rim:'#777e80',dust:'#22282a',accent:'#afb9ba',tweeter:'dome',conePattern:'smooth',port:'none',...look};
 const key='driver:'+kind+':'+p.id+':'+w.toFixed(3)+':'+h.toFixed(3)+':'+JSON.stringify(drivers);
 const W=Math.min(384,Math.max(160,Math.floor(1536*w/h))),H=Math.min(1400,Math.max(128,Math.round(W*h/w)));
 const canvas=cached(key,W,H,(g,w0,h0)=>{
 const grad=g.createLinearGradient(0,0,w0,h0);grad.addColorStop(0,p.face);grad.addColorStop(.4,p.face);grad.addColorStop(1,p.face);g.fillStyle=grad;g.fillRect(0,0,w0,h0);
 const shade=g.createLinearGradient(0,0,w0,h0);shade.addColorStop(0,'#ffffff15');shade.addColorStop(.55,'#ffffff02');shade.addColorStop(1,'#00000026');g.fillStyle=shade;g.fillRect(0,0,w0,h0);
 if(p.wood&&p.id==='Focal Shape'){for(let i=0;i<60;i++){let y=i*h0/60;g.strokeStyle=i%3?'#1e120a16':'#ecd2b62c';g.lineWidth=.8;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w0*.25,y+3,w0*.7,y-3,w0,y+.5);g.stroke();}}
 g.strokeStyle='#ffffff0a';g.lineWidth=2;g.strokeRect(4,4,w0-8,h0-8);
 let seed=3391;for(let i=0;i<1200;i++){seed=Math.imul(seed,1664525)+1013904223|0;const px=(seed>>>0)%w0;seed=Math.imul(seed,1664525)+1013904223|0;const py=(seed>>>0)%h0;g.fillStyle=i%2?'#ffffff08':'#0000000b';g.fillRect(px,py,1,1);}
 const isCoax=p.tweeter==='coax';
 for(const [dy,r0,type,dx=0] of drivers){
  const x=w0*(.5+dx/w),y=h0*(.5-dy/h),r=Math.max(2,r0*w0/w);
  if(type==='tweeter'&&!isCoax){
   const style=p.tweeter;
   if(style==='ribbon'){
    const rw=r*2.7,rh=r*2.0;g.fillStyle='#151a1d';g.beginPath();g.roundRect(x-rw,y-rh,rw*2,rh*2,r*.46);g.fill();
    g.fillStyle='#737c80';g.beginPath();g.roundRect(x-rw*.68,y-rh*.59,rw*1.36,rh*1.18,r*.16);g.fill();
    g.fillStyle='#c1a661';g.fillRect(x-rw*.46,y-rh*.49,rw*.92,rh*.98);
    for(let i=0;i<15;i++)line(g,x-rw*.44+i*rw*.063,y-rh*.47,x-rw*.44+i*rw*.063,y+rh*.47,i%2?'#594b37':'#e5bf74',Math.max(.7,r*.08));
    continue;
   }
   if(style==='horn'||style==='flare'){
    const wide=Math.min(w0*.44,r*(style==='horn'?4.15:4.7)),high=Math.min(h0*.18,r*(style==='horn'?3.25:2.9)),col=g.createRadialGradient(x,y,r*.2,x,y,wide);col.addColorStop(0,'#0e1114');col.addColorStop(.55,'#242a2d');col.addColorStop(.83,'#454a4d');col.addColorStop(1,'#16191b');
    g.fillStyle=col;g.beginPath();
    if(style==='horn'){g.roundRect(x-wide,y-high,wide*2,high*2,r*.42);}
    else {g.moveTo(x-wide,y-high*.67);g.quadraticCurveTo(x,y-high*1.48,x+wide,y-high*.67);g.quadraticCurveTo(x+wide*.68,y,x+wide,y+high*.67);g.quadraticCurveTo(x,y+high*1.38,x-wide,y+high*.67);g.quadraticCurveTo(x-wide*.68,y,x-wide,y-high*.67);g.closePath();}
    g.fill();g.strokeStyle='#737e7e33';g.lineWidth=Math.max(.7,r*.06);g.stroke();
   }else if(['deep-waveguide','oval-waveguide','waveguide'].includes(style)){
    const ax=Math.min(w0*.43,r*(style==='deep-waveguide'?4.4:3.75)),ay=Math.min(h0*.18,r*(style==='waveguide'?2.9:2.35)),wave=g.createRadialGradient(x,y,r*.25,x,y,ax);
    wave.addColorStop(0,'#101415');wave.addColorStop(.45,'#20272a');wave.addColorStop(.78,p.face);wave.addColorStop(1,p.face);
    g.fillStyle=wave;g.beginPath();g.ellipse(x,y,ax,ay,0,0,Math.PI*2);g.fill();
   }
   xy(g,x,y,r*1.10,[[0,'#151c1e'],[.85,'#2d3536'],[1,p.rim]]);
   xy(g,x,y,r*.70,[[0,style==='metal-dome'||style==='inverted'?'#d8dcdb':'#778181'],[.60,'#4c5659'],[1,'#20262a']]);
   if(style==='inverted')xy(g,x,y,r*.48,[[0,'#252c30'],[.7,'#a9b0b0'],[1,'#c6cbcb']]);
   continue;
  }
  if(type==='tweeter'&&isCoax){
   xy(g,x,y,r*1.28,[[0,'#7f8a89'],[.52,'#b1b8b2'],[.8,'#525e5b'],[1,'#303b39']]);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;line(g,x+Math.cos(a)*r*.38,y+Math.sin(a)*r*.38,x+Math.cos(a)*r*1.08,y+Math.sin(a)*r*1.08,'#d7e8e477',Math.max(.6,r*.07));}
   xy(g,x,y,r*.44,[[0,'#d4d7ce'],[.55,'#89908a'],[1,'#323c37']]);continue;
  }
  xy(g,x,y,r*1.08,[[0,'#111719'],[.82,'#15191b'],[.95,p.rim],[1,'#232729']]);
  xy(g,x,y,r*.98,[[0,'#586367'],[.79,'#101618'],[.91,'#343b3c'],[1,'#151b1c']]);
  xy(g,x,y,r*.81,[[0,p.coneDark],[.42,p.cone],[.69,p.cone],[1,p.coneDark]]);
  if(p.conePattern==='fiber'){
   g.save();g.beginPath();g.arc(x,y,r*.78,0,Math.PI*2);g.clip();let step=Math.max(2,r*.08);for(let z=-r*2;z<r*2;z+=step){line(g,x-r,y+z,x+r,y+z+r,'#d5e0dc14',.75);line(g,x-r,y+z,x+r,y+z-r,'#111b201e',.75);}g.restore();
  }else if(p.conePattern==='metal'||p.conePattern==='radial'){
   for(let i=0;i<30;i++){const a=i*Math.PI/15;line(g,x+Math.cos(a)*r*.29,y+Math.sin(a)*r*.29,x+Math.cos(a)*r*.77,y+Math.sin(a)*r*.77,i%3?'#dbe1dc18':'#0a111520',.7);}
  }else for(let i=0;i<6;i++){g.strokeStyle=i%2?'#e1e4dc10':'#070a0c12';g.lineWidth=.7;g.beginPath();g.arc(x,y,r*(.39+i*.060),0,Math.PI*2);g.stroke();}
  if(!isCoax||type==='woofer'&&drivers.length>2)xy(g,x,y,r*.28,[[0,p.cone],[.60,p.dust],[1,p.coneDark]]);
  if(p.id==='Yamaha')xy(g,x,y,r*.27,[[0,'#f1f3eb'],[.7,p.dust],[1,p.coneDark]]);
  if(!['Genelec','KEF','KEF LS50','KEF R'].includes(p.id))for(const a of [45,135,225,315]){const k=a*Math.PI/180,xx=x+Math.cos(k)*r*1.02,yy=y+Math.sin(k)*r*1.02;dot(g,xx,yy,Math.max(1.0,r*.025),p.rim);}
 }
 // Ports are decorative recesses, not openings of a computed acoustic system.
 if(p.port==='slot'||p.port==='double'){
  const yy=h0*.943;
  if(p.port==='slot'){const ww=w0*.60,hh=Math.max(4,h0*.036);g.fillStyle='#111414';g.beginPath();g.roundRect((w0-ww)*.5,yy-hh*.5,ww,hh,hh*.42);g.fill();line(g,(w0-ww)*.5+4,yy+hh*.45,(w0+ww)*.5-4,yy+hh*.45,'#ffffff22',1);}
  else for(const pos of [.20,.80])xy(g,w0*pos,yy,Math.min(w0*.105,h0*.035),[[0,'#0e1213'],[.72,'#15191a'],[1,'#737777']]);
 }else if(kind==='monitor')dot(g,w0*.5,h0*.94,Math.max(1.3,w0*.009),p.accent);
 });
 return makeTexture(canvas,'speaker-'+kind,p.face,{textureKey:key});
}
export function equipmentFace(kind){
 const canvas=cached('equipment:'+kind,512,128,(g,w,h)=>{
 g.fillStyle=kind==='silver'?'#899195':'#22282b';g.fillRect(0,0,w,h);
 const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#ffffff3c');grad.addColorStop(.15,'#ffffff06');grad.addColorStop(.64,'#00000006');grad.addColorStop(1,'#0000004b');g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.fillStyle='#10171b';g.fillRect(27,30,190,53);g.strokeStyle='#7c969933';g.strokeRect(27,30,190,53);
 for(let i=0;i<20;i++){g.fillStyle=i%3?'#5ea3ac':'#c3d5ab';const hh=4+((i*17)%20);g.fillRect(37+i*7,72-hh,4,hh);}
 for(let i=0;i<4;i++){const x=275+i*35;xy(g,x,61,12,[[0,'#7f8587'],[.6,'#42494b'],[.85,'#25282a'],[1,'#b3b4b1']]);line(g,x,52,x,57,'#e1e4dc',1.3);}
 xy(g,458,61,32,[[0,'#838b8d'],[.48,'#545d60'],[.84,'#32383a'],[.94,'#a5a9a7'],[1,'#222628']]);line(g,458,36,458,43,'#e5e5dc',2);
 for(const x of [18,494])for(const y of [12,116]){dot(g,x,y,2.8,'#555b5e');line(g,x-2,y,x+2,y,'#b2b6b3');}
 });
 return makeTexture(canvas,'equipment-'+kind,kind==='silver'?'#899195':'#24292c');
}
export function deskScreen(){
 const canvas=cached('screen',640,360,(g,w,h)=>{
 g.fillStyle='#172226';g.fillRect(0,0,w,h);g.fillStyle='#28343a';g.fillRect(0,0,w,29);
 for(let i=0;i<12;i++){g.fillStyle='#8ba3aa55';g.fillRect(10+i*43,9,27,6);}
 g.fillStyle='#101c20';g.fillRect(0,29,106,h-29);const colors=['#62938a','#747bbc','#a78c67','#507b9a','#ab7874','#75936e'];
 for(let i=0;i<7;i++){const y=53+i*35;g.fillStyle=i%2?'#344247':'#29373c';g.fillRect(5,y,93,26);g.fillStyle=colors[i%6];g.fillRect(8,y+5,7,17);g.fillStyle='#c0cbc777';g.fillRect(23,y+8,46,3);g.fillRect(23,y+15,28,2);
 for(let j=0;j<4;j++){if((i+j)%3===1)continue;const x=120+j*122+(i%3)*8,ww=88+(i+j)%4*7;g.fillStyle=colors[i%6];g.fillRect(x,y,ww,24);g.strokeStyle='#1b2a2b77';g.beginPath();g.moveTo(x+2,y+12);for(let k=0;k<ww;k+=3)g.lineTo(x+k,y+12+Math.sin(k*1.7+i)*Math.cos(k*.09+i)*7);g.stroke();}
 }
 for(let x=112;x<w;x+=31)line(g,x,30,x,h,'#cad7d517');line(g,342,36,342,h,'#f1cb7566',1.5);
 g.fillStyle='#111d20';g.fillRect(0,h-51,w,51);for(let i=0;i<14;i++){g.fillStyle='#5eafa3';g.fillRect(18+i*33,h-12-(i*11%21),6,4+(i*11%21));}
 });return makeTexture(canvas,'screen-daw','#263e45');
}
export function keyboardFace(){
 const canvas=cached('midi',768,256,(g,w,h)=>{
 g.fillStyle='#1c2426';g.fillRect(0,0,w,h);g.fillStyle='#0b1012';g.fillRect(0,0,w,76);
 for(let j=0;j<24;j++){const x=11+j*31;const grd=g.createLinearGradient(0,82,0,h);grd.addColorStop(0,'#d4d7d1');grd.addColorStop(.75,'#f2eee4');grd.addColorStop(1,'#c7c7bd');g.fillStyle=grd;g.fillRect(x,80,29,h-90);if([0,1,3,4,5].includes(j%7)){g.fillStyle='#252a2d';g.fillRect(x+21,80,17,100);g.fillStyle='#444b4c';g.fillRect(x+22,81,12,88);}}
 for(let i=0;i<9;i++){xy(g,31+i*35,39,12,[[0,'#555d5e'],[.8,'#252a2b'],[1,'#777c7e']]);line(g,31+i*35,30,31+i*35,34,'#e2e3dc',1.2);}
 for(let i=0;i<8;i++){g.fillStyle=i%3?'#3e5a56':'#a18358';g.fillRect(440+i*36,25,27,27);}
 });return makeTexture(canvas,'midi-keyboard','#303637');
}
export function surfaceTexture(source,kind,rX,rY){
 if(!source?.image||!source.userData.photo)return source;
 const key=['surface',kind,source.userData.baseColor,rX.toFixed(2),rY.toFixed(2)].join(':');
 const W=kind==='floor'?1024:768,H=kind==='floor'?1024:768;
 const canvas=cached(key,W,H,(g,w,h)=>{
  const im=source.image;const tileW=w/rX,tileH=h/rY;
  for(let iy=0;iy<Math.ceil(rY);iy++)for(let ix=0;ix<Math.ceil(rX);ix++)g.drawImage(im,ix*tileW,iy*tileH,tileW+.5,tileH+.5);
  // Edge occlusion and soft ambient bounce baked into a single albedo layer.
  // Broad subtle bands, not directional shadows; the real time light remains separate.
  for(const [sx,sy,ex,ey] of [[0,0,w*.075,0],[w,0,w*.925,0],[0,0,0,h*.09],[0,h,0,h*.89]]){
   const grad=g.createLinearGradient(sx,sy,ex,ey);grad.addColorStop(0,kind==='floor'?'#15151047':'#211f1a40');grad.addColorStop(.45,'#17171110');grad.addColorStop(1,'#00000000');g.fillStyle=grad;g.fillRect(0,0,w,h);
  }
  if(kind==='wall'){const light=g.createLinearGradient(0,0,0,h);light.addColorStop(0,'#ffffff0d');light.addColorStop(.42,'#ffffff05');light.addColorStop(1,'#18141013');g.fillStyle=light;g.fillRect(0,0,w,h);}
 });
 const t=makeTexture(canvas,source.userData.kind,source.userData.baseColor,{pbrRepeat:[rX,rY],surface:kind});source.dispose();return t;
}
// Rounded low-poly cuboid with flat broad surfaces and smoothed bevel normals.
export function beveledBox(w,h,d,maxRadius=Infinity,maxFraction=.11){
 const sizes=[w,h,d],r=Math.min(maxRadius,Math.min(w,h,d)*Math.max(.05,Math.min(.28,maxFraction)));
 const g=new T.BoxGeometry(w,h,d,3,3,3),p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<p.count;i++){
  const a=[p.getX(i),p.getY(i),p.getZ(i)].map((v,k)=>{
   const half=sizes[k]/2;return Math.sign(v)*(Math.abs(v)>half*.9?half:half-r);
  });
  const inner=a.map((v,k)=>Math.max(-sizes[k]/2+r,Math.min(sizes[k]/2-r,v)));
  const normal=new T.Vector3(a[0]-inner[0],a[1]-inner[1],a[2]-inner[2]).normalize();
  p.setXYZ(i,inner[0]+r*normal.x,inner[1]+r*normal.y,inner[2]+r*normal.z);n.setXYZ(i,normal.x,normal.y,normal.z);
 }
 p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function foldedDrape(width,height){
 const pts=[],uv=[],ix=[],N=18;for(let i=0;i<=N;i++){const t=i/N,fold=Math.cos(t*Math.PI*8)*.031;
   for(const y of [0,height]){pts.push(fold+(y===0?.01:0),y,(t-.5)*width);uv.push(t,y/height);}
   if(i<N){const a=i*2,b=a+1,c=a+2,d=c+1;ix.push(a,c,b,c,d,b);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}

export function upholsteryTexture(source){
 if(!source?.image||!source.userData.photo)return source;
 const key='cushion:'+source.userData.kind+':'+source.userData.baseColor;
 const c=cached(key,512,512,(g,w,h)=>{
   g.drawImage(source.image,0,0,w,h);
   const grad=g.createRadialGradient(w*.48,h*.38,w*.16,w*.5,h*.5,w*.66);
   grad.addColorStop(0,'#ffffff0d');grad.addColorStop(.52,'#00000000');grad.addColorStop(1,'#130d0a51');g.fillStyle=grad;g.fillRect(0,0,w,h);
   // Subtle pressure wrinkles and sewn edges as albedo detail.
   for(const side of [0,1])for(let i=0;i<5;i++){
     const x=side?w-26:26,y=94+i*77;g.strokeStyle='#130d0a19';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(side?-1:1)*44,y-16,x+(side?-1:1)*86,y+1);g.stroke();
   }
   g.strokeStyle='#261b1544';g.lineWidth=2.2;g.beginPath();g.roundRect(15,15,w-30,h-30,30);g.stroke();
 });
 const t=makeTexture(c,source.userData.kind,source.userData.baseColor,{textureKey:key});source.dispose();return t;
}

export function windowView(){
 const c=cached('window-view',512,512,(g,w,h)=>{
   const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#83a4bc');sky.addColorStop(.52,'#d7e4e6');sky.addColorStop(1,'#e5e4d7');g.fillStyle=sky;g.fillRect(0,0,w,h);
   let seed=1793;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
   // Softly defocused landscape, no photographic skybox or network download.
   g.save();g.filter='blur(3px)';for(let i=0;i<8;i++){const x=rnd()*w,y=60+rnd()*185,r=45+rnd()*80;g.fillStyle='#f9fbf832';g.beginPath();g.ellipse(x,y,r,12+rnd()*13,0,0,Math.PI*2);g.fill();}
   for(let band=0;band<3;band++)for(let i=0;i<65;i++){const x=rnd()*w,y=350+band*41+rnd()*38,r=20+rnd()*45;g.fillStyle=['#a7b9b8a0','#8cabb1a0','#778f89bb'][band];g.beginPath();g.ellipse(x,y,r*.81,r,0,0,Math.PI*2);g.fill();}
   g.restore();const glaze=g.createLinearGradient(w,0,0,h);glaze.addColorStop(0,'#ffffff2c');glaze.addColorStop(.45,'#ffffff05');glaze.addColorStop(1,'#b1d1da33');g.fillStyle=glaze;g.fillRect(0,0,w,h);
 });return makeTexture(c,'sky-window','#b8ced8');
}
