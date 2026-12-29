/*
 * Offline analysis of imported REW SPL / decay data, not a live analyzer.
 * Thresholds below are triage heuristics, not tolerances from a standard.
 * Primary documentation:
 * https://roomeqwizard.com/help/help/html/file.html
 * https://roomeqwizard.com/help/help/html/eqwindow.html
 * https://roomeqwizard.com/betahelp/help/html/graph_rt60.html
 */
const finite=Number.isFinite;
const PPO=48,STEP=1/PPO;
const log2=Math.log2;
const median=values=>{
 const a=values.filter(finite).sort((a,b)=>a-b);
 if(!a.length)return null;
 const n=a.length>>1;
 return a.length%2?a[n]:(a[n-1]+a[n])/2;
};
const abs=x=>Math.abs(x);
const safeNum=x=>x===undefined||x===null||String(x).trim()===''?NaN:Number(String(x).trim().replace(',','.'));
const signed=x=>(x>=0?'+':'−')+abs(x).toLocaleString('ru-RU',{maximumFractionDigits:1,minimumFractionDigits:1});
function canonical(raw){
 if(!Array.isArray(raw))return [];
 const map=new Map();
 for(const p of raw)if(finite(p?.f)&&p.f>0&&finite(p.db)&&abs(p.db)<=300)map.set(p.f,p.db);
 return [...map].sort((a,b)=>a[0]-b[0]).map(([f,db])=>({f,db}));
}
function sample(points,f,maxGap=1/16){
 if(!points.length||f<points[0].f*(1-1e-10)||f>points.at(-1).f*(1+1e-10))return null;
 let lo=0,hi=points.length-1;
 while(hi-lo>1){let i=(lo+hi)>>1;if(points[i].f<=f)lo=i;else hi=i;}
 const a=points[lo],b=points[hi];
 if(abs(log2(f/a.f))<1e-9)return a.db;
 if(abs(log2(f/b.f))<1e-9)return b.db;
 if(lo===hi||log2(b.f/a.f)>maxGap)return null;
 return a.db+(b.db-a.db)*Math.log(f/a.f)/Math.log(b.f/a.f);
}
function grid(points,min=20,max=20000,maxGap=1/16){
 const a=Math.ceil(log2(min)*PPO),b=Math.floor(log2(max)*PPO),out=[];
 for(let k=a;k<=b;k++){let f=2**(k/PPO);out.push({f,db:sample(points,f,maxGap)});}
 return out;
}
// Use a log-frequency representation, with gentle 1/12-octave triangular smoothing.
// Missing frequency spans never receive interpolation from distant data.
function smooth(points){
 const g=grid(points);
 return g.map((p,i)=>{
 if(p.db===null)return p;
 let sum=0,w=0,n=0;
 for(let j=-2;j<=2;j++){
  const q=g[i+j];if(q?.db===null||q===undefined)continue;
  const weight=3-abs(j);sum+=q.db*weight;w+=weight;n++;
 }
 return {...p,db:n>=4?sum/w:null};
 });
}
const bandDefs=[
 [20,40,'Глубокий бас'],[40,80,'Низкий бас'],[80,160,'Верхний бас'],
 [160,320,'Нижняя середина'],[320,640,'Нижние СЧ'],[640,1280,'Средние частоты'],
 [1280,2560,'Верхняя середина'],[2560,5120,'Чёткость'],[5120,10240,'ВЧ'],[10240,20000,'Верхние ВЧ']
];
function bandStat(g,min,max){
 const a=g.filter(p=>p.f>=min&&p.f<max),v=a.map(p=>p.db).filter(finite);
 return {coverage:a.length?v.length/a.length:0,median:v.length>=8&&v.length/a.length>=.8?median(v):null};
}
function featureHints(feature,comparison,roomModes){
 const lf=feature.f<=300;
 const peak=feature.kind==='peak';
 let hypothesis=lf?(roomModes.length?'Возможна связь с ближайшим расчётным резонансом. Частотное совпадение не доказывает моду.':'Возможны комнатный резонанс, вклад АС или их взаимное положение.'):'Возможны отражения, направленность АС, положение микрофона или особенности отклика колонки.';
 let next;
 if(peak&&lf){
  next=['Повторите замер одной АС и пары в основной и 2–3 соседних точках (смещение 20–40 см).','Если избыток повторяется, проверьте затухание на этой частоте в Waterfall / Decay REW. При длительном звоне специалист может рассмотреть бас-ловушки с настройкой на подтверждённый диапазон.'];
 }else if(!peak&&lf){
  next=['Не пытайтесь заполнять глубокий провал большим усилением EQ: сначала сдвиньте микрофон / кресло на 20–40 см, измерьте левую и правую АС отдельно.','Проверьте расстояния до стен, полярность и задержку сабвуфера в зоне кроссовера. Провал может быть отменой волн, а не нехваткой энергии.'];
 }else{
  next=['Повторите замеры отдельно по каналам и в нескольких близких точках.','Сопоставьте первые отражения по ETC, положение АС и характеристики модели колонки. Не назначайте панель только по одной неровности АЧХ.'];
 }
 if(comparison&&abs(comparison.change)>=3){
  next.unshift('В соседней точке выраженность отличается более чем на 3 дБ; проверьте расстановку и повторяемость до выбора материалов.');
 }else if(comparison){
  next.unshift('В соседней точке отклонение похоже, но нужен ещё хотя бы один повторный замер и оценка затухания.');
 }
 return {hypothesis,next};
}
function localFeatures(g,roomModes=[],nearby=null){
 const out=[],candidates=[];
 // Compare with two separate shoulders 1/8–3/8 octave from each candidate.
 const shoulder=(i,direction)=>{
  let v=[];for(let j=6;j<=18;j++){const p=g[i+j*direction];if(finite(p?.db))v.push(p.db);}
  return v.length>=10?median(v):null;
 };
 const relative=(i)=>{
  const p=g[i],left=shoulder(i,-1),right=shoulder(i,1);
  if(!finite(p?.db)||left===null||right===null)return null;
  const base=(left+right)/2;
  return {delta:p.db-base,peakProm:p.db-Math.max(left,right),dipProm:Math.min(left,right)-p.db};
 };
 for(let i=18;i<g.length-18;i++){
  const p=g[i];if(p.f>10000||!finite(p.db)||!finite(g[i-1]?.db)||!finite(g[i+1]?.db))continue;
  const rel=relative(i);if(!rel)continue;
  let kind;
  if(p.db>=g[i-1].db&&p.db>g[i+1].db&&rel.peakProm>=5)kind='peak';
  if(p.db<=g[i-1].db&&p.db<g[i+1].db&&rel.dipProm>=7)kind='dip';
  if(!kind)continue;
  // Require a feature spread over several log samples; isolated bad samples/noise
  // are not reliable room defects. Width is range above half prominence.
  const prom=kind==='peak'?rel.peakProm:rel.dipProm;
  let a=i,b=i;const floor=prom/2;
  const interesting=j=>{let r=relative(j);return !!r&&(kind==='peak'?r.peakProm:r.dipProm)>=floor;};
  while(a>18&&i-a<16&&interesting(a-1))a--;
  while(b<g.length-19&&b-i<16&&interesting(b+1))b++;
  if(b-a<2)continue;
  candidates.push({i,kind,f:p.f,delta:rel.delta,prominence:prom,range:[g[a].f,g[b].f]});
 }
 // Retain one local candidate in 1/6 octave, ranked by prominence.
 for(const c of candidates.sort((a,b)=>b.prominence-a.prominence)){
  if(out.some(p=>abs(log2(c.f/p.f))<1/6))continue;
  const close=c.f<=300?roomModes.filter(m=>finite(m?.f)&&abs(m.f-c.f)<=Math.max(2,c.f*.025)).sort((a,b)=>abs(a.f-c.f)-abs(b.f-c.f)).slice(0,3):[];
  let comparison=null;
  if(nearby){
   let i=c.i,left=[],right=[];
   for(let j=6;j<=18;j++){if(finite(nearby[i-j]?.db))left.push(nearby[i-j].db);if(finite(nearby[i+j]?.db))right.push(nearby[i+j].db);}
   if(left.length>=10&&right.length>=10&&finite(nearby[i]?.db)){
    const delta=nearby[i].db-(median(left)+median(right))/2;comparison={delta,change:delta-c.delta};
   }
  }
  out.push({...c,modes:close,comparison,...featureHints(c,comparison,close)});
  if(out.length>=8)break;
 }
 return out;
}
export function analyzeMeasurement(points,{modes=[],nearby=null}={}){
 const p=canonical(points),g=smooth(p),alt=nearby?smooth(canonical(nearby)):null,coverage=g.filter(x=>finite(x.db)).length/g.length;
 const lo=p[0]?.f??null,hi=p.at(-1)?.f??null;
 const bassCoverage=bandStat(g,20,300).coverage;
 const anchor=bandStat(g,500,2000).median;
 const bands=bandDefs.map(([from,to,label])=>{
  const stats=bandStat(g,from,to);
  return {from,to,label,coverage:stats.coverage,median:stats.median,relative:stats.median===null||anchor===null?null:stats.median-anchor};
 });
 const features=localFeatures(g,Array.isArray(modes)?modes:[],alt);
 const warnings=[];
 if(!p.length)warnings.push('Нет фактического измерения.');
 else {
  if(bassCoverage<.75)warnings.push('Басовый диапазон покрыт недостаточно плотно: узкие пики и провалы могут остаться незамеченными. Экспортируйте 20–300 Гц с высоким разрешением.');
  if(coverage<.65)warnings.push('Измерение неполное или редкое. Выводы ограничены диапазоном фактических данных.');
  if(anchor===null)warnings.push('Нет плотного покрытия 500–2000 Гц: широкополосный баланс относительно середины недоступен.');
  if(nearby&&!features.some(c=>c.comparison))warnings.push('Сравнительный замер не покрывает локальные проблемные частоты с достаточным разрешением.');
 }
 return {count:p.length,range:[lo,hi],coverage,bassCoverage,anchor,bands,features,warnings,hasEvidence:p.length>10&&coverage>.02};
}
// Compare common-frequency shape only, removing a constant level difference.
// Prefer reference 500–2k; bass-only files can use common 30–250 Hz, labelled.
// This is not absolute SPL or proof of effect; the user must confirm identical setup.
export function compareMeasurements(before,after){
 const a=smooth(canonical(before)),b=smooth(canonical(after));
 const pairs=a.map((p,i)=>({f:p.f,a:p.db,b:b[i].db})).filter(p=>finite(p.a)&&finite(p.b));
 let ref=pairs.filter(p=>p.f>=500&&p.f<=2000),refLabel='500–2000 Гц';
 if(ref.length<58){ref=pairs.filter(p=>p.f>=30&&p.f<=250);refLabel='30–250 Гц';}
 if(ref.length<48)return null;
 const offset=median(ref.map(p=>p.b-p.a));
 const regions=[[20,250,'20–250 Гц'],[250,2000,'250–2000 Гц'],[2000,10000,'2–10 кГц']].map(([lo,hi,label])=>{
  const rows=pairs.filter(p=>p.f>=lo&&p.f<=hi);
  if(rows.length<24)return null;
  // RMS shape around each region's own measured median, not a mandated flat target.
  const ac=median(rows.map(p=>p.a)),bc=median(rows.map(p=>p.b));
  const rms=(key,mid)=>Math.sqrt(rows.reduce((n,p)=>n+(p[key]-mid)**2,0)/rows.length);
  return {label,count:rows.length,range:[rows[0].f,rows.at(-1).f],beforeRms:rms('a',ac),afterRms:rms('b',bc),medianChange:bc-ac-offset};
 }).filter(Boolean);
 return {offset,refLabel,regions};
}
const RT_HEADERS=/\b(?:RT60|RT60\s+data|reverberation\s+time)\b/i;
const splitRT=s=>s.includes(';')?s.split(';'):s.includes('\t')?s.split('\t'):s.includes(',')&&(!/\s/.test(s)||/,\s+/.test(s))?s.split(','):s.split(/\s+/);
const metric=(x,r)=>{
 if(!finite(x)||x<=0||x>120)return null;
 return {seconds:x,correlation:finite(r)&&abs(r)<=1?r:null};
};
function chooseRT(metrics){
 // Topt is often more reliable for domestic rooms, when regression verified.
 for(const key of ['topt','t30','t20'])if(metrics[key]&&metrics[key].correlation!==null&&metrics[key].correlation<=-.99)return {metric:key,...metrics[key],quality:'good'};
 for(const key of ['topt','t30','t20'])if(metrics[key]&&metrics[key].correlation===null)return {metric:key,...metrics[key],quality:'unknown'};
 for(const key of ['topt','t30','t20'])if(metrics[key])return {metric:key,...metrics[key],quality:'weak'};
 return null;
}
export function parseRT60(text){
 const raw=String(text).replace(/^\uFEFF/,'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),out=[];
 let header=null,foundREW=raw.some(s=>RT_HEADERS.test(s));
 for(const line of raw){
  // Recognise the actual REW RT60 data export header before using its positional
  // 1/1 or 1/3 layout; support named semicolon/comma/tabular CSV as well.
  let cleaned=line.replace(/^[*#%]\s*/,'').replace(/\s*\(\s*(?:Hz|s|sec|seconds)\s*\)/gi,'');
  const h=splitRT(cleaned).map(x=>x.trim().replace(/^"|"$/g,'').toLowerCase().replace(/[^a-z0-9]/g,''));
  if(h.some(x=>/^f(?:req(?:uency)?)?(?:hz)?$/.test(x))&&h.some(x=>/^(?:t20|t30|topt)$/.test(x))){
   header=h;continue;
  }
  if(/^[*#%]/.test(line))continue;
  const t=splitRT(line).map(x=>x.trim().replace(/^"|"$/g,'')),f=safeNum(t[0]);
  if(!finite(f)||f<30||f>25000)continue;
  let metrics={},band=null;
  const ratio=t[1]?.match(/^1\/(1|3)$/);
  if(foundREW&&ratio&&t.length>=10&&[3,5,7,9].every(i=>{let r=safeNum(t[i]);return finite(r)&&r>=-1&&r<=0;})){
   // Official REW export preview: Freq, octave ratio, EDT/r, T20/r,
   // T30/r, Topt/r. Unused suffix fields are ignored.
   band=ratio[1]==='1'?'octave':'third';
   for(const [k,i] of [['edt',2],['t20',4],['t30',6],['topt',8]])metrics[k]=metric(safeNum(t[i]),safeNum(t[i+1]));
  }else if(header){
   const fIndex=header.findIndex(x=>/^f(?:req(?:uency)?)?(?:hz)?$/.test(x));
   if(fIndex!==0)continue;
   if(ratio)band=ratio[1]==='1'?'octave':'third';
   for(const k of ['edt','t20','t30','topt']){
    const i=header.indexOf(k);if(i<0)continue;
    const rIndex=header.findIndex(x=>x===k+'r'||x==='r'+k||x===k+'correlation');
    metrics[k]=metric(safeNum(t[i]),rIndex>=0?safeNum(t[rIndex]):NaN);
   }
  }else continue;
  const pick=chooseRT(metrics);if(pick)out.push({f,band,metrics,...pick});
 }
 if(out.length<2)throw Error('Не найдены именованные столбцы RT60 (частота, T20/T30/Topt) или формат экспорта REW RT60. Экспортируйте File → Export → Export RT60 data as text.');
 const dedup=new Map();
 for(const p of out)dedup.set(p.f+'|'+p.band,p);
 return [...dedup.values()].sort((a,b)=>a.f-b.f).slice(0,150);
}
export function analyzeDecay(rows,{volume}={}){
 const data=Array.isArray(rows)?rows.filter(p=>finite(p?.f)&&p.f>0&&finite(p?.seconds)&&p.seconds>0&&p.seconds<=120&&['t20','t30','topt'].includes(p.metric)).map(p=>({...p,quality:p.quality==='good'&&finite(p.correlation)&&p.correlation<=-.99&&p.correlation>=-1?'good':p.quality==='weak'?'weak':'unknown'})).slice(0,150):[];
 // Room-size ballpark from REW help, not an ISO/EBU compliance test.
 const target=finite(volume)&&volume>0&&volume<50?[.25,.4]:finite(volume)&&volume>=50&&volume<=200?[.4,.6]:null;
 // Avoid counting octave and 1/3-octave versions of the same frequency twice.
 const midMap=new Map();
 for(const p of data.filter(p=>p.f>=500&&p.f<=2000)){
  const old=midMap.get(p.f);if(!old||p.band==='octave')midMap.set(p.f,p);
 }
 const mid=[...midMap.values()].filter(p=>p.quality==='good');
 const reliable=mid.length>=2;
 const value=reliable?median(mid.map(p=>p.seconds)):null;
 let recommendation='Недостаточно проверенных значений в 500–2000 Гц; проверьте коэффициент корреляции регрессии в REW и повторите замер.';
 if(reliable&&!target)recommendation='Для объёма комнаты не применяется автоматический бытовой ориентир; сверяйте затухание с назначением помещения вместе со специалистом.';
 if(reliable&&target){
  if(value>target[1]+.05)recommendation='Медиана затухания выше грубого ориентира. Повторите замеры, проверьте ранние отражения и звон; при подтверждении рассмотрите распределённое широкополосное поглощение на стенах и потолке, а не только две локальные панели.';
  else if(value<target[0]-.05)recommendation='Затухание в середине короткое. Не увеличивайте поглощение автоматически: проверьте баланс низких и высоких частот и назначение комнаты.';
  else recommendation='Медиана в грубом диапазоне. Это не исключает ранние отражения, flutter echo и отдельные долгие моды; проверьте ETC и затухание баса отдельно.';
 }
 return {data,target,reliable,value,recommendation};
}
export function broadbandHint(b){
 if(!b||b.relative===null||abs(b.relative)<5)return null;
 const sign=b.relative>0?'выше':'ниже';
 return `Полоса ${b.from}–${b.to} Гц ${sign} середины на ${abs(b.relative).toFixed(1)} дБ. Сначала сравните с целевой кривой, диапазоном работы АС, уровнем саба и настройками DSP; не делайте вывод о количестве панелей по этой величине.`;
}
export const REW_DOCS={export:'https://roomeqwizard.com/help/help/html/file.html',decay:'https://roomeqwizard.com/betahelp/help/html/graph_rt60.html',eq:'https://roomeqwizard.com/help/help/html/eqwindow.html',measure:'https://roomeqwizard.com/help/help/html/makingmeasurements.html'};
