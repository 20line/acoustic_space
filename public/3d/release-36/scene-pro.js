import * as T from 'three';
import {photoTexture} from './materials.js';
import {buildSeatDesign} from './furniture-render.js';
import {cinemaChannelDimensions} from './cinema-engine-v36.js';
import {orientationFrame,orientedFurniture} from './orientation.js';
import {OPENING_TYPES,nearestWall,placementWarning} from './floorplan.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d=0)=>Number.isFinite(+v)?+v:d;
const safe=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#a6a8a3';
export function customBounds(s){const p=s.floorplan;if(!p||!Array.isArray(p.vertices)||p.vertices.length<3)return null;const pts=p.vertices.slice(0,40).map(v=>({x:clamp(num(v.x)/100,-30,30),z:clamp(num(v.z)/100,-30,30)}));let minX=Math.min(...pts.map(v=>v.x)),minZ=Math.min(...pts.map(v=>v.z)),W=Math.max(.5,Math.max(...pts.map(v=>v.x))-minX),L=Math.max(.5,Math.max(...pts.map(v=>v.z))-minZ);const ceiling=p.ceiling||{},lo=clamp(num(ceiling.low,s.H*100)/100,1.4,8),hi=clamp(num(ceiling.high,s.H*100)/100,lo,9),H=ceiling.kind==='slope'||ceiling.kind==='mixed'?hi:lo;return {W,L,H,minX,minZ,low:lo,high:hi,slope:ceiling.kind==='slope'||ceiling.kind==='mixed',vertices:pts.map(v=>({x:v.x-minX,z:v.z-minZ})),ear:{x:W/2,y:Math.min(1.2,H-.2),z:L*.64}}}
function texture(kind,color){return photoTexture(kind,safe(color));}
function area(v){return v.reduce((sum,p,i)=>sum+p.x*v[(i+1)%v.length].z-v[(i+1)%v.length].x*p.z,0)/2}
function material(v,key,color,rough=.85){return v.mat(safe(color),texture(key,color),rough)}
function polyGeom(vertices,y=0,slope=null){const shape=new T.Shape();vertices.forEach((v,i)=>i?shape.lineTo(v.x,-v.z):shape.moveTo(v.x,-v.z));shape.closePath();const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);const p=g.attributes.position;const uv=g.attributes.uv;for(let i=0;i<p.count;i++){p.setY(i,slope?slope(p.getX(i)):y);if(uv)uv.setXY(i,p.getX(i)/2,p.getZ(i)/2);}g.computeVertexNormals();return g}
function wallGeom(a,b,t0,t1,v0,v1,h){const lerp=t=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});const p=lerp(t0),q=lerp(t1),hp=h(p.x),hq=h(q.x);const pts=[p.x,Math.min(v0,hp),p.z,q.x,Math.min(v0,hq),q.z,q.x,Math.min(v1,hq),q.z,p.x,Math.min(v1,hp),p.z];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,(t1-t0)*Math.hypot(b.x-a.x,b.z-a.z),0,(t1-t0)*Math.hypot(b.x-a.x,b.z-a.z),Math.min(v1,hq)-v0,0,Math.min(v1,hp)-v0],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g}
function collectOpenings(items,a,b,wall){
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),out=[];if(len<.04)return out;
 for(const it of items){if(!OPENING_TYPES.has(it.type)||it.openingWall!==wall)continue;const t=((it.x-a.x)*dx+(it.z-a.z)*dz)/(len*len),span=it.w/len,from=clamp(t-span/2,0,1),to=clamp(t+span/2,0,1);if(to-from>.002)out.push({from,to,bottom:it.type==='door'?0:it.y,top:it.y+it.h,item:it});}
 return out.sort((x,y)=>x.from-y.from);
}
export function buildCustomRoom(v,s){const bounds=customBounds(s);if(!bounds)return false;v.visualBounds=bounds;const p=s.floorplan,vertices=bounds.vertices,wallColor=s.colors?.wall||'#c9cecb',woodColor=s.colors?.floor||'#a9825d';v.scene.userData.room={W:bounds.W,L:bounds.L,night:s.night};const matFloor=material(v,'floor',woodColor),matWall=material(v,'plaster',wallColor),matCeil=material(v,'plaster','#e9e9de'),matPanel=material(v,'cloth',s.colors?.panel||'#8d9f9e'),matTrap=material(v,'cloth',s.colors?.trap||'#566968'),matWood=material(v,'veneer',s.colors?.diffuser||'#a7754e'),matLeather=material(v,'leather','#70523b'),matDark=v.mat('#20282b'),matMetal=v.mat('#4e6165'),glass=v.mat('#b7d4e4',null,.25);matWall.side=T.DoubleSide;matFloor.side=T.DoubleSide;matCeil.side=T.DoubleSide;
 const floor=v.mesh(polyGeom(vertices,.01),matFloor,[0,0,0]);floor.userData.layer=-3;floor.castShadow=false;const h=x=>bounds.slope?bounds.low+(bounds.high-bounds.low)*clamp(x/bounds.W,0,1):bounds.H;v.ceilingGroup=new T.Group();v.group.add(v.ceilingGroup);v.mesh(polyGeom(vertices,0,h),matCeil,[0,0,0],0,v.ceilingGroup);
 const items=(p.items||[]).slice(0,200).filter(x=>x&&Number.isFinite(+x.x)&&Number.isFinite(+x.z)&&!placementWarning(x,p.vertices,p.items||[],p.ceiling)).map(i=>({...i,openingWall:OPENING_TYPES.has(i.type)?nearestWall(p.vertices,i)?.wall:null,x:num(i.x)/100-bounds.minX,z:num(i.z)/100-bounds.minZ,w:clamp(num(i.w,60)/100,.01,15),d:clamp(num(i.d,30)/100,.01,15),h:clamp(num(i.h,100)/100,.01,8),y:clamp(num(i.y)/100,0,bounds.H),angle:-num(i.angle)*Math.PI/180}));let usedOpenings=new Set();
 const sign=area(vertices)>=0?1:-1;for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.04)continue;const gr=new T.Group();v.group.add(gr);v.walls.push({side:'custom',group:gr,wallIndex:i,outward:{x:sign*dz/len,z:-sign*dx/len},point:a});const opens=collectOpenings(items,a,b,i).filter(o=>!usedOpenings.has(o.item.id));let last=0;
 const segment=(from,to,bottom,top)=>{if(to-from<.002||top-bottom<.01)return;const mesh=v.mesh(wallGeom(a,b,from,to,bottom,top,h),matWall,[0,0,0],0,gr);mesh.userData.layer=-4;mesh.castShadow=false;};
 for(const o of opens){if(o.from<last||o.top>bounds.H+.02)continue;usedOpenings.add(o.item.id);segment(last,o.from,0,bounds.H);segment(o.from,o.to,0,o.bottom);segment(o.from,o.to,o.top,bounds.H);const tt=(o.from+o.to)/2,x=a.x+dx*tt,z=a.z+dz*tt,angle=-Math.atan2(dz,dx),w=(o.to-o.from)*len;
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;gr.add(g);let bottom=o.bottom,top=o.top,hh=top-bottom;
 const frameSize=Math.min(.045,w*.14,hh*.14),depth=Math.max(.025,Math.min(o.item.d,.50)),inside=sign;
 if(o.item.type==='niche'){
  // A real recess: keep the front opening empty and draw its back, reveals,
  // sill and lintel beyond the outward wall normal.
  const extent=Math.max(.03,o.item.d),out=-inside,thick=.025;
  v.box(w,hh,thick,0,bottom+hh/2,out*extent,matWall,0,g);
  for(const zSide of [-1,1])v.box(thick,hh,extent,zSide*(w/2-thick/2),bottom+hh/2,out*extent/2,matWall,0,g);
  v.box(w,thick,extent,0,bottom+thick/2,out*extent/2,matWall,0,g);
  v.box(w,thick,extent,0,top-thick/2,out*extent/2,matWall,0,g);
 }else{
  if(o.item.type==='window')v.box(w,frameSize,depth,0,bottom+frameSize/2,0,matWood,0,g);
  v.box(w,frameSize,depth,0,top-frameSize/2,0,matWood,0,g);
  for(const q of [-1,1])v.box(frameSize,hh,depth,q*(w/2-frameSize/2),bottom+hh/2,0,matWood,0,g);
  if(o.item.type==='window'){
   v.box(Math.max(.01,w-2*frameSize),Math.max(.01,hh-2*frameSize),.018,0,bottom+hh/2,0,glass,0,g);
   if(w>.75)v.box(.025,Math.max(.01,hh-2*frameSize),.035,0,bottom+hh/2,0,matMetal,0,g);
   v.box(w+.045,.035,depth+.065,0,bottom-.012,inside*.025,matWood,0,g);
  }else{
   v.box(Math.max(.01,w-2*frameSize),Math.max(.01,hh-frameSize),.035,0,bottom+(hh-frameSize)/2,0,matWood,0,g);
   if(w>.30&&hh>1.3){v.box(.07,.025,.045,w*.34,Math.min(bottom+1.05,top-.12),inside*.04,matMetal,0,g);}
  }
 }g.traverse(m=>{if(m.isMesh){m.userData.stageObjectId=o.item.id;m.userData.stageObjectCategory='opening';}});last=o.to;}
 segment(last,1,0,bounds.H);
 }
 for(const i of items){if(usedOpenings.has(i.id)||OPENING_TYPES.has(i.type))continue;const g=new T.Group();g.position.set(i.x,i.y,i.z);g.rotation.y=i.angle;v.group.add(g);const w=i.w,d=i.d,h=Math.min(i.h,bounds.H-i.y+.02);if(h<=0)continue;const bx=(W,H,D,x,y,z,m)=>v.box(W,H,D,x,y,z,m,0,g);const rb=(W,H,D,x,y,z,m)=>v.roundedBox(W,H,D,x,y,z,m,g);
 if(i.type==='chair'||i.type==='sofa'){
  buildSeatDesign(v,s,g,texture,{w,d,h},{kind:i.type,offsetZ:0,facingFrontWall:true});
  bounds.ear={x:i.x,y:Math.min(1.2,bounds.H-.18),z:i.z};
 }
 else if(i.type==='desk'){bx(w,.045,d,0,h-.025,0,matWood);for(const x of [-.43,.43])for(const z of [-.40,.40])bx(.055,h-.045,.055,x*w,(h-.045)/2,z*d,matMetal);if(items.find(o=>o.type==='desk')?.id===i.id&&w>=.6)v.addHeadphoneStands?.(g,w,h,Math.min(2,s.headphoneStandCount||0));}
 else if(['tube','tubeMembrane'].includes(i.type)){const o=v.mesh(new T.CylinderGeometry(w/2,w/2,h,32),matTrap,[0,h/2,0],0,g);o.scale.z=d/w;if(i.type==='tubeMembrane'){const cap=v.mesh(new T.CylinderGeometry(w*.498,w*.498,.014,32),matTrap,[0,h-.005,0],0,g);cap.scale.z=d/w;}}
 else if(i.type==='trap'){let shape=new T.Shape();shape.moveTo(-w/2,d/2);shape.lineTo(w/2,d/2);shape.lineTo(-w/2,-d/2);shape.closePath();const ge=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});ge.rotateX(-Math.PI/2);v.mesh(ge,matTrap,[0,0,0],0,g);}
 else if(i.type==='speaker'||i.type==='subwoofer'){const onDesk=items.some(o=>o.type==='desk'&&Math.abs(o.x-i.x)<o.w/2&&Math.abs(o.z-i.z)<o.d/2&&Math.abs(o.y+o.h-i.y)<.06);if(i.type==='speaker'&&i.y>.1&&!onDesk){bx(.04,i.y,.04,0,-i.y/2,0,matMetal);bx(Math.min(.27,w),.035,Math.min(.33,d),0,-i.y+.018,0,matDark);}rb(w,h,d,0,h/2,0,matWood);bx(w*.92,h*.94,.014,0,h/2,d/2+.011,matDark);const n=i.type==='subwoofer'?1:Math.max(2,Math.min(4,Math.floor(h/.25)));for(let j=0;j<n;j++){const rad=Math.min(w*.31,h/(n+1)*.43),y=(j+1)*h/(n+1);const o=v.mesh(new T.CylinderGeometry(rad,rad,.02,20),matMetal,[0,y,d/2+.025],0,g);o.rotation.x=Math.PI/2}}
 else if(i.type==='diffuser'){const nx=6,nz=6;for(let x=0;x<nx;x++)for(let y=0;y<nz;y++){const depth=d*(.25+.75*((x*x+y*y+2*x+y)%7)/6);bx(w/nx*.97,h/nz*.97,depth,-w/2+(x+.5)*w/nx,(y+.5)*h/nz,d/2-depth/2,matWood);}}
 else if(i.type==='ceiling'){bx(w,Math.min(.18,h),d,0,h/2,0,matPanel);g.userData.overhead=true;}
 else if(i.type==='gobo'){bx(w,h,d,0,h/2,0,matPanel);bx(w+.12,.035,d+.15,0,.03,0,matMetal);}
 else if(i.type==='screen'){bx(w,h,d,0,h/2,0,matDark);bx(w*.955,h*.95,.013,0,h/2,d/2+.009,v.mat('#101216'));}
 else if(i.type==='wardrobe'){rb(w,h,d,0,h/2,0,matWood);const n=Math.max(2,Math.min(4,Math.round(w/.55)));for(let j=0;j<n;j++){const x=-w/2+(j+.5)*w/n;bx(w/n-.012,h-.035,.025,x,h/2,d/2+.012,matWood);bx(.018,.18,.025,x+w/n*.32,h*.48,d/2+.037,matMetal);}}
 else if(i.type==='bookshelf'||i.type==='rack'){const n=i.type==='rack'?3:Math.max(3,Math.min(6,Math.round(h/.31)));for(const q of [-1,1])bx(.035,h,d,q*(w/2-.017),h/2,0,matWood);bx(w,h,.025,0,h/2,-d/2+.014,matWood);for(let n0=0;n0<=n;n0++){const yy=.024+(h-.048)*n0/n;bx(w,.035,d,0,yy,0,matWood);if(n0<n){if(i.type==='rack'){bx(w*.64,Math.min(.13,h/n*.52),d*.65,0,yy+Math.min(.13,h/n*.52)/2+.02,0,matDark);}else for(let j=0;j<Math.min(12,Math.floor(w/.07));j++){const hh=Math.min(h/n*.72,.19+((j*7+n0*3)%10)*.012);bx(.055,hh,d*.57,-w/2+.054+j*.07,yy+hh/2+.018,.025,v.mat(['#506e77','#886741','#96876b','#6d826d'][j%4]));}}}}
 else if(i.type==='bed'){rb(w,h*.55,d,0,h*.30,0,matWood);rb(w*.94,h*.27,d*.94,0,h*.64,0,matLeather);rb(w,h*.7,.10,0,h*.65,-d/2+.055,matWood);for(const q of [-1,1])rb(w*.36,h*.16,d*.19,q*w*.23,h*.84,-d*.28,matCeil);}
 else if(i.type==='column'){bx(w,h,d,0,h/2,0,matWall);}
 else bx(w,h,d,0,h/2,0,matPanel);
 if(['desk','chair','sofa','wardrobe','bookshelf','bed','rack'].includes(i.type))g.traverse(m=>{if(m.isMesh){m.userData.stageObjectId=i.id;m.userData.stageObjectCategory='furniture';}});
 }
 return true;
}
function xFix(x){return x}
export function buildSurround(v,s){
 const raw=s.surroundPro;if(!raw||!Array.isArray(raw.channels))return false;
 const listener=raw.listeners?.find(x=>x.id===raw.activeListener)||raw.listeners?.[0]||s.ear;
 const cabinet=s.type==='cinema'?v.mat('#292a2b',null,.68):material(v,'veneer','#77523c'),metal=v.mat('#72797e',null,.4),dark=v.mat('#243033'),cone=v.mat('#101619'),seat=material(v,'leather','#7b5c42');
 for(const item of [...raw.channels.slice(0,13),...(raw.subs||[]).slice(0,4)]){
  const p={x:clamp(num(item.x,0),.05,s.W-.05),z:clamp(num(item.z,0),.05,s.L-.05),y:clamp(num(item.y,1.15),.05,s.H-.05)},sub=String(item.id).startsWith('SUB'),overhead=/^T/.test(item.id),center=item.id==='C',shape=cinemaChannelDimensions(item.id),w=shape.w,h=shape.h,d=shape.d,cy=p.y;
  const g=new T.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(listener.x-p.x,listener.z-p.z);v.group.add(g);
  if(overhead){
   // Compact overhead enclosure with a genuinely downward-facing grille.
   v.mesh(new T.CylinderGeometry(w*.51,w*.51,h,28),cabinet,[0,cy,0],0,g);
   v.mesh(new T.CylinderGeometry(w*.46,w*.46,.018,28),dark,[0,cy-h/2-.009,0],0,g);
   v.mesh(new T.CylinderGeometry(w*.30,w*.30,.011,24),metal,[0,cy-h/2-.02,0],0,g);
   const mountDepth=Math.max(.012,s.H-cy-h/2);v.box(.055,mountDepth,.055,0,cy+h/2+mountDepth/2,0,metal,0,g);
  }else{
   v.roundedBox(w,h,d,0,cy,0,cabinet,g);v.box(w*.94,h*.94,.015,0,cy,d/2+.011,dark,0,g);
   const drivers=center?[[-.135,0,.065],[0,0,.032],[.135,0,.065]]:sub?[[0,0,.115]]:[[0,.085,.034],[0,-.055,.072]];
   for(const [x,y,r] of drivers){const g1=v.mesh(new T.CylinderGeometry(r,r,.017,20),metal,[x,cy+y,d/2+.026],0,g);g1.rotation.x=Math.PI/2;const g2=v.mesh(new T.CylinderGeometry(r*.78,r*.78,.018,20),cone,[x,cy+y,d/2+.036],0,g);g2.rotation.x=Math.PI/2;}
   const walls=[{d:p.x,x:0,z:p.z},{d:s.W-p.x,x:s.W,z:p.z},{d:p.z,x:p.x,z:0},{d:s.L-p.z,x:p.x,z:s.L}].sort((a,b)=>a.d-b.d),wall=walls[0];
   if(!sub&&item.mount==='wall'&&wall.d<.38){
    // Visible arm to the nearest wall; attaches even when the box angles toward seats.
    const tip=new T.Vector3((wall.x-p.x)*Math.cos(g.rotation.y)-(wall.z-p.z)*Math.sin(g.rotation.y),cy,(wall.x-p.x)*Math.sin(g.rotation.y)+(wall.z-p.z)*Math.cos(g.rotation.y));
    const arm=new T.Vector3(tip.x,0,tip.z);const len=Math.max(.055,arm.length());
    const rod=v.mesh(new T.CylinderGeometry(.022,.022,len,10),metal,[tip.x/2,cy,tip.z/2],0,g);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),arm.normalize());
   }else if(!sub){
    const supportHeight=Math.max(.025,cy-h/2);
    if(center&&item.mount==='under-screen'){
     // Low cabinet/stand under a centre speaker rather than an upright floor tower.
     v.roundedBox(w*.99,supportHeight,d+.035,0,supportHeight/2,0,cabinet,g,.0,.014);
    }else{
     v.box(.045,supportHeight,.045,0,supportHeight/2,0,metal,0,g);v.box(.27,.025,.27,0,.015,0,metal,0,g);
    }
   }
  }
  const key='surround:'+item.id;v.dynamicGroups[key]=g;g.traverse(o=>{if(o.isMesh)o.userData.dragKey=key});v.pick.push(g);
 }
 for(const p of (raw.listeners||[]).slice(0,4)){
  const x=clamp(num(p.x,s.ear.x),.05,s.W-.05),z=clamp(num(p.z,s.ear.z),.05,s.L-.05),g=new T.Group();g.position.set(x,0,z);if(s.type==='cinema')g.rotation.y=orientationFrame(s).rot;v.group.add(g);
  if(s.type==='cinema'){
   const single=(raw.listeners||[]).length===1,seat=orientedFurniture({...s,ear:{...p,x,z},seatType:'sofa'},'seat');
   buildSeatDesign(v,s,g,texture,single?{w:seat.w,d:seat.d,h:.98}:{w:.78,d:.90,h:1.04},{kind:single?'sofa':'chair',variant:single?(s.seatVariant||'cinema'):'cinema-chair',offsetZ:.04,facingFrontWall:true});
  }
  else{v.roundedBox(.54,.18,.56,0,.42,0,seat,g);v.roundedBox(.54,.53,.15,0,.72,.24,seat,g);}
  const key='surround:'+p.id;v.dynamicGroups[key]=g;g.traverse(o=>{if(o.isMesh)o.userData.dragKey=key});v.pick.push(g);
 }
 return true;
}
