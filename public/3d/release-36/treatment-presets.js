import {officeTarget} from './office.js';
import {specs,dim,rt60,decayEstimate,normalize,clamp} from './model.js';
import {layoutTreatment} from './treatment-layout.js';
import {wallRoles,rearClearance} from './orientation.js';
import {practicalTarget,parallelCoverage} from './acoustic-recommendations.js';

export const treatmentTarget=s=>practicalTarget(s).goal;
const zero=()=>Object.fromEntries(Object.keys(specs).map(k=>[k,0]));
const pairCap=n=>Math.min(16,Math.max(2,2*Math.ceil(n/2)));
function score(rt,low,target){
 // Low-frequency decay is indicative (not a diffuse-field RT certification);
 // use it as one modest target, rather than choosing panels solely from 500Hz RT.
 const vals=[low,rt[0],rt[1],rt[2],rt[3]],desired=[target*1.7,target*1.4,target*1.15,target,target];
 return vals.reduce((sum,v,j)=>{const ratio=Math.log(v/desired[j]);return sum+(ratio>0?ratio**2:.5*ratio**2)*[.12,.15,.18,.33,.22][j]},0);
}
function modularDimensions(s,k,dimensions,sizing){
 // Existing custom sizing is never silently altered. For suggested standard modules,
 // leave 4cm installation clearance and use individually transportable sections.
 if(!dimensions[k]||Number(dimensions[k].h)===sizing[k]){
  const n=clamp(Math.round((s.H-.04)/1),2,4);
  // Do not propose long one-piece towers in unusually high rooms.
  const height=Math.min(1.20,Math.floor((s.H-.04)/n*100+1e-7)/100);
  const d=dim(s,k);dimensions[k]={w:d.w,h:height,d:d.d};sizing[k]=height;
  return n;
 }
 return clamp(Math.floor((s.H-.04)/dim(s,k).h+1e-7),0,4);
}
/**
 * Adaptive preliminary treatment, not an engineering specification.
 * Quantities depend on room geometry, existing surface absorption and modeled RT60.
 * Counts represent individual physical modules. Every accepted item must fit the
 * same solver that builds the image and the acoustic response.
 */
export function presetTreatment(input,key,{resetDimensions=false}={}){
 // A deliberate preset choice is a new kit, not an edit of the previous kit.
 // Room/material changes can still recompute the existing adaptive preset without
 // silently discarding user dimensions. Explicit reset is opt-in by the UI.
 const s=resetDimensions?normalize({...input,dimensions:{},presetSizing:{},manualPlacements:[],itemOverrides:{}}):input;
 const qty=zero(),dimensions={...s.dimensions},presetSizing={...(s.presetSizing||{})};
 if(key==='bare'||!['basic','opt','max','free'].includes(key))return {qty,dimensions,presetSizing,manualPlacements:[],itemOverrides:s.itemOverrides||{}};
 if(s.type==='office'){
  const goal=officeTarget(s),target=key==='basic'?goal.high*1.10:key==='max'?goal.low+.025:key==='free'?goal.high:goal.goal;
  const ceilingArea=dim(s,'ceiling').w*dim(s,'ceiling').h,wallArea=dim(s,'side').w*dim(s,'side').h,area=s.W*s.L;
  const limits=key==='free'?{gobo:Math.min(16,Math.max(2,Math.ceil(area/4))),screen:Math.min(4,Math.max(1,Math.ceil(area/18)))}:{ceiling:Math.min(16,Math.max(2,Math.ceil(area*(key==='basic'?.24:.65)/ceilingArea))),side:Math.min(16,Math.max(2,Math.ceil(2*s.L*s.H*.25/wallArea))),rear:Math.min(16,Math.max(2,Math.ceil(s.W*s.H*.22/wallArea))),front:Math.min(16,Math.max(2,Math.ceil(s.W*s.H*.22/wallArea))),...(key==='max'?{gobo:Math.min(6,Math.max(2,Math.ceil(area/8)))}:{})};
  const score=q=>{const candidate=normalize({...s,qty:q,dimensions,presetSizing,manualPlacements:[],itemOverrides:{}}),layout=layoutTreatment(candidate);if(layout.unplaced.length)return null;const rt=rt60(candidate),mid=(rt[2]+rt[3])/2,high=(rt[3]+rt[4])/2;return {mid,score:.7*Math.max(0,Math.log(mid/target))+.3*Math.max(0,Math.log(high/target))};};
  let current=score(qty);if(!current)return {qty,dimensions,presetSizing,manualPlacements:[],itemOverrides:{}};
  // Office priority is distributed absorbers and separation, not resonant bass traps.
  for(let i=0;i<48&&current.mid>target;i++){
   let best=null;for(const [k,max] of Object.entries(limits)){if(qty[k]>=max)continue;const q={...qty,[k]:qty[k]+1},r=score(q);if(!r||r.mid<goal.low*.83)continue;let merit=(current.score-r.score)*(k==='ceiling'?1.5:1)/(1+.035*qty[k]);if(merit>.0001&&(!best||merit>best.merit))best={q,r,merit};}
   if(!best)break;Object.assign(qty,best.q);current=best.r;
  }
  return {qty,dimensions,presetSizing,manualPlacements:[],itemOverrides:{}};
 }
 const area=s.W*s.L,roles=wallRoles(s),wallSpan=key=>roles[key].reduce((n,z)=>n+(z==='left'||z==='right'?s.L:s.W),0),goal=practicalTarget(s),baseTarget=goal.goal,target=baseTarget*({basic:1.30,opt:1,max:.92,free:1.15}[key]);
 const floorRT=Math.max(.22,goal.low*.85);
 const normal=q=>normalize({...s,qty:q,dimensions,presetSizing,manualPlacements:[]});
 const evaluate=q=>{const state=normal(q),layout=layoutTreatment(state);if(layout.unplaced.length)return null;const rt=rt60(state),low=decayEstimate(state,63),parallel=parallelCoverage(state,layout.placed);
  // A separate coverage penalty favours distribution across all three
  // parallel-axis paths; it is not a prediction of the echo amplitude.
  const penalty=parallel.pairs.reduce((sum,p)=>sum+Math.max(0,p.uncoveredFraction-.45)**2,0)/3;
  return {state,layout,rt,low,parallel,score:score(rt,low,target)+.22*penalty};};
 let current=evaluate(qty);
 if(!current)return {qty,dimensions,presetSizing,manualPlacements:[],itemOverrides:s.itemOverrides||{}};
 // First-control bass in the corners (four single modules for Basic; stacked
 // custom-height modules for optimum and maximum). Tube Trap is self-supporting.
 const bass=key==='max'&&specs.tubeMembrane?'tubeMembrane':key==='max'||key==='free'?'tube':'trap';
 // A freestanding stack must be built from individual transportable modules;
 // its actual joining/stability (especially no-drill) must be checked on site.
 const levels=key==='opt'||key==='max'||key==='free'?modularDimensions(s,bass,dimensions,presetSizing):1;
 const bassNum=levels*4;
 function add(k,n){if(n<1||qty[k]+n>16)return false;const q={...qty,[k]:qty[k]+n},next=evaluate(q);if(!next)return false;
  // A tiny already-damped room does not need an excessive wall of absorption.
  // Keep the intended low-frequency treatment where possible, but stop before
  // creating an overdry modeled studio in order to maximize product count.
  if(Math.min(next.rt[2],next.rt[3])<floorRT&&Math.min(next.rt[2],next.rt[3])<Math.min(current.rt[2],current.rt[3])-.01)return false;
  qty[k]+=n;current=next;return true;
 }
 // Ensure immediate first reflections have a valid symmetric placement when possible.
 if(key==='free'){
  const n=area>=35?4:2;
  if(!add('gobo',n)&&n>2)add('gobo',2);
 }
 if(levels>0){
  for(let remaining=bassNum;remaining>=4;remaining-=4)if(add(bass,remaining))break;
  if(!qty[bass])add(bass,2);
 }
 if(key!=='free'){
  // First stage: first-reflection pairs PLUS independent wall directions.
  // Never claim that two panels at the mirror points control the entire room.
  const reflectionPairs=area>=35?4:2;
  for(let n=reflectionPairs;n>=2;n-=2)if(add('side',n))break;
  // Reserve centred rear-wall diffusion and, in spacious rooms, ceiling
  // diffusion before filling the rear wall with broadband absorbers.
  // A useful listening distance and actual footprint remain mandatory.
  if(key==='max'&&area>=20&&rearClearance(s)>=1.5){
   const n=area>=35&&s.H>=2.6?6:4;
   for(let q=n;q>=2;q-=2)if(add('diffuser',q))break;
  }
  // Preserve a separate tuned/broad low-frequency treatment option before
  // the available wall surface is filled with ordinary broadband panels.
  if(key==='max'&&area>=20&&current.low>baseTarget*1.6){
   if(!add('membraneMulti',2))add('genvoice',2);
   else if(area>=35&&current.low>baseTarget*1.6)add('genvoice',2);
  }
  // A small cloud may be sufficient for the two listening-point rays, but
  // a reflective floor-ceiling pair requires a broader pilot distribution.
  const vertical=current.parallel.pairs.find(p=>p.id==='y'),ceilingUnit=dim(s,'ceiling').w*dim(s,'ceiling').h;
  const ceilingPilot=vertical.risk==='high'?pairCap(Math.max(2,(vertical.areaM2*.12-vertical.coveredM2)/ceilingUnit)):2;
  if(key!=='basic'||area>=25||vertical.risk==='high')for(let n=ceilingPilot;n>=2;n-=2)if(add('ceiling',n))break;
  // BBC guidance: a second wall direction is essential in a rectangular
  // reflective room. Rear wall is safe even if cinema front is reserved.
  const rearUnit=dim(s,'rear').w*dim(s,'rear').h,wallPair=current.parallel.pairs.filter(p=>p.id!=='y'&&p.walls.some(w=>roles.rear.includes(w))).sort((a,b)=>b.uncoveredM2-a.uncoveredM2)[0];
  if(wallPair?.risk==='high'&&current.rt[2]>goal.low+.025){const pilot=pairCap(Math.max(2,(wallPair.areaM2*.12-wallPair.coveredM2)/rearUnit));for(let n=pilot;n>=2;n-=2)if(add('rear',n))break;}
  if(key==='max'&&s.type!=='cinema'&&current.score>.1)add('front',2);
 }
 let caps=key==='free'?{gobo:pairCap(area/3.5),screen:pairCap(area/12)}:
  {side:pairCap(area/(key==='basic'?5.0:2.7)),ceiling:pairCap(Math.max(area/(key==='basic'?8:4.5),s.floor==='carpet'?0:area*(key==='basic'?.20:.32)/Math.max(.05,dim(s,'ceiling').w*dim(s,'ceiling').h))),front:s.type==='cinema'?0:pairCap(wallSpan('front')/(key==='basic'?1.5:.85)),rear:pairCap(wallSpan('rear')/(key==='basic'?1.4:.75))};

 // Keep budget tiers meaningful: Basic is a modest first stage, Maximum can
 // approach the lower reverberation goal but never fills impossible slots.
 if(key==='basic'){caps.front=Math.max(qty.front,Math.min(4,caps.front));caps.rear=Math.max(qty.rear,Math.min(6,caps.rear));}
 if(key==='opt'||key==='max'){caps.genvoice=pairCap(area/9);caps.membraneMulti=pairCap(area/11);}
 if(key==='max'&&specs.tallPanel&&s.H>=2.45&&area>=25)caps.tallPanel=pairCap(area/9);
 if(key==='opt'||key==='max'){const far=rearClearance(s)>=1.5;
  // Diffusion is deliberately a separate choice, not a way to artificially
  // meet a decay target. Add a matched pair only when rear listening distance permits it.
  if(far&&key==='max'&&area>=20&&!qty.diffuser)add('diffuser',2);
 }
 // Search bounded pair steps. Improvement in decay target determines quantity,
 // mild diversity penalty avoids arbitrarily covering one wall with everything.
 for(let iteration=0;iteration<36;iteration++){
  let best=null;
  for(const [k,max] of Object.entries(caps)){
   if(qty[k]+2>max)continue;
   // For free-standing treatment, add a known GOBO pair before large screens:
   // optional screen leaves get their own explicit SKU and unit price.
   if(k==='screen'&&qty.gobo<Math.min(6,caps.gobo))continue;
   const q={...qty,[k]:qty[k]+2},next=evaluate(q);if(!next||Math.min(next.rt[2],next.rt[3])<floorRT)continue;
   const gain=current.score-next.score;
   if(gain<=.001)continue;
   // A shallow membrane may provide comparable benefit with less room
   // projection. Prefer acoustic score per depth burden (weak square-root
   // factor), not SKU quotas or fabricated prices. A demonstrated gain and
   // the exact geometry solver remain required.
   const depthBurden=k==='genvoice'||k==='membraneMulti'?Math.sqrt(dim(next.state,k).d/.15):1;
   const merit=gain/(depthBurden*(1+.08*qty[k]+(k==='screen'?.2:0)));
   if(!best||merit>best.merit)best={q,next,merit};
  }
  // A greedy choice can fill a wall's upper edges and make a larger ceiling
  // array impossible. When still substantially too reverberant, try a bounded
  // pair substitution instead of stopping at the first infeasible addition.
  if(!best&&key!=='free'&&current.rt[2]>goal.high+.05&&current.parallel.pairs.find(p=>p.id==='y').risk==='high'){
   for(const src of ['front','rear','side'])if(qty[src]>=4)for(const step of [2,4]){
    if(qty.ceiling+step>caps.ceiling)continue;
    const q={...qty,[src]:qty[src]-2,ceiling:qty.ceiling+step},next=evaluate(q);
    if(!next||Math.min(next.rt[2],next.rt[3])<floorRT)continue;
    const gain=current.score-next.score;
    if(gain>.001&&(!best||gain>best.merit))best={q,next,merit:gain};
   }
  }
  if(!best)break;
  Object.assign(qty,best.q);current=best.next;
 }
 return {qty,dimensions,presetSizing,manualPlacements:[],itemOverrides:s.itemOverrides||{}};
}
