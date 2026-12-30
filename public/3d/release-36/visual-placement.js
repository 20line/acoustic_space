import {roomWalls,roomWallLabels,wallLength,openingDefault,saveRoomOpening} from './room-openings.js';
import {normalizePlan,makePlanItem,wallProjection,nearestWall,placementWarning,objectConflict,OPENING_TYPES,planBounds,pointInPolygon} from './floorplan.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),round=x=>Math.round(x*1000)/1000;
const rectVertices=s=>[{x:0,z:0},{x:s.W,z:0},{x:s.W,z:s.L},{x:0,z:s.L}];
export function stageGeometry(s){
 if(s.visualMode==='custom'&&s.floorplan){const p=normalizePlan(s.floorplan,s),b=planBounds(p);return {p,custom:true,ox:b.minX/100,oz:b.minZ/100,W:b.w/100,L:b.d/100,H:p.ceiling.high/100,vertices:p.vertices.map(q=>({x:(q.x-b.minX)/100,z:(q.z-b.minZ)/100}))};}
 return {custom:false,ox:0,oz:0,W:s.W,L:s.L,H:s.H,vertices:rectVertices(s)};
}
function floorHit(ray){const d=ray.direction.y;if(Math.abs(d)<1e-8)return null;const t=-ray.origin.y/d;if(t<0)return null;return {x:ray.origin.x+t*ray.direction.x,z:ray.origin.z+t*ray.direction.z,y:0,t};}
export function rayStagePoint(s,ray,{kind='opening',camera='orbit',visible=null}={}){
 const g=stageGeometry(s),floor=floorHit(ray);
 if(kind==='furniture'){
   if(!floor||!pointInPolygon(floor,g.vertices))return null;
   // For floor objects, don't project through a closed visible wall.
   const wall=wallHit(g,ray,visible);
   if(wall&&wall.t+1e-5<floor.t)return null;
   const near=nearestWall(g.vertices.map(v=>({x:v.x*100,z:v.z*100})),{x:floor.x*100,z:floor.z*100});
   return {...floor,wall:near?.distance<=15?near.wall:null};
 }
 if(camera==='top'){
   if(!floor)return null;const near=nearestWall(g.vertices.map(v=>({x:v.x*100,z:v.z*100})),{x:floor.x*100,z:floor.z*100});
   if(!near||near.distance>65)return null;
   return {x:near.x/100,z:near.z/100,y:null,wall:near.wall};
 }
 const w=wallHit(g,ray,visible);if(!w)return null;if(floor&&pointInPolygon(floor,g.vertices)&&floor.t<w.t-1e-5)return null;return w;
}
function wallHit(g,ray,visible){
 const r=ray.origin,d=ray.direction,rows=[];
 for(let i=0;i<g.vertices.length;i++){if(visible&&!visible.includes(i))continue;const a=g.vertices[i],b=g.vertices[(i+1)%g.vertices.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.001)continue;
 const nx=-dz/len,nz=dx/len,den=nx*d.x+nz*d.z;if(Math.abs(den)<1e-8)continue;
 const t=(nx*(a.x-r.x)+nz*(a.z-r.z))/den;if(t<0)continue;
 const x=r.x+d.x*t,z=r.z+d.z*t,y=r.y+d.y*t,u=((x-a.x)*dx+(z-a.z)*dz)/len;
 const cap=g.custom&&g.p.ceiling.kind!=='flat'?(g.p.ceiling.low+(g.p.ceiling.high-g.p.ceiling.low)*clamp(x/g.W,0,1))/100:g.H;
 if(u>=-.001&&u<=len+.001&&y>=-.001&&y<=cap+.001)rows.push({x,y,z,wall:i,t});
 }
 return rows.sort((a,b)=>a.t-b.t)[0]||null;
}
export function stageObjectRequest(s,id,category){
 const g=stageGeometry(s);if(g.custom){const i=g.p.items.find(r=>r.id===id);if(!i)return null;return {id,category,type:i.type,custom:true,w:i.w,h:i.h,d:i.d,y:i.y,angle:i.angle};}
 if(category==='opening'){const o=s.roomOpenings?.find(r=>r.id===id);if(o)return {id,category,type:o.type,custom:false,width:o.width,height:o.height,sill:o.sill};}return null;
}
export function visualPlacement(s,req,point,{preserveHeight=false}={}){
 if(!point||!req)return {ok:false,reason:req?.category==='furniture'?'Наведите на свободный участок пола.':'Наведите на стену.'};
 const g=stageGeometry(s),wall=g.vertices[point.wall],next=g.vertices[(point.wall+1)%g.vertices.length];
 if(req.custom!==g.custom)return {ok:false,reason:'Сменился вид комнаты. Начните размещение снова.'};
 if(!g.custom){if(!wall||!next)return {ok:false,reason:'Наведите на стену.'};const side=roomWalls[point.wall],width=req.width,height=req.height,len=wallLength(s,side),along=point.wall===0||point.wall===2;
 const offset=clamp(along?point.x:point.z,width/2+.03,len-width/2-.03),sill=req.type==='door'?0:clamp(preserveHeight||point.y===null?req.sill:point.y-height/2,0,s.H-height);
 const values={type:req.type,wall:side,offset:round(offset),width,height,sill:round(sill)};
 const pose={x:along?values.offset:point.wall===1?s.W:0,z:along?point.wall===0?0:s.L:values.offset,y:sill+height/2,w:width,h:height,d:.045,angle:along?0:Math.PI/2};
 const r=saveRoomOpening(s,values,req.id||null);
 return {...r,pose,patch:r.ok?{roomOpenings:r.roomOpenings}:null,label:roomWallLabels[side]};}
 const p=g.p,items=p.items.filter(i=>i.id!==req.id),id=req.id||'manual-'+Date.now().toString(36),prior=p.items.find(i=>i.id===id),type=req.type;
 let i=makePlanItem(type,id,p,{...prior,id,type,generated:false,w:req.w,h:req.h,d:req.d,y:req.y,angle:req.angle||0,x:(point.x+g.ox)*100,z:(point.z+g.oz)*100});
 let angle=-(i.angle||0)*Math.PI/180;
 if(OPENING_TYPES.has(type)){if(!wall||!next)return{ok:false,reason:'Наведите на стену.'};const seg=wallProjection(p.vertices,i,point.wall);if(!seg)return {ok:false,reason:'Наведите на стену.'};
 const t=clamp(seg.t,i.w/2+3,seg.len-i.w/2-3);i.x=seg.a.x+(seg.b.x-seg.a.x)*t/seg.len;i.z=seg.a.z+(seg.b.z-seg.a.z)*t/seg.len;i.angle=seg.angle;i.wall=point.wall;
 if(type==='door')i.y=0;else if(!preserveHeight&&point.y!==null)i.y=clamp(point.y*100-i.h/2,0,p.ceiling.high-i.h);angle=-seg.angle*Math.PI/180;
 }else if(Number.isInteger(point.wall)){const seg=wallProjection(p.vertices,i,point.wall);if(seg){const sign=p.vertices.reduce((v,a,j)=>v+a.x*p.vertices[(j+1)%p.vertices.length].z-p.vertices[(j+1)%p.vertices.length].x*a.z,0)>=0?1:-1;
 const dx=(seg.b.x-seg.a.x)/seg.len,dz=(seg.b.z-seg.a.z)/seg.len,t=clamp(seg.t,i.w/2+2,seg.len-i.w/2-2);i.x=seg.a.x+dx*t-dz*sign*(i.d/2+2);i.z=seg.a.z+dz*t+dx*sign*(i.d/2+2);i.angle=(seg.angle+(sign<0?180:0))%360;angle=-i.angle*Math.PI/180;}}
 const pose={x:i.x/100-g.ox,z:i.z/100-g.oz,y:(i.y+i.h/2)/100,w:i.w/100,h:i.h/100,d:OPENING_TYPES.has(type)?.045:i.d/100,angle};
 const why=placementWarning(i,p.vertices,items,p.ceiling)||(!OPENING_TYPES.has(type)&&objectConflict(i,items)?'Место занято другим объектом.':'');
 if(why)return{ok:false,reason:why,pose};
 const plan={...p,items:[...items,i]};delete plan.autoKey;
 return {ok:true,pose,patch:{floorplan:plan},id,label:OPENING_TYPES.has(type)?'Стена '+(point.wall+1):'Свободное место'};
}
