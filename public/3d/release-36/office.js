/* Preliminary workplace planning. ISO 22955 describes acoustic needs by
 * activity; ISO 3382-3 concerns spatial speech measurements, not RT alone.
 * These app targets are practical indicative bands, NOT compliance values. */
export const officeActivities={focus:{name:'Сосредоточенная работа',low:.40,high:.60,detail:'Разделяйте рабочие зоны экранами и поглощайте звук потолком; для телефонных переговоров предусмотрите отдельное помещение.'},calls:{name:'Телефонные переговоры',low:.35,high:.55,detail:'Размещайте рабочие места группами и отделяйте зоны звонков. Приватность требует оценки распространения речи и фонового шума.'},collaboration:{name:'Командная работа',low:.45,high:.70,detail:'Уменьшите отражения в потолке и на стенах; группируйте сотрудников, которые часто общаются.'},meeting:{name:'Переговорная',low:.45,high:.70,detail:'Равномерное поглощение на потолке и боковых стенах помогает снизить поздние отражения; проверьте разборчивость речи.'}};
export const officeSources=[{title:'ISO 22955:2021 — качество акустики открытых офисов',url:'https://www.iso.org/standard/74237.html',detail:'Выбор акустических решений зависит от характера работы в пространстве.'},{title:'ISO 3382-3:2022 — измерения в офисах открытого типа',url:'https://www.iso.org/standard/77437.html',detail:'Для оценки распространения речи нужны натурные пространственные измерения; время реверберации само по себе недостаточно.'},{title:'Ecophon — акустическое проектирование открытых пространств',url:'https://www.ecophon.com/uk/about-ecophon/acoustic-knowledge/how-to-create-good-room-acoustics/open-plan-rooms/',detail:'Поглощающий потолок, разделение рабочих групп и экраны — основные меры снижения распространения речи.'}];
export const officeActivity=s=>officeActivities[s.officeActivity]||officeActivities.focus;
export function officeTarget(s){const p=officeActivity(s);return{...p,goal:(p.low+p.high)/2,standardNote:'Предварительный проектный ориентир приложения; не норматив ISO. RT не определяет конфиденциальность речи.'};}
export function officeCapacity(s){return Math.max(1,Math.min(10,Math.floor(s.W/1.75)*Math.floor(s.L/2.10)));}
export const defaultOfficeCount=s=>Math.min(6,officeCapacity(s));
const generated=p=>/^furn-office-(?:desk|chair)-\d+$/.test(p.id||'');
// Bounded workstation grid; all objects are ordinary editable furniture, not
// decoration. Reserve 0.3 m near the walls and 0.65 m between workstation rows.
// This is an illustrative plan, not an occupational safety or egress approval.
export function makeOfficeFurniture(s,count=s.officeCount){
 const keep=(s.furniture||[]).filter(p=>!generated(p)),out=[...keep],nw=Math.min(5,Math.max(1,Math.floor(s.W/1.75))),nl=Math.max(1,Math.floor(s.L/2.1));
 const requested=Math.max(1,Math.min(10,Math.round(Number(count)||defaultOfficeCount(s))));
 const w=Math.min(1.40,s.W/nw-.40),d=.60,cw=.60,cd=.60;
 const overlap=(a,b)=>{const r=(b.rotation||0)*Math.PI/180,bw=Math.abs(Math.cos(r))*b.w+Math.abs(Math.sin(r))*b.d,bd=Math.abs(Math.sin(r))*b.w+Math.abs(Math.cos(r))*b.d;return Math.abs(a.x-b.x)<(a.w+bw)/2+.05&&Math.abs(a.z-b.z)<(a.d+bd)/2+.05;};
 let placed=0;
 for(let j=0;j<nl&&placed<requested;j++)for(let i=0;i<nw&&placed<requested;i++){
  const x=(i+.5)*s.W/nw,z=(j+.5)*s.L/nl,desk={id:'furn-office-desk-'+(placed+1),kind:'desk',variant:'metal-desk',color:'#c9bea6',placement:'free',w,d,h:.75,x,z:z-.375,rotation:0};
  const chair={id:'furn-office-chair-'+(placed+1),kind:'chair',variant:'mesh',color:'#41494b',placement:'free',w:cw,d:cd,h:1.04,x,z:z+.375,rotation:0};
  if([desk,chair].some(p=>p.x-p.w/2<.24||p.x+p.w/2>s.W-.24||p.z-p.d/2<.18||p.z+p.d/2>s.L-.18||out.some(q=>overlap(p,q))))continue;
  if(out.length>=22)break;
  out.push(desk,chair);placed++;
 }
 return {items:out,placed,requested,capacity:nw*nl};
}
export const clearOfficeFurniture=furniture=>(furniture||[]).filter(p=>!generated(p));
export const officeFurnitureCount=items=>(items||[]).filter(p=>p.kind==='desk'&&p.w>=.8&&p.d>=.45).length;
