/* Explicit, reversible joint layout. Physical positions only; no deletion or
   inferred measured acoustics. Automatic mode may move existing manual pins. */
import * as M from './model.js';
import {furnitureBounds,furnitureLayout,normalizeFurniture} from './furniture.js';
import {layoutTreatment,bounds,blocksDirectSound} from './treatment-layout.js';
import {orientedFurniture,orientedAabb,toLocal,wallRoles} from './orientation.js';
import {speakerGeometry} from './speaker-geometry.js';

const overlap=(a,b,g=.025)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+g&&Math.abs(a.z-b.z)<(a.d+b.d)/2+g;
const box3=b=>[b.x-b.w/2,b.x+b.w/2,0,b.h,b.z-b.d/2,b.z+b.d/2];
const intersects=(a,b,g=.012)=>[0,2,4].every(i=>a[i+1]+g>b[i]&&b[i+1]+g>a[i]);
const pointDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const equipment=s=>{
 const arr=['Ls','Rs'].map(k=>({...s[k],w:speakerGeometry(s,k).radius*2,d:speakerGeometry(s,k).radius*2,h:s.H}));
 if(s.system==='2.1')arr.push({...s.sub,w:.62,d:.62,h:.48});
 for(const k of ['seat',s.type==='studio'?'desk':s.type==='hifi'?'rack':null])if(k)arr.push({...orientedAabb(orientedFurniture(s,k)),h:1.2});
 return arr;
};
const exact=(a,b)=>a.zone===b.zone&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.001&&Math.abs((a.rot||0)-(b.rot||0))<.001;
function pinValid(s,layout,pin){const p=layout.placed.find(q=>q.id===pin.id);return !!p&&p.manual&&exact(p,pin);}
function evaluate(s,items,pins,avoidDirect){
 const furniture=furnitureLayout(s),treatment=layoutTreatment(s),blocked=[];
 const a=equipment(s);
 for(const p of furniture.placed){const b=furnitureBounds(p),bb=box3(b);if(a.some(q=>overlap(q,b))||treatment.placed.some(q=>intersects(bb,bounds(s,q))))blocked.push(p.id);
  if(avoidDirect&&blocksDirectSound(s,bb))blocked.push(p.id);
 }
 for(const p of treatment.placed)if(avoidDirect&&p.zone==='floor'&&blocksDirectSound(s,bounds(s,p)))blocked.push(p.id);
 for(const p of pins)if(!pinValid(s,treatment,p))blocked.push(p.id);
 if(s.system==='2.1'&&M.stereoSubConflict(s))blocked.push('sub');
 const missing=[...furniture.unplaced,...treatment.unplaced].map(p=>p.id);
 // Keep every original furniture item and acoustic SKU; don't deem invisible items valid.
 for(const p of items)if(!furniture.placed.some(q=>q.id===p.id))missing.push(p.id);
 return [...new Set([...blocked,...missing])];
}
function rearrangeFurniture(s,items,reserveAutomatic=true){
 const placed=[],unplaced=[],roles=wallRoles(s),equip=equipment(s),
  obstacles=layoutTreatment(s).placed.filter(p=>reserveAutomatic||p.manual||p.zone==='corner').map(p=>bounds(s,p)),rays=[...M.reflections(s,s.Ls),...M.reflections(s,s.Rs)].filter(r=>r.valid&&r.id!=='floor'&&r.id!=='ceiling');
 // Tall/bulky pieces receive the limited perimeter first. Fixed acoustic
 // objects are reservations rather than being hidden to make furniture fit.
 for(const item of [...items].sort((a,b)=>b.w*b.d*Math.max(1,b.h)-a.w*a.d*Math.max(1,a.h))){
  let best=null,score=Infinity;
  for(const rotation of [0,90,180,270]){
   const b=furnitureBounds({...item,rotation});if(b.w>s.W-.05||b.d>s.L-.05||b.h>s.H)continue;
   const x0=b.w/2+.03,x1=s.W-b.w/2-.03,z0=b.d/2+.03,z1=s.L-b.d/2-.03;
   const xs=[x0,x1,s.W/2],zs=[z0,z1,s.L/2];
   for(let x=x0;x<x1;x+=.25)xs.push(x);for(let z=z0;z<z1;z+=.25)zs.push(z);
   for(const x of xs)for(const z of zs){
    if(x<x0-1e-8||x>x1+1e-8||z<z0-1e-8||z>z1+1e-8)continue;
    const edge=[z-z0,x-x0,z1-z,x1-x],face=rotation/90,near=Math.min(...edge),wall=['front','left','rear','right'][edge.indexOf(near)];
    const candidate={...item,x,z,rotation,placement:near<.06?wall:'free'},f=furnitureBounds(candidate),bb=box3(f);
    if(equip.some(q=>overlap(q,f))||placed.some(q=>overlap(furnitureBounds(q),f))||obstacles.some(q=>intersects(bb,q))||blocksDirectSound(s,bb))continue;
    const cabinet=['wardrobe','bookshelf','desk','sofa','cornerSofa'].includes(item.kind);
    const reflectionPenalty=rays.reduce((n,r)=>n+(r.point.y<f.h+.1&&Math.abs(r.point.x-x)<f.w/2+.35&&Math.abs(r.point.z-z)<f.d/2+.35?4:0),0);
    // Preserve the critical stereo area and prefer rear/perimeter
    // locations, even if a manually cluttered starting position was central.
    const v=toLocal(s,candidate).v,ev=toLocal(s,s.ear).v;
    const q=near*8+(cabinet?edge[face]*2:0)+(roles.front.includes(wall)?2:0)+Math.max(0,ev-v)*.4+reflectionPenalty+pointDist(candidate,item)*.015;
    if(q<score){score=q;best=candidate;}
   }
  }
  if(best)placed.push(best);else unplaced.push(item.id);
 }
 return {placed:items.map(p=>placed.find(q=>q.id===p.id)||p),unplaced};
}
export function optimizeJoint(input,{moveFurniture=true,moveTreatment=true}={}){
 const source=M.normalize(input),items=normalizeFurniture(source),pins=moveTreatment?[]:source.manualPlacements;
 const base={...source,furniture:moveFurniture?[]:items,manualPlacements:pins};
 const optimum=M.optimize(base);
 // In a difficult room a preset can provide room for more of the retained
 // objects than the numerically best acoustic-only candidate.
 const candidates=[optimum?.s,...['classic','living','close'].map(k=>M.placement(base,k))].filter(Boolean);
 let missing=items.map(p=>p.id),best=null;
 for(const candidate of candidates)for(const reserve of (moveFurniture&&moveTreatment?[true,false]:[true])){
  let n={...candidate,qty:{...source.qty},manualPlacements:pins,furniture:moveFurniture?[]:items};
  if(moveFurniture){const rearranged=rearrangeFurniture(n,items,reserve);if(rearranged.unplaced.length){missing=rearranged.unplaced;continue;}n.furniture=rearranged.placed;}
  n=M.normalize(n);
  const errors=evaluate(n,items,pins,moveFurniture||moveTreatment);
  const g=M.stereoGeometry(n);
  if(g.angle<45||g.angle>75||Math.abs(g.l-g.r)>.15||g.behind<.6||!M.speakerClear(n))errors.push('stereo');
  if(errors.length){missing=errors;continue;}
  // Place treatment in the actual final room, not in an empty score proxy.
  const values=M.curve(n,false,false,40).map(p=>p.db),avg=values.reduce((a,b)=>a+b,0)/values.length;
  const rms=Math.sqrt(values.reduce((a,b)=>a+(b-avg)**2,0)/values.length),score=rms+Math.abs(g.angle-60)*.11+.12*Math.max(0,-Math.min(...values)-8);
  if(!best||score<best.score)best={state:n,score,rms};
 }
 if(!best)return {ok:false,state:source,unplaced:missing,reason:'Не найдено допустимое совместное размещение всех изделий и мебели без препятствий прямому звуку; уменьшите количество или габариты предметов.',count:optimum?.count||0};
 const final=best.state,before=layoutTreatment(source).placed,after=layoutTreatment(final).placed;
 return {ok:true,...best,count:optimum?.count||0,stereoCount:optimum?.stereoCount||0,subCount:optimum?.subCount||0,unplaced:[],
 movedFurniture:final.furniture.filter(p=>{const a=items.find(q=>q.id===p.id);return pointDist(a,p)>.001||p.rotation!==a.rotation;}).length,
 movedTreatment:after.filter(p=>{const a=before.find(q=>q.id===p.id);return !a||!exact(a,p);}).length};
}
