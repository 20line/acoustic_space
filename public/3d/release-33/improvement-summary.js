import {curve,rt60,oct} from './model.js';

// Fractional octave, equal log-frequency weighting, mean squared pressure.
// No renormalization: both curves retain the same direct-sound 0 dB reference.
const sampleLog=(a,b,n)=>Array.from({length:n},(_,i)=>a*(b/a)**(i/(n-1)));
const clean=points=>[...new Map((points||[]).filter(p=>Number.isFinite(p.f)&&p.f>0&&Number.isFinite(p.db)).map(p=>[p.f,{f:p.f,db:p.db}])).values()].sort((a,b)=>a.f-b.f);
function interp(points,f){
 if(!points.length||f<points[0].f*(1-1e-10)||f>points.at(-1).f*(1+1e-10))return null;
 let lo=0,hi=points.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(points[m].f<=f)lo=m;else hi=m;}
 const a=points[lo],b=points[hi];return a.f===b.f?a.db:a.db+(b.db-a.db)*Math.max(0,Math.min(1,Math.log(f/a.f)/Math.log(b.f/a.f)));
}
export function smoothResponse(points,fraction=6){
 const p=clean(points);if(!fraction||p.length<2)return p;
 if(!(Number.isFinite(fraction)&&fraction>0))throw Error('Invalid smoothing octave denominator');
 const r=2**(.5/fraction);
 return p.map(({f})=>{
  const lo=Math.max(p[0].f,f/r),hi=Math.min(p.at(-1).f,f*r);if(!(hi>lo))return {f,db:interp(p,f)};
  // Integrate over piecewise log-linear dB curve, with the original knots
  // plus clipped band boundaries. Integral of exp(linear) is logarithmic mean.
  const grid=[lo,...p.filter(v=>v.f>lo&&v.f<hi).map(v=>v.f),hi];
  let total=0;for(let i=1;i<grid.length;i++){
   const a=10**(interp(p,grid[i-1])/10),b=10**(interp(p,grid[i])/10);
   const ratio=Math.log(b/a);const avg=Math.abs(ratio)<1e-8?(a+b)/2:(b-a)/ratio;
   total+=avg*Math.log(grid[i]/grid[i-1]);
  }
  return {f,db:10*Math.log10(total/Math.log(hi/lo))};
 });
}
function stats(p){
 const n=p.length,meanDb=p.reduce((a,b)=>a+b.db,0)/n;
 const peak=p.reduce((a,b)=>a.db>=b.db?a:b),nullPoint=p.reduce((a,b)=>a.db<=b.db?a:b);
 return {rmsDb:Math.sqrt(p.reduce((a,b)=>a+b.db**2,0)/n),
  rippleRmsDb:Math.sqrt(p.reduce((a,b)=>a+(b.db-meanDb)**2,0)/n),meanDb,
  peakDb:peak.db,peakHz:peak.f,nullDb:nullPoint.db,nullHz:nullPoint.f,
  shareWithin3:p.filter(v=>Math.abs(v.db)<=3).length/n,
  shareWithin6:p.filter(v=>Math.abs(v.db)<=6).length/n};
}
const status=(a,b,threshold=.5)=>a-b>threshold?'improved':b-a>threshold?'worsened':'unchanged';
function extreme(before,after,which,lo,hi){
 const worst=p=>which==='peak'?Math.max(0,...p.map(x=>x.db)):Math.max(0,...p.map(x=>-x.db));
 const a=stats(before),b=stats(after),key=which==='peak'?'peak':'null';
 const f=a[key+'Hz'],v=a[key+'Db'],next=interp(after,f);
 const deviation=val=>which==='peak'?Math.max(0,val):Math.max(0,-val);
 const beforeMagnitude=worst(before),afterMagnitude=worst(after),reductionDb=beforeMagnitude-afterMagnitude;
 return {beforeHz:f,beforeDb:v,afterAtBeforeHzDb:next,afterHz:b[key+'Hz'],afterDb:b[key+'Db'],
  beforeMagnitudeDb:beforeMagnitude,afterMagnitudeDb:afterMagnitude,reductionDb,
  reductionAtBeforeHzDb:deviation(v)-deviation(next),
  status:status(beforeMagnitude,afterMagnitude),resolved:afterMagnitude<=3,remaining:afterMagnitude>6};
}
function summarizeBand(before,after,lo,hi){
 const start=Math.max(lo,before[0].f,after[0].f),end=Math.min(hi,before.at(-1).f,after.at(-1).f);
 if(start>=end)return null;
 // Uniform log-frequency sampling: octave weighting, not a greater count of high-Hz data.
 const frequencies=sampleLog(start,end,Math.max(3,Math.ceil(Math.log2(end/start)*96)+1));
 const points=p=>frequencies.map(f=>({f,db:interp(p,f)}));
 const A=points(before),B=points(after),a=stats(A),b=stats(B);
 return {lo:start,hi:end,before:a,after:b,rmsReductionDb:a.rmsDb-b.rmsDb,
  rippleReductionDb:a.rippleRmsDb-b.rippleRmsDb,
  status:status(a.rmsDb,b.rmsDb),peak:extreme(A,B,'peak'),null:extreme(A,B,'null')};
}
export function improvementSummary(s,{before=null,after=null,rtBefore=null,rtAfter=null,fraction=6,alreadySmoothed=false}={}){
 const b=before??curve(s,false,true),a=after??curve(s,false,false);
 const B=alreadySmoothed?clean(b):smoothResponse(b,fraction),A=alreadySmoothed?clean(a):smoothResponse(a,fraction);
 const valid=B.length>1&&A.length>1;
 const bass=valid?summarizeBand(B,A,30,200):null;
 const bands=valid?[[20,40],[40,80],[80,160],[160,250]].map(([lo,hi])=>summarizeBand(B,A,lo,hi)).filter(Boolean):[];
 const rb=rtBefore??rt60(s,true),ra=rtAfter??rt60(s);
 const rt=oct.map((f,i)=>{
  const before=rb[i],after=ra[i];
  if(!Number.isFinite(before)||before<=0||!Number.isFinite(after)||after<0)return null;
  return {f,before,after,reductionS:before-after,reductionPct:100*(before-after)/before,status:status(before,after,.05)};
 }).filter(Boolean);
 const unresolved=bands.flatMap(band=>['peak','null'].filter(key=>band[key].remaining).map(key=>({kind:key,lo:band.lo,hi:band.hi,f:band[key].afterHz,db:band[key].afterDb,before:band[key].beforeDb,atBeforeHz:band[key].afterAtBeforeHzDb,status:band[key].status}))).sort((a,b)=>Math.abs(b.db)-Math.abs(a.db));
 const improved=bands.filter(b=>b.status==='improved'),worsened=bands.filter(b=>b.status==='worsened');
 const resolution=unresolved.length?'remaining':bass?.after.rmsDb<=3?'within3':'mixed';
 return {bass,bands,rt,unresolved,improved,worsened,resolution,fraction,
  note:'Сравнение в текущей точке прослушивания без акустических изделий и с ними, прочие параметры неизменны. Общая опора — прямой звук, 0 дБ. RMS отклонения от 0 дБ (не RMS ряби карты баса). '+(fraction?'Сглаживание 1/'+fraction+' октавы по энергии. ':'Без сглаживания. ')+'±3 и ±6 дБ — ориентиры расчёта, не критерий сертификации. Изменения менее 0,5 дБ не выделяются как значимые. Узкие экстремумы могут скрываться сглаживанием. RT60 внизу спектра — грубая оценка, сравнение не гарантия фактической коррекции.',
  scatteringSource:{title:'ASC TubeTrap: пример конструкции с регулируемым отражателем ВЧ',url:'https://www.acousticsciences.com/product/tubetrap-bass-trap/',note:'Пример принципа другого производителя, не паспорт Acoustic Space.'},
  scatteringNote:'Tube Trap может одновременно поглощать бас и перераспределять отражения СЧ/ВЧ в зависимости от конструкции и ориентации отражающего сектора. Без измеренного коэффициента рассеяния конкретного изделия этот дополнительный эффект не включён в поглощение, RT60 или АЧХ; снижение отражений от рассеяния не выдаётся за исчезновение энергии.'
 };
}
