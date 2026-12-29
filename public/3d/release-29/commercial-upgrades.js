import {normalize,dim,specs,acousticLayout,decayEstimate,responseKey,estimate} from './model.js';
import {rearClearance} from './orientation.js';

// Quote alternatives must not introduce impossible geometry or unknown prices
// into an apparently final total. A trial configuration never changes state.
const cache=new Map();
const keep=(k,v)=>{if(cache.size>=36)cache.delete(cache.keys().next().value);cache.set(k,v);return v};
const count=(layout,k)=>layout.placed.filter(p=>p.k===k).length;
const unchanged=(source,a,b,ignore)=>Object.keys(source.qty).every(k=>ignore.includes(k)||count(a,k)<=count(b,k));
const bands=(s,target)=>[63,125].map(f=>({f,before:decayEstimate(s,f),after:decayEstimate(target,f)}));
export function tubeUpgrade(s,kind='tube'){
 const source=normalize(s);if(!['tube','tubeMembrane'].includes(kind)||!specs[kind])return null;
 const key=kind+'|'+responseKey(source,false,false)+'|'+JSON.stringify(source.prices);
 if(cache.has(key))return cache.get(key);
 // The higher-tier membrane option also upgrades ordinary existing tubes.
 const from=source.qty.trap?'trap':kind==='tubeMembrane'&&source.qty.tube?'tube':null;
 const nMax=from?Math.min(source.qty[from],16-source.qty[kind]):0;
 if(nMax<1)return keep(key,null);
 const baseline=acousticLayout(source),count0=baseline.placed.length;
 const old=dim(source,from),tube=dim(source,kind),oldTraps=count(baseline,from),oldTubes=count(baseline,kind);
 const max=Math.min(nMax,oldTraps);
 let result=null;
 for(let n=max;n>=1;n--){
  // Same module height preserves installable stacked modules; never resize
  // Tube Traps that already exist in the user's project.
  const dimensions={...source.dimensions,...(!source.qty[kind]?{[kind]:{w:tube.w,h:old.h,d:tube.w}}:{})};
  const qty={...source.qty,[from]:source.qty[from]-n,[kind]:source.qty[kind]+n};
  const manualPlacements=(source.manualPlacements||[]).filter(p=>!p.id.startsWith(from+':')||Number(p.id.split(':')[1])<qty[from]);
  const target=normalize({...source,qty,dimensions,manualPlacements,treatmentPreset:''});
  const l=acousticLayout(target),placedTubes=count(l,kind),placedTraps=count(l,from);
  if(l.placed.length<count0||l.unplaced.length>baseline.unplaced.length||placedTubes<oldTubes+n||placedTraps<oldTraps-n)continue;
  if(!unchanged(source,baseline,l,[from,kind]))continue;
  const before=estimate(source),after=estimate(target),delta=source.prices[kind]>0&&source.prices[from]>0?n*(source.prices[kind]-source.prices[from]):null;
  result={state:target,kind,sourceKind:from,count:n,delta,trapPrice:source.prices[from]||null,tubePrice:source.prices[kind]||null,beforeKnown:before.sum,afterKnown:after.sum,unknown:after.missing>0,bands:bands(source,target),placed:l.placed.length};
  break;
 }
 return keep(key,result);
}
/** Add a physically feasible demonstration product without displacing other
 * installed treatment. No price or scattering coefficient is fabricated. */
export function productTrial(s,kind,number=2){
 const source=normalize(s);
 if(!['diffuser','genvoice','membraneMulti','tallPanel','gobo','screen','tube','tubeMembrane'].includes(kind)||!specs[kind])return null;
 const desired=Math.max(1,Math.min(16-source.qty[kind],Math.floor(+number||2)));
 if(source.qty[kind]>=16)return null;
 const key='trial|'+kind+'|'+desired+'|'+responseKey(source,false,false)+'|'+JSON.stringify(source.prices);
 if(cache.has(key))return cache.get(key);
 const base=acousticLayout(source);
 // A rear diffusion array requires distance for reflected sound to develop.
 // If not enough rear distance, the solver may still place suitable ceiling
 // units, but never claim this is a measured scattering benefit.
 for(let n=desired;n>=1;n--){
  const target=normalize({...source,qty:{...source.qty,[kind]:source.qty[kind]+n},treatmentPreset:''});
  const l=acousticLayout(target);
  if(l.unplaced.length>base.unplaced.length||count(l,kind)<count(base,kind)+n||!unchanged(source,base,l,[kind]))continue;
  if(kind==='diffuser'&&rearClearance(source)<1.5&&count(l,kind)>count(base,kind)&&l.placed.filter(p=>p.k==='diffuser'&&p.zone==='ceiling').length<n)continue;
  const before=estimate(source),after=estimate(target);
  return keep(key,{state:target,kind,count:n,delta:source.prices[kind]>0?n*source.prices[kind]:null,unitPrice:source.prices[kind]||null,beforeKnown:before.sum,afterKnown:after.sum,unknown:after.missing>0,bands:bands(source,target),placed:l.placed.length});
 }
 return keep(key,null);
}
