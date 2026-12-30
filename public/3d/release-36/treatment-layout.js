import {blocksOpening} from './room-openings.js';
import {newSiteWallKeys,isMobilePanel} from './site-catalog.js';
import {furnitureIntersectsBounds,furnitureBoxes} from './furniture.js';
import {clamp,dim,specs,reflections,rt60,clone,isTube,tubeKeys,mountedDim,canRotatePanel} from './model.js';
import {hifiRackBounds} from './hifi-layout.js';
import {screenGeometry} from './screen-geometry.js';
import {monitorCabinet} from './monitor-geometry.js';
import {towerGeometry} from './cinema-layout.js';
import {wallRoles,wallRole,toLocal,fromLocal,orientationFrame,mirrorPoint,orientedFurniture,orientedAabb,rearClearance} from './orientation.js';
import {speakerGeometry} from './speaker-geometry.js';
const order=['trap','tubeMembrane','tube','diffuser','genvoice','membraneMulti','side','ceiling','front','rear','tallPanel','gobo','screen','siteWoodFrame',...newSiteWallKeys];
const membraneKeys=new Set(['genvoice','membraneMulti',...newSiteWallKeys]);
const wallKeys=new Set(['side','front','rear','tallPanel']);
const num=x=>Number.isFinite(+x)?+x:0;
const idKey=id=>String(id||'').split(':')[0];
const gap=.002;
export const zoneLabel={left:'левая стена',right:'правая стена',front:'передняя стена',rear:'задняя стена',ceiling:'потолок',floor:'пол',corner:'угол'};
const sideFor=k=>k==='side'?['left','right']:k==='front'?['front']:k==='rear'?['rear']:k==='diffuser'?['rear','ceiling']:k==='ceiling'?['ceiling']:(isMobilePanel(k)||k==='screen')?['floor']:isTube(k)?['corner','floor']:['corner'];
const wallZones=['left','right','front','rear'];
export const compatible=(k,zone)=>k==='diffuser'?(wallZones.includes(zone)||zone==='ceiling'):(wallKeys.has(k)||membraneKeys.has(k))?wallZones.includes(zone):sideFor(k).includes(zone);
export function productForSurface(k,zone,s){if(s.type==='cinema'&&wallRoles(s).front.includes(zone))return null;if(k!=='tallPanel'&&wallKeys.has(k)&&['left','right','front','rear'].includes(zone)){const dest=wallRoles(s)[k]?.includes(zone)?k:wallRole(s,zone);if(dest===k)return dest;const a=dim(s,k),b=dim(s,dest);if(['w','h','d'].every(x=>Math.abs(a[x]-b[x])<.001)&&(+s.prices[k]||0)===(+s.prices[dest]||0)&&a.alpha.every((x,i)=>Math.abs(x-b.alpha[i])<.001))return dest;return k;}return compatible(k,zone)?k:null;}
export function snapPlacement(s,k,zone,point,id=''){
 if(!specs[k]||!compatible(k,zone)||(s.type==='cinema'&&wallRoles(s).front.includes(zone)))return null;const d=mountedDim(s,k,id),{W,L,H}=s;let x=num(point.x),y=num(point.y),z=num(point.z),rot=0;
 if(zone==='left'||zone==='right'){if(d.w>L||d.h>H)return null;z=clamp(z,d.w/2,L-d.w/2);y=clamp(y,d.h/2,H-d.h/2);x=zone==='left'?d.d/2:W-d.d/2;rot=zone==='left'?Math.PI/2:-Math.PI/2;}
 else if(zone==='front'||zone==='rear'){if(d.w>W||d.h>H)return null;x=clamp(x,d.w/2,W-d.w/2);y=clamp(y,d.h/2,H-d.h/2);z=zone==='front'?d.d/2:L-d.d/2;rot=zone==='rear'?Math.PI:0;}
 else if(zone==='ceiling'){if(d.w>W||d.h>L||d.d+.06>H)return null;x=clamp(x,d.w/2,W-d.w/2);z=clamp(z,d.h/2,L-d.h/2);y=H-d.d/2-.06;}
 else if(zone==='corner'){const sx=x<W/2?1:-1,sz=z<L/2?1:-1;x=sx===1?0:W;z=sz===1?0:L;if(d.w>W/2||(isTube(k)?d.w:d.d)>L/2||d.h>H-.04)return null;return {id,k,zone,x,y:clamp(y,d.h/2,H-.04-d.h/2),z,rot:0,sx,sz};}
 else if(isTube(k)){const radius=d.w/2;if(d.w>Math.min(W,L)||d.h>H-.02)return null;x=clamp(x,radius,W-radius);z=clamp(z,radius,L-radius);return {id,k,zone,x,y:d.h/2,z,rot:0,sx:0,sz:0};}
 else {
  // 15-degree increments keep rotation reproducible across saved projects.
  const unit=Math.PI/12;rot=((Math.round(num(point.rot)/unit)%24)+24)%24*unit;
  const g=k==='screen'?screenGeometry(d,s.screenSections):{width:d.w+.15,depth:Math.max(.25,d.d)};
  const co=Math.abs(Math.cos(rot)),si=Math.abs(Math.sin(rot)),hx=(co*g.width+si*g.depth)/2,hz=(si*g.width+co*g.depth)/2;const stand=k==='screen'?0:.1;
  if(hx*2>W||hz*2>L||d.h+stand>H)return null;
  x=clamp(x,hx,W-hx);z=clamp(z,hz,L-hz);y=d.h/2+stand;
 }
 return {id,k,zone,x,y,z,rot,...(canRotatePanel(k)?{panelTurn:s.itemOverrides?.[id]?.panelTurn===90?90:0}:{}),...(zone==='ceiling'?{ceiling:true}:{})};
}
export function bounds(s,p){const d=mountedDim(s,p.k,p.id);if(p.zone==='corner'){const w=d.w,h=d.h,z=isTube(p.k)?d.w:d.d,xx=p.x+p.sx*w/2,zz=p.z+p.sz*z/2;return [xx-w/2,xx+w/2,p.y-h/2,p.y+h/2,zz-z/2,zz+z/2]}
 let w=d.w,h=d.h,depth=d.d;if(p.ceiling){h=d.d;depth=d.h;}else if(isMobilePanel(p.k)){w+=.15;depth=Math.max(.25,depth);h+=.1;}else if(p.k==='screen'){const g=screenGeometry(d,s.screenSections);w=g.width;depth=g.depth;}
 const co=Math.abs(Math.cos(p.rot||0)),si=Math.abs(Math.sin(p.rot||0));[w,depth]=[w*co+depth*si,w*si+depth*co];return[p.x-w/2,p.x+w/2,p.y-h/2,p.y+h/2,p.z-depth/2,p.z+depth/2];}
export function overlaps(s,a,b){const x=bounds(s,a),y=bounds(s,b);return [0,2,4].every(i=>x[i+1]>y[i]+gap&&y[i+1]>x[i]+gap);}
// Simple conservative footprint check for movable absorbers; wall/floor objects remain separated.
function furnitureConflict(s,p){
 if(s.type==='office'||p.zone!=='floor')return false;
 const b=bounds(s,p),box=(x,z,w,d)=>x+w/2+.035>b[0]&&x-w/2-.035<b[1]&&z+d/2+.035>b[4]&&z-d/2-.035<b[5];
 if([s.Ls,s.Rs].some(o=>{const g=speakerGeometry(s,o===s.Ls?'Ls':'Rs'),span=Math.max(.31,2*g.radius);return box(o.x,o.z,span,span);}))return true;
 if(s.system==='2.1'&&box(s.sub.x,s.sub.z,.58,.58))return true;
 const seat=orientedAabb(orientedFurniture(s,'seat'));if(box(seat.x,seat.z,seat.w,seat.d))return true;
 if(s.type==='studio'||s.type==='hifi'){const r=orientedAabb(orientedFurniture(s,s.type==='studio'?'desk':'rack'));return box(r.x,r.z,r.w,r.d);}
 return false;
}
// Slab clipping of the direct acoustic-axis segment against a 3D obstruction.
// This is a conservative visibility criterion, not a diffraction calculation.
export function blocksDirectSound(s,b,margin=.055){
 if(s.type==='office')return false;
 for(const source of [s.Ls,s.Rs]){
  const target=s.ear;let lo=0,hi=1;
  for(const [axis,i] of [['x',0],['y',2],['z',4]]){
   const a=source[axis],d=target[axis]-a,min=b[i]-margin,max=b[i+1]+margin;
   if(Math.abs(d)<1e-10){if(a<min||a>max){lo=2;break;}continue;}
   const q=(min-a)/d,r=(max-a)/d;lo=Math.max(lo,Math.min(q,r));hi=Math.min(hi,Math.max(q,r));if(lo>hi)break;
  }
  if(lo<=hi&&hi>.025&&lo<.975)return true;
 }
 return false;
}
function autoValid(s,p,placed,obstacles){
 if(!valid(s,p,placed,obstacles))return false;
 if(p.zone==='floor'&&blocksDirectSound(s,bounds(s,p)))return false;
 // An accidental low absorber directly under a diffuser is usually a
 // poor result of trying arbitrary vertical slots. Explicit pins still work.
 if(wallZones.includes(p.zone)&&(p.k==='diffuser'||wallKeys.has(p.k))){
  const a=bounds(s,p),i=['left','right'].includes(p.zone)?4:0;
  if(placed.some(q=>{if(q.zone!==p.zone||!(p.k==='diffuser'?wallKeys.has(q.k):q.k==='diffuser'))return false;
   const b=bounds(s,q),panel=p.k==='diffuser'?b:a,diffuser=p.k==='diffuser'?a:b;
   return a[i+1]>b[i]+gap&&b[i+1]>a[i]+gap&&panel[2]<diffuser[2]&&panel[3]<=diffuser[2]+gap;
  }))return false;
 }
 return true;
}
function windowConflict(s,p){if(!s.soft||s.roomOpenings?.length||p.zone!=='left')return false;const b=bounds(s,p),w=Math.min(1.48,s.L*.29),h=Math.min(1.36,s.H*.48),z=s.L*.73,y=Math.min(s.H-h/2-.2,s.H*.59);return b[5]>z-w/2-.16&&b[4]<z+w/2+.16&&b[3]>y-h/2-.08&&b[2]<y+h/2+.08;}
const supported=(s,p,placed)=>p.zone!=='corner'||p.y-dim(s,p.k,p.id).h/2<.01||placed.some(q=>q.zone==='corner'&&q.k===p.k&&q.x===p.x&&q.z===p.z&&Math.abs(q.y+dim(s,q.k,q.id).h/2-(p.y-dim(s,p.k,p.id).h/2))<.01);
const valid=(s,p,placed,obstacles=null)=>!!p&&supported(s,p,placed)&&!windowConflict(s,p)&&!blocksOpening(s,p,mountedDim(s,p.k,p.id))&&!furnitureConflict(s,p)&&(!s.furniture?.length||!furnitureIntersectsBounds(s,bounds(s,p),obstacles))&&!placed.some(q=>overlaps(s,p,q))&&!(p.zone==='corner'&&placed.some(q=>q.zone==='corner'&&q.x===p.x&&q.z===p.z&&q.k!==p.k));
// Membrane products are mounted where modal pressure is typically high,
// behind/in front of the listener first, then side-wall pressure zones.
// They retain their SKU when dragged to a different physical wall.
function* membranePositions(s,k){
 const d=dim(s,k),roles=wallRoles(s),front=s.type==='cinema'?roles.front:[],zones=[...new Set([...roles.rear,...roles.front,...roles.side])].filter(z=>!front.includes(z));
 for(const zone of zones){
  const long=zone==='left'||zone==='right',axis=long?'z':'x',span=long?s.L:s.W;
  if(d.w>span||d.h>s.H)continue;
  // Spread from the lateral centre in mirrored pairs. Floor and ceiling
  // edges remain accessible to neighboring broadband treatment.
  const offs=grid(span,d.w).sort((a,b)=>Math.abs(a-span/2)-Math.abs(b-span/2));
  for(const y of [clamp(s.ear.y,d.h/2,s.H-d.h/2),...grid(s.H,d.h)])for(const v of offs)yield {zone,[axis]:v,y};
 }
}
function* positions(s,k){if(membraneKeys.has(k)){yield* membranePositions(s,k);return;}const d=dim(s,k),{W,L,H}=s,rayL=reflections(s,s.Ls),rayR=reflections(s,s.Rs);if(s.type==='office'&&(wallKeys.has(k)||isMobilePanel(k)||k==='screen')){
 const zones=wallRoles(s)[k]||['left','right','front','rear'];
 if(isMobilePanel(k)||k==='screen'){const width=k==='screen'?screenGeometry(d,s.screenSections).width:d.w+.15;const candidates=[];for(const rot of [0,Math.PI/2]){const xs=grid(W,rot?Math.max(.4,d.d):width),zs=grid(L,rot?width:Math.max(.4,d.d));for(const x of xs)for(const z of zs)candidates.push({zone:'floor',x,z,y:d.h/2,rot});}for(const p of candidates.sort((a,b)=>Math.hypot((a.x-W/2)/W,(a.z-L/2)/L)-Math.hypot((b.x-W/2)/W,(b.z-L/2)/L)))yield p;return;}
 const byZone=zones.map(zone=>{const axis=['left','right'].includes(zone)?'z':'x',span=axis==='z'?L:W;return {zone,axis,coords:grid(span,d.w).sort((a,b)=>Math.abs(a-span/2)-Math.abs(b-span/2))};});for(const y of [clamp(1.45,d.h/2,H-d.h/2),...grid(H,d.h).sort((a,b)=>Math.abs(a-1.6)-Math.abs(b-1.6))])for(let i=0;i<Math.max(0,...byZone.map(q=>q.coords.length));i++)for(const q of byZone)if(q.coords[i]!==undefined)yield{zone:q.zone,[q.axis]:q.coords[i],y};return;
 }if(k==='trap'||isTube(k)){const levels=Math.max(1,Math.floor((H-.04)/d.h));const xy=[[0,0],[W,0],[0,L],[W,L]];const other=['trap',...tubeKeys].filter(v=>v!==k).reduce((sum,v)=>sum+(s.qty[v]||0),0);const compact=other>0;const preferred=isTube(k)&&s.qty.trap?[...xy.slice(2),...xy.slice(0,2)]:xy;
 if(compact){for(const [x,z] of preferred)for(let layer=0;layer<levels;layer++)yield {zone:'corner',x,y:(layer+.5)*d.h,z};}
 else for(let layer=0;layer<levels;layer++)for(const [x,z] of preferred)yield {zone:'corner',x,y:(layer+.5)*d.h,z};return;}
 if(k==='ceiling'){yield* ceilingCandidates(s);return;}
 if(isMobilePanel(k)||k==='screen'){
  const roles=wallRoles(s),g=k==='screen'?screenGeometry(d,s.screenSections):{width:d.w+.15,depth:Math.max(.25,d.d)},edge=Math.max(.36,g.depth/2+.12);
  for(const zone of [...new Set([...roles.side,...roles.rear,...(s.type==='cinema'?[]:roles.front)])]){const along=zone==='left'||zone==='right',axis=along?'z':'x',span=along?L:W,r=(zone===roles.side[0]?rayL:rayR).find(r=>r.id===zone),first=r.point[axis];
   const q=[first,...grid(span,g.width)].sort((a,b)=>Math.abs(a-first)-Math.abs(b-first));
   for(const v of q){const x=along?(zone==='left'?edge:W-edge):v,z=along?v:(zone==='front'?edge:L-edge);yield{zone:'floor',x,z,y:d.h/2,rot:along?Math.PI/2:0};}
  }
  return;
 }
 const roles=wallRoles(s),walls=k==='side'?roles.side:k==='front'?roles.front:k==='rear'||k==='diffuser'?roles.rear:k==='tallPanel'?[...roles.side,...roles.rear,...roles.front]:sideFor(k);
 for(const zone of walls){
  if(s.type==='cinema'&&roles.front.includes(zone))continue;
  const axis=zone==='left'||zone==='right'?'z':'x',span=axis==='z'?L:W;
  const rays=[rayL.find(r=>r.id===zone),rayR.find(r=>r.id===zone)].filter(Boolean);
  const target=k==='diffuser'?{[axis]:span/2,y:s.ear.y}:k==='side'?(zone===roles.side[0]?rays[0]:zone===roles.side[1]?rays[1]:rays.sort((a,b)=>a.path-b.path)[0]).point:{[axis]:rays.reduce((n,r)=>n+r.point[axis],0)/rays.length,y:s.ear.y};
  const low=Math.min(Math.max(0,H-d.h),.30),centerY=clamp(target.y+(k==='diffuser'?.3:0),d.h/2+low,H-d.h/2),coords=(k==='front'||k==='rear'||k==='diffuser')?[span/2,...Array.from({length:Math.floor(span/d.w)},(_,i)=>[span/2-(i+.5)*(d.w+.045),span/2+(i+.5)*(d.w+.045)]).flat().filter(v=>v>=d.w/2&&v<=span-d.w/2),...grid(span,d.w)]:[target[axis],...grid(span,d.w)],yy=[centerY,...grid(H,d.h).filter(y=>y-d.h/2>=low-.001&&y>=centerY-.15)];
  for(const y of yy)for(const v of [...new Set(coords)].sort((a,b)=>Math.abs(a-target[axis])-Math.abs(b-target[axis])))yield {zone,[axis]:v,y};
 }
 if(k==='diffuser'&&s.H-s.ear.y>=1.05){const offsets=[0,-1,1,-2,2,-3,3];for(const dz of offsets)for(const dx of offsets){const x=s.ear.x+dx*(d.w+.12),z=s.ear.z+dz*(d.h+.12);if(x>=d.w/2&&x<=W-d.w/2&&z>=d.h/2&&z<=L-d.h/2)yield {zone:'ceiling',x,z,y:H-d.d/2-.06};}}
}
// Ceiling clouds are priority coverage at the two reflection points, followed
// by evenly distributed additional treatment. A separate solver uses real
// occupied footprints (including manually pinned panels) rather than a fixed
// dense cloud translated to the listening position.
function ceilingCandidates(s){
 const d=dim(s,'ceiling'),{W,L}=s;if(d.w>W||d.h>L)return [];
 const rays=(s.type==='office'?[]:[s.Ls,s.Rs]).map(p=>reflections(s,p).find(r=>r.id==='ceiling')).filter(r=>r?.valid).map(r=>r.point);
 // Provide interior clearance and densely enough spaced candidates for small
 // rooms. Exact-wall fallback is also available for genuinely tight fits.
 const axis=(span,size)=>{
  const lo=size/2,hi=span-size/2,pad=Math.min((hi-lo)/2,.18,span*.045);
  const a=lo+pad,b=hi-pad,n=Math.max(1,Math.min(11,Math.ceil((b-a)/Math.max(.15,size*.48))+1));
  return [...new Set([...(n===1?[span/2]:Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1))),...grid(span,size),span/2])];
 };
 const xs=axis(W,d.w),zs=axis(L,d.h),c=[];
 const add=(x,z)=>c.push({x:clamp(x,d.w/2,W-d.w/2),z:clamp(z,d.h/2,L-d.h/2),zone:'ceiling'});
 for(const p of rays){add(p.x,p.z);for(const off of [-.30,-.15,.15,.30]){add(p.x+off,p.z);add(p.x,p.z+off);}}
 if(rays.length===2){
  const a=rays[0],b=rays[1],x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  for(const off of [d.w/2+.012,d.w/2+.06]){add(x-off,z);add(x+off,z);}
  for(const off of [d.h/2+.012,d.h/2+.06]){add(x,z-off);add(x,z+off);}
 }
 for(const x of xs)for(const z of zs)add(x,z);
 const m=new Map(c.map(p=>[p.x.toFixed(5)+'|'+p.z.toFixed(5),p]));return [...m.values()];
}
function placeCeiling(s,ids,placed,obstacles){
 const d=dim(s,'ceiling'),{W,L}=s,candidates=ceilingCandidates(s),rays=(s.type==='office'?[]:[s.Ls,s.Rs]).map(p=>reflections(s,p).find(r=>r.id==='ceiling')).filter(r=>r?.valid).map(r=>r.point);
 const installed=placed.filter(p=>p.k==='ceiling'),count=ids.length+installed.length;
 const mirrorAxis=orientationFrame(s).id==='left'?'z':'x',center=mirrorAxis==='x'?W/2:L/2;
 const mirror=p=>({...p,[mirrorAxis]:2*center-p[mirrorAxis]});
 // Estimate whether a ray lies inside the actual panel footprint; no
 // acoustic coefficient or reflection claim is introduced here.
 const covers=(p,r)=>Math.abs(p.x-r.x)<=d.w/2+1e-8&&Math.abs(p.z-r.z)<=d.h/2+1e-8;
 const distance=(a,b)=>Math.hypot((a.x-b.x)/W,(a.z-b.z)/L);
 const clearance=p=>Math.min((p.x-d.w/2)/W,(W-p.x-d.w/2)/W,(p.z-d.h/2)/L,(L-p.z-d.h/2)/L);
 const score=points=>{
  const uncovered=rays.filter(r=>!installed.some(p=>covers(p,r)));
  const hits=uncovered.filter(r=>points.some(p=>covers(p,r))).length;
  const near=uncovered.length?uncovered.reduce((n,r)=>n+Math.min(...points.map(p=>distance(p,r))),0):0;
  let spread=0;
  for(const p of points){const others=[...installed,...points.filter(q=>q!==p)];
    spread+=others.length?Math.min(...others.map(q=>distance(p,q))):0;
  }
  // Favor the reflection cloud first. Additional panels fill gaps across
  // the full rectangular ceiling, not exclusively over the chair. A weak
  // boundary penalty leaves practical edge clearance where geometry allows.
  const edges=points.reduce((n,p)=>n+Math.min(.10,clearance(p)),0);
  const wallPenalty=points.reduce((n,p)=>n+Math.max(0,.12-Math.min(p.x-d.w/2,W-p.x-d.w/2,p.z-d.h/2,L-p.z-d.h/2)),0);
  const align=points.reduce((n,p)=>n+ +(installed.some(q=>Math.abs(p.x-q.x)<.035))+ +(installed.some(q=>Math.abs(p.z-q.z)<.035)),0);
  return hits*10-(uncovered.length?near*2:0)+(count>2?spread*1.6+.12*align:0)+edges*1.2-wallPenalty*1.1;
 };
 let i=0;
 while(i<ids.length){
  const rem=ids.length-i,id=ids[i];let chosen=null;
  if(rem>=2){
   const pairs=candidates.filter(p=>p[mirrorAxis]<center-1e-4).map(p=>[p,mirror(p)]).filter(([a,b])=>Math.abs(a.x-b.x)>=d.w+gap||Math.abs(a.z-b.z)>=d.h+gap)
    .map(points=>({points,score:score(points)})).sort((a,b)=>b.score-a.score);
   for(const {points:[a,b]} of pairs){
    const p=snapPlacement(s,'ceiling','ceiling',a,id),q=snapPlacement(s,'ceiling','ceiling',b,ids[i+1]);
    if(autoValid(s,p,placed,obstacles)&&autoValid(s,q,[...placed,p],obstacles)){chosen=[p,q];break;}
   }
  }
  // An odd cloud gets a central panel when feasible. Obstructed/asymmetric
  // rooms may need singles instead of two impossible mirrored panels.
  if(!chosen){
   const ranked=candidates.map(p=>({p,score:score([p])+(rem===1&&count%2&&Math.abs(p[mirrorAxis]-center)<1e-5?.4:0)})).sort((a,b)=>b.score-a.score);
   for(const {p} of ranked){const q=snapPlacement(s,'ceiling','ceiling',p,id);if(autoValid(s,q,placed,obstacles)){chosen=[q];break;}}
  }
  if(!chosen)break;
  placed.push(...chosen);installed.push(...chosen);i+=chosen.length;
 }
 return ids.slice(i).map(id=>({id,k:'ceiling'}));
}
function grid(span,size){if(size>span)return [];const out=[];for(let p=size/2;p<=span-size/2+1e-8;p+=size+.045)out.push(p);if(out.length&&span-size/2-out.at(-1)>.02)out.push(span-size/2);return out;}
export function layoutTreatment(s){const obstacles=s.furniture?.length?furnitureBoxes(s):[];const placed=[],unplaced=[],pins=Array.isArray(s.manualPlacements)?s.manualPlacements:[],wanted=new Set();for(const k of order)for(let i=0;i<s.qty[k];i++)wanted.add(k+':'+i);const claimed=new Set();for(const pin of [...pins].sort((a,b)=>a.y-b.y)){const id=pin.id,k=idKey(id);if(!wanted.has(id)||claimed.has(id))continue;const p=snapPlacement(s,k,pin.zone,pin,id);if(valid(s,p,placed,obstacles)){placed.push({...p,manual:true});claimed.add(id);}}
 for(const k of order){
  const count=s.qty[k],ids=Array.from({length:count},(_,i)=>k+':'+i).filter(id=>!claimed.has(id));if(!ids.length)continue;
  if(k==='ceiling'){unplaced.push(...placeCeiling(s,ids,placed,obstacles));continue;}
  const candidates=[...positions(s,k)];const consumed=new Set();
  for(const id of ids){
   if(consumed.has(id))continue;
   const idx=Number(id.split(':')[1]);
   // Seek a mirrored pair before placing singles in the first free side slot.
   // Obstructions can force different coordinates, but one side must not be
   // filled at the expense of the other merely because it was iterated first.
   if((['gobo','siteWoodFrame','screen','front','rear','diffuser'].includes(k))&&idx%2===((['front','rear','diffuser'].includes(k)&&count%2===1)?1:0)&&ids.includes(k+':'+(idx+1))){
    const other=k+':'+(idx+1);let pair=null;
    const preferCeiling=k==='diffuser'&&idx>=Math.max(2,Math.floor(count/2));
    const pool=preferCeiling?[...candidates.filter(p=>p.zone==='ceiling'),...candidates.filter(p=>p.zone!=='ceiling')]:candidates;
    for(const c0 of pool){
     const a=snapPlacement(s,k,c0.zone,c0,id);if(!a||toLocal(s,a).u>=-.001)continue;
     const c={...c0,...a},mp=mirrorPoint(s,c),zone=c.zone==='ceiling'||c.zone==='floor'?c.zone:Math.abs(mp.x-dim(s,k).d/2)<.01?'left':Math.abs(mp.x-(s.W-dim(s,k).d/2))<.01?'right':Math.abs(mp.z-dim(s,k).d/2)<.01?'front':Math.abs(mp.z-(s.L-dim(s,k).d/2))<.01?'rear':c.zone,b=snapPlacement(s,k,zone,{...c,...mp,rot:orientationFrame(s).id==='corner'?(c.rot?0:Math.PI/2):c.rot},other);
     if(autoValid(s,a,placed,obstacles)&&autoValid(s,b,[...placed,a],obstacles)){pair=[a,b];break;}
    }
    if(pair){placed.push(...pair);consumed.add(other);continue;}
   }
   let cs=candidates;
   if(['side','front','rear','diffuser'].includes(k)){const roles=wallRoles(s),zones=k==='diffuser'?roles.rear:roles[k],zone=k==='diffuser'&&idx>=Math.max(2,Math.floor(count/2))?'ceiling':zones[idx%zones.length];cs=[...candidates.filter(p=>p.zone===zone),...candidates.filter(p=>p.zone!==zone)];if(['front','rear','diffuser'].includes(k)&&count%2===1&&idx===0){const centered=p=>{const axis=['left','right'].includes(p.zone)?'z':'x';return Math.abs((p[axis]??0)-(axis==='z'?s.L:s.W)/2);};cs.sort((a,b)=>(a.zone===zone?0:100)-(b.zone===zone?0:100)||centered(a)-centered(b));}}
   else if(isMobilePanel(k)||k==='screen'){const left=idx%2===0;cs=[...candidates.filter(p=>(toLocal(s,p).u<0)===left),...candidates.filter(p=>(toLocal(s,p).u<0)!==left)]}
   let p=null;for(const c of cs){const q=snapPlacement(s,k,c.zone,c,id);if(autoValid(s,q,placed,obstacles)){p=q;break;}}
   if(p)placed.push(p);else unplaced.push({id,k});
  }
 }
 return {placed,unplaced};}
// A direct move pins the untouched objects at their current coordinates. A lower
// module removed from a stack lowers the modules above it, without reflowing the room.
function withoutPlaced(s,placed,old){
 if(!old)return placed.map(p=>({...p,manual:true}));
 const h=dim(s,old.k,old.id).h;
 return placed.filter(p=>p.id!==old.id).map(p=>({...p,
  y:old.zone==='corner'&&p.zone==='corner'&&p.k===old.k&&p.x===old.x&&p.z===old.z&&p.y>old.y?p.y-h:p.y,
  manual:true}));
}
export function placeTreatment(s,request){
 const {kind,id,zone,point}=request;
 if(s.type==='cinema'&&wallRoles(s).front.includes(zone))return{ok:false,reason:'Передняя стена кинозала зарезервирована под экран.'};
 const layout=layoutTreatment(s),old=id?layout.placed.find(p=>p.id===id):null;
 if(id&&!old)return{ok:false,reason:'Изделие не найдено'};
 const from=old?.k||kind,k=productForSurface(from,zone,s);
 if(!k)return{ok:false,reason:'Это изделие нельзя установить в выбранной зоне. Выберите подходящую поверхность.'};
 const qty={...s.qty},itemOverrides={...s.itemOverrides},current=withoutPlaced(s,layout.placed,old);
 let nextId=id;
 if(!old||from!==k){if(qty[k]>=16)return{ok:false,reason:'Достигнут лимит 16 изделий этого типа.'};nextId=k+':'+qty[k];qty[k]++;if(old){qty[from]--;const i=+id.split(':')[1];if(itemOverrides[id])itemOverrides[nextId]=itemOverrides[id];delete itemOverrides[id];for(let j=i+1;j<=qty[from];j++){const a=from+':'+j,b=from+':'+(j-1);if(itemOverrides[a])itemOverrides[b]=itemOverrides[a];else delete itemOverrides[b];delete itemOverrides[a];}for(const p of current)if(idKey(p.id)===from&&+p.id.split(':')[1]>i)p.id=from+':'+(+p.id.split(':')[1]-1);}}
 const adjusted={...s,qty,itemOverrides};let p=snapPlacement(adjusted,k,zone,point,nextId);
 if(!p)return{ok:false,reason:'Изделие не помещается по габаритам.'};
 if(p.zone==='corner'){
  if(old&&old.zone==='corner'&&old.x===p.x&&old.z===p.z)return{ok:true,state:s,id:old.id,placement:old,unchanged:true};
  const h=dim(adjusted,k,nextId).h;const bottom=Math.max(0,...current.filter(q=>q.zone==='corner'&&q.k===k&&q.x===p.x&&q.z===p.z).map(q=>q.y+dim(adjusted,q.k,q.id).h/2));
  if(bottom+h>s.H-.04+1e-8)return{ok:false,reason:'В углу нет свободного места для ещё одного модуля.',placement:p};
  p={...p,y:bottom+h/2};
 }
 if(!valid(adjusted,p,current))return{ok:false,reason:'Место занято другим изделием, окном или мебелью.',placement:p};
 const next={...adjusted,manualPlacements:[...current,{...p,manual:true}]};
 const result=layoutTreatment(next);
 if(!result.placed.some(q=>q.id===nextId&&q.manual))return{ok:false,reason:'Не найдено допустимое положение',placement:p};
 if(current.some(q=>!result.placed.some(r=>r.id===q.id&&r.zone===q.zone&&Math.hypot(r.x-q.x,r.y-q.y,r.z-q.z)<.001)))return{ok:false,reason:'Перемещение затрагивает другое изделие.',placement:p};
 return{ok:true,state:next,id:nextId,placement:p};
}
// Rotation is around the existing floor center; do not silently slide a screen
// along the wall or displace another treatment. Reposition first when blocked.
export function rotateTreatment(s,id,delta=Math.PI/12){
 const old=layoutTreatment(s).placed.find(p=>p.id===id);
 if(old&&canRotatePanel(old.k))return editTreatment(s,id,{panelTurn:s.itemOverrides?.[id]?.panelTurn===90?0:90});
 if(!old||!['gobo','siteWoodFrame','screen'].includes(old.k)||old.zone!=='floor')return{ok:false,reason:'У этого изделия поворот не поддерживается.'};
 const point={...old,rot:old.rot+(Number.isFinite(delta)?delta:Math.PI/12)},p=snapPlacement(s,old.k,'floor',point,id);
 if(!p||Math.hypot(p.x-old.x,p.z-old.z)>.001)return{ok:false,reason:'При повороте изделие выйдет за стену. Сначала отодвиньте его от стены.'};
 return placeTreatment(s,{kind:old.k,id,zone:'floor',point});
}
// Freeze existing locations before decrementing the dense type IDs, so a deletion
// never silently substitutes another auto-placed item for the one the user clicked.
export function removeTreatment(s,id){
 const {placed,unplaced}=layoutTreatment(s),old=[...placed,...unplaced].find(p=>p.id===id);
 if(!old)return {ok:false,reason:'Изделие не найдено'};
 const k=old.k,index=+id.split(':')[1],qty={...s.qty,[k]:s.qty[k]-1},height=dim(s,k,id).h;
 const manualPlacements=placed.filter(p=>p.id!==id).map(p=>{
   const shift=p.k===k&&+p.id.split(':')[1]>index;
   const above=old.zone==='corner'&&p.zone==='corner'&&p.k===k&&p.x===old.x&&p.z===old.z&&p.y>old.y;
   return {...p,id:shift?k+':'+(+p.id.split(':')[1]-1):p.id,y:above?p.y-height:p.y,manual:true};
 });
 const itemOverrides={...s.itemOverrides};delete itemOverrides[id];for(let j=index+1;j<=qty[k];j++){const a=k+':'+j,b=k+':'+(j-1);if(itemOverrides[a])itemOverrides[b]=itemOverrides[a];else delete itemOverrides[b];delete itemOverrides[a];}
 const next={...s,qty,itemOverrides,manualPlacements};
 return {ok:true,state:next,removed:old};
}
export function priorities(s){if(s.type==='office')return [{rank:1,label:'Поглощающий потолок',keys:['ceiling'],suggested:Math.min(16,Math.max(2,Math.ceil(s.L*s.W*.4/.756))),reason:'Распределите поглощение над рабочими зонами.'},{rank:2,label:'Отражающие стены',keys:['side','front','rear','tallPanel','sitePremium','sitePhoto'],suggested:4,reason:'Панели снижают отражения и время затухания.'},{rank:3,label:'Разделение рабочих зон',keys:['gobo','screen','siteWoodFrame'],suggested:2,reason:'Мобильные поглотители помогают разделить рабочие зоны; приватность речи требует измерений.'}].map(r=>({...r,selected:r.keys.reduce((n,k)=>n+s.qty[k],0)}));const rt=rt60(s),target=s.type==='studio'?.35:s.type==='cinema'?.45:.5;const rearDistance=rearClearance(s);return [{rank:1,label:'Низкие частоты / углы',keys:['trap','tube','tubeMembrane','genvoice','membraneMulti'],suggested:4,reason:'Мембранные ловушки — преимущественно под резонансы и зоны давления; уточнить частоту настройки по замерам.'},{rank:2,label:'Первые отражения',keys:['side'],suggested:2,reason:'Левая и правая точки первых отражений от мониторов.'},{rank:3,label:'Потолок',keys:['ceiling'],suggested:Math.min(16,Math.max(2,2*Math.ceil(s.W*s.L/18))),reason:'Сначала точки первых отражений; дополнительные панели распределяются по площади потолка для контроля вертикальных отражений.'},{rank:4,label:s.type==='cinema'?'Свободный экран':'Фронт за мониторами',keys:['front'],suggested:s.type==='cinema'?0:2,reason:s.type==='cinema'?'Фронт свободен под экран; обработку разместите на боковых и тыльной стенах.':'Уточнить по SBIR, глубине панелей и отступу мониторов.'},{rank:5,label:'Тыл и рассеивание',keys:rearDistance>=1.5?['rear','diffuser']:['rear'],suggested:2,reason:rearDistance>=1.5?'Поглощение или Skyline после проверки дистанции и рабочей полосы.':'Кресло близко к тылу: начать с поглощения.'},{rank:6,label:'Дополнительно / GOBO',keys:['gobo','screen'],suggested:0,reason:rt[2]>target+.12?'RT60 выше ориентира: добавить обработку после проверки сметы и замеров.':'Оценить потребность в мобильном поглощении.'}].map(r=>({...r,selected:r.keys.reduce((n,k)=>n+s.qty[k],0)}));}

// Transactional per-piece editing. Draft rotation is allowed to be invalid in
// the UI; confirmation checks final pose with all untouched items retained.
// Search the selected mounting surface only, closest to the requested point.
// Snapping handles edges; collision checks ensure no existing item is moved.
function nearestPanelPose(s,k,id,old,occupied,limit){
 const horizontal=old.zone==='ceiling',a=horizontal||!['left','right'].includes(old.zone)?'x':'z',b=horizontal?'z':'y';
 const spanA=a==='x'?s.W:s.L,spanB=b==='z'?s.L:s.H,d=mountedDim(s,k,id);
 const xs=new Set([old[a],d.w/2,spanA-d.w/2]),ys=new Set([old[b],d.h/2,spanB-d.h/2]);
 for(let v=Math.max(d.w/2,old[a]-limit);v<=Math.min(spanA-d.w/2,old[a]+limit)+.0001;v+=.08)xs.add(v);
 for(let v=Math.max(d.h/2,old[b]-limit);v<=Math.min(spanB-d.h/2,old[b]+limit)+.0001;v+=.08)ys.add(v);
 for(const q of occupied){if(q.zone!==old.zone)continue;const e=mountedDim(s,q.k,q.id);for(const n of [-1,1]){xs.add(q[a]+n*(e.w/2+d.w/2+.025));ys.add(q[b]+n*(e.h/2+d.h/2+.025));}}
 const candidates=[],seen=new Set();for(const x of xs)for(const y of ys){const p=snapPlacement(s,k,old.zone,{...old,[a]:x,[b]:y},id);if(!p)continue;const dist=Math.hypot(p[a]-old[a],p[b]-old[b]);if(dist>limit+.001)continue;const key=p[a].toFixed(4)+'|'+p[b].toFixed(4);if(seen.has(key))continue;seen.add(key);candidates.push({p,dist});}
 candidates.sort((x,y)=>x.dist-y.dist);
 return candidates.find(({p})=>valid(s,p,occupied))?.p||null;
}
export function duplicatePanel(s,id){
 const layout=layoutTreatment(s),old=layout.placed.find(p=>p.id===id);
 if(!old||!canRotatePanel(old.k))return{ok:false,reason:'Выберите настенную или потолочную панель.'};
 const k=old.k;if(s.qty[k]>=16)return{ok:false,reason:'Максимум 16 изделий этого типа.'};
 const nextId=k+':'+s.qty[k],d=dim(s,k,id);
 const next={...s,qty:{...s.qty,[k]:s.qty[k]+1},itemOverrides:{...s.itemOverrides,[nextId]:{w:d.w,h:d.h,d:d.d,...(d.color?{color:d.color}:{}),...(d.panelTurn===90?{panelTurn:90}:{})}}};
 const current=layout.placed.map(p=>({...p,manual:true}));
 const p=nearestPanelPose(next,k,nextId,old,current,Math.hypot(s.L,s.W,s.H));
 if(!p)return{ok:false,reason:'На этой поверхности нет свободного места для копии. Переместите панель или выберите другую стену.'};
 next.manualPlacements=[...current,{...p,manual:true}];
 const mounted=layoutTreatment(next).placed;
 if(![...current,p].every(q=>mounted.some(r=>r.id===q.id&&r.zone===q.zone&&Math.hypot(r.x-q.x,r.y-q.y,r.z-q.z)<.001)))return{ok:false,reason:'Копия нарушает расстановку. Ничего не изменено.'};
 return{ok:true,state:next,id:nextId,placement:p,duplicated:true};
}
export function recolorTreatmentGroup(s,id,color,all=true){
 const k=idKey(id);if(!specs[k]||!/^#[0-9a-f]{6}$/i.test(color)||!layoutTreatment(s).placed.some(p=>p.id===id))return{ok:false,reason:'Выберите изделие и допустимый цвет.'};
 const keys=['side','front','rear'].includes(k)?['side','front','rear']:[k],itemOverrides={...s.itemOverrides};if(!all){itemOverrides[id]={...itemOverrides[id],color};return{ok:true,state:{...s,itemOverrides},id,colorCount:1};}let count=0;
 for(const type of keys)for(let i=0;i<s.qty[type];i++){const key=type+':'+i;itemOverrides[key]={...itemOverrides[key],color};count++;}
 return{ok:true,state:{...s,itemOverrides},id,colorCount:count};
}
export function editTreatment(s,id,overrides={}){
 const layout=layoutTreatment(s),old=layout.placed.find(p=>p.id===id);
 if(!old)return {ok:false,reason:'Изделие не найдено'};
 const k=old.k,prev=dim(s,k,id),entry={...(s.itemOverrides?.[id]||{})};
 for(const a of ['w','h','d'])if(overrides[a]!==undefined){const v=+overrides[a],max=a==='d'||isTube(k)&&a==='w'?1:3;if(!Number.isFinite(v)||v<.05||v>max)return{ok:false,reason:'Некорректный размер изделия.'};entry[a]=v;}
 if(isTube(k)){if(overrides.d!==undefined&&overrides.w===undefined)entry.w=entry.d;entry.d=entry.w??prev.w;}
 if(overrides.color!==undefined){if(!/^#[0-9a-f]{6}$/i.test(overrides.color))return{ok:false,reason:'Некорректный цвет.'};entry.color=overrides.color;}
 if(overrides.panelTurn!==undefined){if(!canRotatePanel(k)||![0,90].includes(+overrides.panelTurn))return{ok:false,reason:'Панель можно повернуть только на 90°.'};entry.panelTurn=+overrides.panelTurn;}
 const next={...s,itemOverrides:{...s.itemOverrides,[id]:entry}},d=dim(next,k,id),point={...old};
 if(overrides.rot!==undefined&&old.zone==='floor'&&['gobo','siteWoodFrame','screen'].includes(k)){if(!Number.isFinite(+overrides.rot))return {ok:false,reason:'Некорректный угол поворота.'};point.rot=+overrides.rot;}
 if(old.zone==='corner')point.y=old.y-prev.h/2+d.h/2;
 let p=snapPlacement(next,k,old.zone,point,id);const current=layout.placed.filter(q=>q.id!==id).map(q=>({...q}));
 const turning=canRotatePanel(k)&&overrides.panelTurn!==undefined&&+overrides.panelTurn!==(s.itemOverrides?.[id]?.panelTurn||0);
 // A 90° turn may require a small slide near an edge or another panel.
 if(turning&&(!p||!valid(next,p,current)))p=nearestPanelPose(next,k,id,old,current,Math.min(.85,Math.max(d.w,d.h)/2+.15));
 if(!p||old.zone==='floor'&&Math.hypot(p.x-old.x,p.z-old.z)>.001)return {ok:false,reason:'Изделие выходит за границы комнаты. Сначала переместите его на свободное место.',placement:{...old,rot:point.rot,panelTurn:entry.panelTurn}};
 if(!valid(next,p,current))return{ok:false,reason:'Изделие задевает другое изделие, мебель, окно или стену.',placement:p};
 next.manualPlacements=[...current,p].map(q=>({...q,manual:true}));
 const result=layoutTreatment(next);
 if(!result.placed.some(q=>q.id===id&&q.manual)||current.some(q=>!result.placed.some(r=>r.id===q.id&&r.zone===q.zone&&Math.hypot(r.x-q.x,r.y-q.y,r.z-q.z)<.001)))return {ok:false,reason:'Изменение нарушает расположение других изделий.',placement:p};
 return {ok:true,state:next,id,placement:p,shifted:turning&&Math.hypot(p.x-old.x,p.y-old.y,p.z-old.z)>.001};
}

// Copy just the physical dimensions to a product family. The standard
// wall-panel product has three historical mounting SKUs (side/front/rear).
// Individually chosen colours/90-degree orientations and floor rotations
// remain untouched; final placement is checked as one transaction.
export const canResizePanelGroup=k=>canRotatePanel(k)||['gobo','siteWoodFrame','screen'].includes(k);
export const panelGroupKeys=k=>['side','front','rear'].includes(k)?['side','front','rear']:canResizePanelGroup(k)?[k]:[];
export const panelGroupCount=(s,k)=>panelGroupKeys(k).reduce((n,id)=>n+(s.qty[id]||0),0);
export function resizePanelGroup(s,id,dimensions={}){
 const layout=layoutTreatment(s),old=layout.placed.find(p=>p.id===id);
 if(!old||!canResizePanelGroup(old.k))return{ok:false,reason:'Выберите панель.'};
 const keys=panelGroupKeys(old.k),target=layout.placed.filter(p=>keys.includes(p.k)),count=panelGroupCount(s,old.k);
 if(target.length!==count)return{ok:false,reason:'Сначала разместите все панели этого типа. Неразмещённые панели не были изменены.'};
 const edited={};for(const a of ['w','h','d']){const v=dimensions[a]===undefined?dim(s,old.k,id)[a]:+dimensions[a];if(!Number.isFinite(v)||v<.05||v>(a==='d'?1:3))return{ok:false,reason:'Некорректный размер панели.'};edited[a]=v;}
 const overrides={...s.itemOverrides};
 for(const p of target)overrides[p.id]={...overrides[p.id],...edited};
 const next={...s,itemOverrides:overrides},untouched=layout.placed.filter(p=>!keys.includes(p.k)).map(q=>({...q})),changed=[];
 for(const p of target){
  const q=snapPlacement(next,p.k,p.zone,p,p.id);
  const moved=q&&(p.zone==='ceiling'||p.zone==='floor'?Math.hypot(q.x-p.x,q.z-p.z):['left','right'].includes(p.zone)?Math.hypot(q.y-p.y,q.z-p.z):Math.hypot(q.x-p.x,q.y-p.y))>.001;
  if(!q||moved)return{ok:false,reason:'Не все панели помещаются на прежних местах. Переместите панели или уменьшите размер; ничего не изменено.'};
  if(!valid(next,q,[...untouched,...changed]))return{ok:false,reason:'Панели новых размеров пересекаются с изделиями, мебелью или окном. Ничего не изменено.'};
  changed.push(q);
 }
 next.manualPlacements=[...untouched,...changed].map(q=>({...q,manual:true}));
 const result=layoutTreatment(next),expected=[...untouched,...changed];
 if(expected.some(q=>!result.placed.some(r=>r.id===q.id&&r.zone===q.zone&&Math.hypot(r.x-q.x,r.y-q.y,r.z-q.z)<.001)))return{ok:false,reason:'Изменение нарушает расположение изделий. Ничего не изменено.'};
 return{ok:true,state:next,id,placement:changed.find(q=>q.id===id),count};
}
