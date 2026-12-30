import * as THREE from 'three';
import {furnitureLayout} from './furniture.js';
import {furnitureParts,furnitureColor,furnitureVariant,tone} from './furniture-catalog.js';

import {beveledBox} from './render-detail.js';

// Cache materials per render pass; the viewer owns their textures/geometries.
function materials(viewer,texture){
 const cache=new Map();
 return (color,material)=>{
  const key=color+'|'+material;if(cache.has(key))return cache.get(key);
  let mat;
  if(['wood','fabric','boucle','velvet','leather'].includes(material)){
   const texType=material==='wood'?'wood':material==='leather'?'leather':'cloth';
   mat=viewer.mat(color,texture(texType,color),material==='leather'?.54:material==='velvet'?.82:material==='wood'?.74:.93);
  }else{
   mat=viewer.mat(color,null,material==='metal'?.35:material==='mirror'?.16:.86);
  }
  cache.set(key,mat);return mat;
 };
}
// Upholstery receives a larger rounded edge radius but keeps the original
// 3×3 face tessellation. Cylinders (e.g. cups) share a single unit geometry.
// Neither variant creates meshes on individual animation frames.
function meshPart(viewer,g,p,partMaterial,reverse=false,offsetZ=0){
 const m=partMaterial(p.color,p.material),x=p.x*(reverse?-1:1),z=offsetZ+p.z*(reverse?-1:1);
 let o;
 if(p.shape==='cylinder'){
   let geo=viewer.geoCache?.get('furn:unitCylinder');
   if(!geo){geo=new THREE.CylinderGeometry(.5,.5,1,16);viewer.geoCache?.set('furn:unitCylinder',geo);}
   o=viewer.mesh(geo,m,[x,p.y,z],0,g);o.scale.set(p.w,p.h,p.d);
 }else if(p.radius>.006&&viewer.webgl){
   if(p.upholstered){
    const key='furn:upholstery:'+p.w+'|'+p.h+'|'+p.d+'|'+p.radius;
    let geo=viewer.geoCache?.get(key);if(!geo){geo=beveledBox(p.w,p.h,p.d,p.radius,.24);viewer.geoCache?.set(key,geo);}
    o=viewer.mesh(geo,m,[x,p.y,z],0,g);
   }else o=viewer.roundedBox(p.w,p.h,p.d,x,p.y,z,m,g,0,p.radius);
 }else o=viewer.box(p.w,p.h,p.d,x,p.y,z,m,0,g);
 if(p.rx)o.rotation.x=p.rx*(reverse?-1:1);if(p.ry)o.rotation.y=p.ry;
 return o;
}
export function buildItemDesign(viewer,item,g,texture,{reverse=false,offsetZ=0,partMaterial=materials(viewer,texture)}={}){
 const parts=furnitureParts(item);
 for(const p of parts)meshPart(viewer,g,p,partMaterial,reverse,offsetZ);
 return parts.length>0;
}

// Few cached low-poly meshes per item; no imported models, no per-frame mesh creation.
export function buildFurniture(viewer,s,texture){
 const list=furnitureLayout(s).placed;if(!list.length)return;
 const partMaterial=materials(viewer,texture);
 const linen=partMaterial('#e4dfd1','fabric');
 const metal=viewer.mat('#4b5150',null,.65),back=viewer.mat('#40382f',null,.85),books=['#877965','#a77765','#53666c','#837e5c','#b2a28a'].map(c=>viewer.mat(c,null,.83));
 let accessoryCount=s.type==='studio'?0:Math.min(2,s.headphoneStandCount||0);
 for(const item of list){const{w,h,d,x,z,rotation,kind,id}=item,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation*Math.PI/180;g.userData.furnitureId=id;viewer.group.add(g);
  const box=(w,h,d,x,y,z,m)=>viewer.box(Math.max(.004,w),Math.max(.004,h),Math.max(.004,d),x,y,z,m,0,g);
  const round=(w,h,d,x,y,z,m)=>viewer.roundedBox(Math.max(.004,w),Math.max(.004,h),Math.max(.004,d),x,y,z,m,g,0,.022);
  const t=Math.min(.04,w/14,d/8,h/12);
  if(kind==='desk'&&accessoryCount>0&&w>=.6){viewer.addHeadphoneStands?.(g,w,h,accessoryCount);accessoryCount=0;}
  if(buildItemDesign(viewer,item,g,texture,{partMaterial})){
   g.traverse(o=>{if(o.isMesh)o.userData.furnitureId=id;});continue;
  }
  const personal=furnitureColor(kind,item.variant,item.color),wood=partMaterial(personal,'wood'),woodDark=partMaterial(tone(personal,.71),'wood'),cloth=partMaterial(personal,'fabric'),cushion=partMaterial(tone(personal,1.08,8),'fabric'),blanket=cloth;
  if(kind==='wardrobe'){
   box(w*.99,h*.98,d*.98,0,h*.49,0,woodDark);for(const q of [-1,1]){box(w*.49,h*.97,t,q*w*.25,h*.49,d/2-t/2,wood);box(t*.55,h*.09,t*.72,q*w*.035,h*.45,d/2+t*.30,metal);}
   box(w,h*.026,d,0,h*.987,0,wood);
  }else if(kind==='bookshelf'){
   box(w,h,d*.08,0,h/2,-d*.46,back);for(const q of [-1,1])box(t,h,d,q*(w/2-t/2),h/2,0,woodDark);
   for(let j=0;j<=4;j++){const y=t/2+(h-t)*j/4;box(w-2*t,t,d,0,y,0,wood);
    if(j===4)continue;const bh=(h-t)/4-t;
    // Small groups of books at deterministic, differing heights.
    for(let i=0;i<4;i++){const bw=(w-t*2)*.235,bhi=bh*(.66+((i*5+j*3)%9)/28),xx=-(w-2*t)/2+(i+.5)*(w-2*t)/4;box(bw,bhi,d*.72,xx,y+t/2+bhi/2,d*.04,books[(i+j*2)%books.length]);}
   }
  }else if(kind==='bed'){
   box(w*.98,h*.25,d*.97,0,h*.17,0,woodDark);round(w*.97,h*.24,d*.91,0,h*.40,d*.015,linen);round(w*.96,h*.07,d*.64,0,h*.545,d*.15,blanket);
   box(w,h*.93,t,0,h*.47,-d/2+t/2,wood);for(const q of [-1,1])round(w*.39,h*.13,d*.19,q*w*.225,h*.59,-d*.29,linen);
  }else if(kind==='sofa'||kind==='cornerSofa'){
   const long=kind==='cornerSofa'?d*.52:d,front=-d/2+long/2,wt=w*.96;
   round(wt,h*.37,long*.96,0,h*.30,front,cloth);round(wt,h*.59,long*.17,0,h*.705,-d/2+long*.09,cloth);
   const count=w>1.8?3:2;
   for(let j=0;j<count;j++){const cw=wt/count*.95,xx=-wt/2+(j+.5)*wt/count;round(cw,h*.15,long*.78,xx,h*.52,front+long*.04,cushion);round(cw,h*.42,long*.13,xx,h*.76,-d/2+long*.20,cushion);}
   for(const q of [-1,1])round(w*.07,h*.27,long*.96,q*w*.455,h*.58,front,cloth);
   if(kind==='cornerSofa'){round(w*.36,h*.34,d-long, w*.31,h*.28,long/2,cloth);round(w*.34,h*.15,d-long,w*.31,h*.52,long/2,cushion);}
   for(const q of [-1,1])box(w*.035,h*.11,d*.04,q*w*.40,h*.055,front-long*.37,metal);
  }else if(kind==='chair'){
   const seatY=h*.51;round(w*.93,h*.09,d*.86,0,seatY,0,cloth);box(w*.9,h*.36,t,0,h*.80,-d*.40,wood);
   for(const a of [-1,1])for(const b of [-1,1])box(t,h*.48,t,a*w*.40,h*.24,b*d*.37,woodDark);
  }else{
   box(w,h*.075,d,0,h*.9625,0,wood);for(const a of [-1,1])for(const b of [-1,1])box(t,h*.925,t,a*w*.44,h*.4625,b*d*.40,woodDark);box(w*.85,h*.12,t,0,h*.81,-d*.40,woodDark);
  }
  g.traverse(o=>{if(o.isMesh)o.userData.furnitureId=id;});
 }
}

// Default listening seat is purpose-specific. Explicitly selected sofa variants
// and colors survive changes and imports. Actual geometry fits the existing
// collision envelope, so appearance does not silently change room acoustics.
export function buildSeatDesign(viewer,s,g,texture,envelope,options={}){
 const kind=options.kind||(s.seatType==='sofa'?'sofa':'chair'),cinema=s.type==='cinema';
 const defaultVariant=kind==='sofa'?(cinema?'cinema':'classic'):(cinema?'cinema-chair':s.type==='hifi'?'lounge-chair':'mesh');
 const selected=options.variant||(kind==='sofa'?s.seatVariant:'')||defaultVariant;
 const model=furnitureVariant(kind,selected);
 if(!model)return false;
 const color=options.color||s.seatColor||model.color;
 const h=envelope.h??Math.min(1.09,model.h);
 return buildItemDesign(viewer,{...model,kind,variant:model.id,color,w:envelope.w,d:envelope.d,h},g,texture,{reverse:options.facingFrontWall!==false,offsetZ:options.offsetZ??.04});
}
// Historical export retained for scene.js. It now covers chairs as well.
export function buildListeningSofa(viewer,s,g,texture,envelope){
 return buildSeatDesign(viewer,s,g,texture,envelope);
}
