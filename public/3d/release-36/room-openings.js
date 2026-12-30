// Visual room openings for the rectangular calculator. The analytic model is
// still a rectangular approximation; door/window absorption is not measured.
export const roomWalls=['front','right','rear','left'];
export const roomWallLabels={front:'Передняя стена',right:'Правая стена',rear:'Задняя стена',left:'Левая стена'};
const num=(v,d=0)=>Number.isFinite(+v)?+v:d;
const round=v=>Math.round(v*1000)/1000;
export const wallLength=(s,wall)=>['front','rear'].includes(wall)?s.W:s.L;
export function openingBounds(o){return {from:o.offset-o.width/2,to:o.offset+o.width/2,bottom:o.sill,top:o.sill+o.height};}
export function openingDefault(s,type='window',wall='right') {return {type,wall,offset:round(wallLength(s,wall)/2),width:type==='door'?.9:1.2,height:type==='door'?Math.min(2.1,s.H):Math.min(1.2,s.H),sill:type==='door'?0:Math.min(.9,Math.max(0,s.H-1.2))};}
export function validateRoomOpening(s,o,others=[]) {
 if(!o||!roomWalls.includes(o.wall)||!['door','window'].includes(o.type)||![o.offset,o.width,o.height,o.sill].every(Number.isFinite))return 'Укажите стену и корректные размеры.';
 if(o.width<.2||o.height<.2||o.sill<0||o.sill+o.height>s.H+.0001)return 'Проём не помещается по высоте.';
 const b=openingBounds(o),len=wallLength(s,o.wall);if(b.from<.03-1e-7||b.to>len-.03+1e-7)return 'Проём выходит за края стены. Измените ширину или положение.';
 if(others.some(x=>x.id!==o.id&&x.wall===o.wall&&b.from<openingBounds(x).to+.03-1e-7&&b.to>openingBounds(x).from-.03+1e-7))return 'Проёмы на одной стене пересекаются. Выберите другое место.';
 return '';
}
export function normalizeRoomOpenings(raw,s){const rows=[];for(const x of (Array.isArray(raw)?raw:[]).slice(0,24)){if(!x||!/^[a-zA-Z0-9_-]{1,60}$/.test(String(x.id))||rows.some(o=>o.id===x.id))continue;const o={id:x.id,type:x.type,wall:x.wall,offset:round(num(x.offset,NaN)),width:round(num(x.width,NaN)),height:round(num(x.height,NaN)),sill:x.type==='door'?0:round(num(x.sill,NaN))};if(!validateRoomOpening(s,o,rows))rows.push(o);}return rows;}
export function saveRoomOpening(s,values,existingId=null){const rows=normalizeRoomOpenings(s.roomOpenings,s);if(!existingId&&rows.length>=24)return {ok:false,reason:'Лимит 24 проёма.'};let id=existingId||'opening-'+Date.now().toString(36);while(!existingId&&rows.some(x=>x.id===id))id+='x';const o={...values,id,sill:values.type==='door'?0:values.sill};const reason=validateRoomOpening(s,o,rows);if(reason)return {ok:false,reason};return {ok:true,roomOpenings:[...rows.filter(x=>x.id!==id),o],id};}
// Wall-plane treatment footprints are checked against real opening rectangles.
export function blocksOpening(s,p,d){if(!roomWalls.includes(p.zone))return false;const horizontal=['front','rear'].includes(p.zone),pos=horizontal?p.x:p.z,b={from:pos-d.w/2,to:pos+d.w/2,bottom:p.y-d.h/2,top:p.y+d.h/2};return (s.roomOpenings||[]).some(o=>{if(o.wall!==p.zone)return false;const q=openingBounds(o);return b.from<q.to-.001&&b.to>q.from+.001&&b.bottom<q.top-.001&&b.top>q.bottom+.001;});}
// Rectangular wall segments with exact openings; no mesh crosses an opening.
export function wallSegments(s,wall){const len=wallLength(s,wall),opens=(s.roomOpenings||[]).filter(o=>o.wall===wall).sort((a,b)=>a.offset-b.offset),segments=[];const add=(from,to,bottom,top)=>{if(to-from>.002&&top-bottom>.002)segments.push({from,to,bottom,top});};let last=0;for(const o of opens){const b=openingBounds(o);add(last,b.from,0,s.H);add(b.from,b.to,0,b.bottom);add(b.from,b.to,b.top,s.H);last=b.to;}add(last,len,0,s.H);return {segments,opens};}
// The dedicated plan uses centimetres and vertex order front/right/rear/left.
export function roomOpeningsAsPlan(s){return normalizeRoomOpenings(s.roomOpenings,s).map(o=>{const wall=roomWalls.indexOf(o.wall),along=wall===0||wall===2,x=along?o.offset:wall===1?s.W:0,z=along?wall===0?0:s.L:o.offset;return {id:o.id,type:o.type,label:o.type==='door'?'Дверь':'Окно',x:round(x*100),z:round(z*100),w:o.width*100,d:o.type==='door'?12:14,h:o.height*100,y:o.sill*100,angle:[0,90,180,270][wall],wall,note:''};});}
export function roomPlanMatches(s,p){const v=p?.vertices;if(!v||v.length!==4)return false;return [[0,0],[s.W*100,0],[s.W*100,s.L*100],[0,s.L*100]].every(([x,z],i)=>Math.abs(v[i].x-x)<1.1&&Math.abs(v[i].z-z)<1.1);}

export function roomOpeningsFromPlan(s,p){if(!roomPlanMatches(s,p)||p.ceiling?.kind!=='flat')return null;const rows=(p.items||[]).filter(i=>['door','window'].includes(i.type)).map(i=>{let wall=roomWalls[i.wall];if(!wall){const d=[Math.abs(i.z),Math.abs(i.x-s.W*100),Math.abs(i.z-s.L*100),Math.abs(i.x)];wall=roomWalls[d.indexOf(Math.min(...d))];}return {id:String(i.id).replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)||'opening-plan',type:i.type,wall,offset:(['front','rear'].includes(wall)?i.x:i.z)/100,width:i.w/100,height:i.h/100,sill:i.type==='door'?0:i.y/100};});return normalizeRoomOpenings(rows,s);}
