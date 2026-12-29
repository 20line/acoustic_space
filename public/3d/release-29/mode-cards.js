import {modes,level,rt60,modalDecay,responseKey} from './model.js';
const groupCache=new Map(),detailCache=new Map();
export function modeGroups(s,filter='axial'){
 const key=[s.W,s.L,s.H,s.temp,filter].join('|');if(groupCache.has(key))return groupCache.get(key);
 const groups=[];for(const m of modes(s,250)){if(filter==='axial'&&m.order!==1)continue;const prior=groups.at(-1);if(prior&&Math.abs(m.f-prior.f)<=.35){prior.members.push(m);prior.f=prior.members.reduce((a,x)=>a+x.f,0)/prior.members.length;}else groups.push({id:m.x+'-'+m.y+'-'+m.z,f:m.f,members:[m]});}
 groupCache.set(key,groups);if(groupCache.size>20)groupCache.delete(groupCache.keys().next().value);return groups;
}
const preparation=s=>({ms:modes(s,300),rt:rt60(s)});
export function estimateModeCards(s,groups){
 const key=responseKey(s,false,false)+'|'+groups.map(g=>g.id).join(',');if(detailCache.has(key))return detailCache.get(key);
 const prep=preparation(s),results=groups.map(g=>{
  const span=Math.max(2,g.f*.045),lo=Math.max(5,g.f-span),hi=g.f+span,samples=Array.from({length:9},(_,i)=>lo+(hi-lo)*i/8).map(f=>({f,db:level(s,f,s.ear,false,prep)}));
  const exact=level(s,g.f,s.ear,false,prep),base=(samples[0].db+samples.at(-1).db)/2;
  const inner=samples.slice(1,-1),peak=inner.reduce((a,b)=>a.db>b.db?a:b),nullPoint=inner.reduce((a,b)=>a.db<b.db?a:b);
  const rise=peak.db-base,dip=base-nullPoint.db;
  const kind=rise>=2&&peak.db>=samples[0].db+.7&&peak.db>=samples.at(-1).db+.7&&rise>=dip?'peak':dip>=2&&nullPoint.db<=samples[0].db-.7&&nullPoint.db<=samples.at(-1).db-.7?'null':'flat';
  const extremum=kind==='peak'?peak:kind==='null'?nullPoint:{f:g.f,db:exact};
  return {...g,exact,kind,extremum,prominence:kind==='peak'?rise:kind==='null'?-dip:0,decay:Math.max(...g.members.map(m=>modalDecay(s,m))),bareDecay:Math.max(...g.members.map(m=>modalDecay(s,m,true))),points:samples};
 });
 detailCache.set(key,results);if(detailCache.size>20)detailCache.delete(detailCache.keys().next().value);return results;
}
export function localModeCurve(s,group){
 const prep=preparation(s),span=Math.max(5,group.f*.14),lo=Math.max(5,group.f-span),hi=Math.min(300,group.f+span);
 const points=Array.from({length:41},(_,i)=>lo+(hi-lo)*i/40).map(f=>({f,db:level(s,f,s.ear,false,prep)}));return {lo,hi,points};
}

// A mode group's identity is its exact physical mode indices, not its rounded
// displayed frequency or current position in the filtered/paginated list.
export function modeSelectionKey(group){
 return group.members.map(m=>[m.x,m.y,m.z].join('-')).sort().join('_');
}
export const modeSelectionColors=Object.freeze(['#f6ba72','#75d7ec','#e3a9ed','#b8e288','#e8a4ab','#93acf9','#f6de7c','#6dd6b6','#c4b5ff','#ff997d','#b3dcfa','#e9c9b0']);
export const modeSelectionLimit=modeSelectionColors.length;

export function resolveModeSelections(s,keys){
 const lookup=new Map([...modeGroups(s,'all'),...modeGroups(s,'axial')].map(g=>[modeSelectionKey(g),g]));
 const groups=[],seen=new Set();for(const key of keys||[]){const g=lookup.get(key);if(!g||seen.has(key))continue;seen.add(key);groups.push(g);if(groups.length===modeSelectionLimit)break;}
 return groups;
}
const comparisonCache=new Map();
/**
 * Compute a single true normalized full-system response over the chosen modes.
 * Markers locate physical mode frequencies. This isn't summing independently
 * normalized local curves or implying each mode makes an isolated dB contribution.
 */
export function selectedModesCurve(s,groups){
 if(!groups?.length)return null;
 const chosen=groups.slice(0,modeSelectionLimit);
 const key=responseKey(s,false,false)+'|selected:'+chosen.map(modeSelectionKey).join('_');
 if(comparisonCache.has(key))return comparisonCache.get(key);
 if(chosen.length===1){const data={...localModeCurve(s,chosen[0]),markers:[{f:chosen[0].f,key:modeSelectionKey(chosen[0]),color:modeSelectionColors[0]}]};comparisonCache.set(key,data);if(comparisonCache.size>12)comparisonCache.delete(comparisonCache.keys().next().value);return data;}
 const spans=chosen.map(g=>Math.max(5,g.f*.14)),lo=Math.max(5,Math.min(...chosen.map((g,i)=>g.f-spans[i]))),hi=Math.min(300,Math.max(...chosen.map((g,i)=>g.f+spans[i])));
 // Shared log grid plus denser exact samples around each checked mode.
 const freqs=new Set(Array.from({length:121},(_,i)=>lo*(hi/lo)**(i/120)));
 for(const g of chosen){const span=Math.max(2,g.f*.045);for(let i=-6;i<=6;i++){const f=g.f+span*i/6;if(f>=lo&&f<=hi)freqs.add(f);}}
 const prep=preparation(s),points=[...freqs].sort((a,b)=>a-b).map(f=>({f,db:level(s,f,s.ear,false,prep)}));
 const data={lo,hi,points,markers:chosen.map((g,i)=>({f:g.f,key:modeSelectionKey(g),color:modeSelectionColors[i]}))};
 comparisonCache.set(key,data);if(comparisonCache.size>12)comparisonCache.delete(comparisonCache.keys().next().value);return data;
}
