import {speakerCatalog} from './speaker-catalog.js';
import {filterSpeakers,speakerWays} from './speaker-visuals.js';
// One recognisable representative per brand + studio crossover topology, or
// per brand + Hi-Fi form factor. Full records remain searchable and saved IDs
// are never migrated to a different loudspeaker.
const preferred=[
 'genelec-8030c','genelec-8341a','yamaha-hs7','adam-t7v','adam-a77h','krk-rokit5-g5','jbl-305p-mkii','kali-lp6-v2','kali-in8-v2',
 'focal-solo6','focal-alpha65-evo','focal-shape-twin','focal-trio6','focal-trio6-st6','dynaudio-lyd7','neumann-kh120-ii','neumann-kh310-ii','mackie-mr624',
 'pmc6','pmc6-2','pmc-prodigy1','pmc-prodigy5','pmc-6','pmc-6-2','pmc-result6','pmc-8-2','pmc-6-3','dutch-dutch-8c','wilson-tunetot','wilson-sabrinax','wilson-sabrina-v',
 'focal-theva-n1','focal-theva-n3','focal-aria-evo-x-n1','focal-aria-evo-x-n3',
 'kef-ls50-meta','kef-r7-meta','bw-606-s3','bw-703-s3','dali-oberon3','dali-oberon7','monitor-audio-silver100-7g','monitor-audio-silver300-7g',
 'polk-es20','polk-es60','q-acoustics-3030i','q-acoustics-3050i','elac-db63','elac-df63','wharfedale-diamond-12-2','wharfedale-diamond-12-3',
 'klipsch-rp600m-ii','klipsch-rp8000f-ii'
];
const ranks=new Map(preferred.map((id,i)=>[id,i]));
export const compactGroupKey=r=>[r.category,r.brand,r.type==='tower'?'tower':'stand',r.category==='studio'?(speakerWays(r)===3?3:speakerWays(r)?2:'unknown'):''].join('|');
export function speakerShortlist(filters={},selectedId='',all=false){
 const rows=filterSpeakers(filters);if(all)return rows;
 const groups=new Map();
 for(const r of rows){const key=compactGroupKey(r),g=groups.get(key)||[];g.push(r);groups.set(key,g);}
 return Array.from(groups.values()).map(group=>{
  const selected=group.find(x=>x.id===selectedId);
  if(selected)return selected;
  return group.slice().sort((a,b)=>(a.category==='studio'?(speakerWays(a)===2.5?1:0)-(speakerWays(b)===2.5?1:0):0)||(ranks.get(a.id)??1000)-(ranks.get(b.id)??1000)||(+!!b.dimensions)-(+!!a.dimensions)||Math.abs(a.wooferInches-6.5)-Math.abs(b.wooferInches-6.5)||a.id.localeCompare(b.id))[0];
 });
}
export const compactCatalogCount=()=>speakerShortlist().length;
