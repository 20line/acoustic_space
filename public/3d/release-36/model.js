import {officeActivities,defaultOfficeCount,makeOfficeFurniture} from './office.js';
import {normalizeProjector} from './projector.js';
import {normalizeRoomOpenings,wallLength,validateRoomOpening} from './room-openings.js';
import {siteModelDims,siteModelName,pricedItem,newSiteWallKeys,isMobilePanel} from './site-catalog.js';
import {furnitureVariant,validFurnitureColor} from './furniture-catalog.js';
import {normalizeFurniture,furnitureConflictAt} from './furniture.js';
import {layoutTreatment} from './treatment-layout.js';
import {safeHifiSub,hifiSubConflict,hifiRackBounds} from './hifi-layout.js';
import {constrainCinema,cinemaPreset} from './cinema-layout.js';
import {screenGeometry} from './screen-geometry.js';
import {orientationFrame,toLocal,fromLocal,lateralLimit,centerDepthBounds,mirrorPoint,wallRoles,wallRole,wallZones,orientationLabel,orientedFurniture,orientedAabb,distanceToOrientedRect,rearClearance} from './orientation.js';
import {speakerGeometry,speakerPlacementBounds} from './speaker-geometry.js';
import {speakerSelection} from './speaker-catalog.js';
export {orientationFrame,toLocal,fromLocal,orientationLabel,wallRoles,rearClearance,speakerGeometry,speakerPlacementBounds};
export const mirrorSpeaker=mirrorPoint;
import {profileAlpha,profileRange,referenceBands,resonances,isPressureProduct,interpolateBands} from './absorption-profiles.js';
import {furnitureAbsorption} from './furniture.js';
export const oct=[125,250,500,1000,2000,4000];
export const materials={
 plaster:[.02,.03,.04,.05,.05,.05],concrete:[.01,.01,.02,.02,.02,.03],wood:[.10,.10,.08,.08,.07,.07],gypsum:[.27,.14,.08,.06,.05,.04],
 laminate:[.04,.04,.06,.07,.06,.06],carpet:[.08,.22,.40,.55,.65,.65],tile:[.01,.01,.01,.02,.02,.02],curtain:[.07,.20,.40,.55,.65,.65]
};
export const specs={
 side:{name:'Настенные панели',units:'шт',w:.63,h:1.2,d:.10,alpha:[.24,.60,.90,.96,.96,.94],zone:'Боковые стены'},
 front:{name:'Панели за мониторами',units:'шт',w:.63,h:1.2,d:.10,alpha:[.24,.60,.90,.96,.96,.94],zone:'Фронт'},
 ceiling:{name:'Потолочные панели',units:'шт',w:.63,h:1.2,d:.10,alpha:[.25,.62,.91,.96,.96,.94],zone:'Потолок'},
 rear:{name:'Тыльные панели',units:'шт',w:.63,h:1.2,d:.10,alpha:[.24,.60,.90,.96,.96,.94],zone:'Тыл'},
 trap:{name:'Угловые бас-ловушки',units:'мод.',w:.50,h:1.0,d:.50,alpha:[.66,.86,.92,.95,.94,.91],zone:'Углы'},
 tube:{name:'Tube Trap',units:'мод.',w:.40,h:1,d:.40,alpha:[.46,.75,.86,.89,.87,.82],zone:'Углы / пол'},
 tubeMembrane:{name:'Tube Trap мембранный',units:'мод.',w:.40,h:1,d:.40,alpha:referenceBands('tubeMembrane'),zone:'Углы / пол'},
 tallPanel:{name:'Высокая настенная панель',units:'шт',w:.63,h:2,d:.10,alpha:[.24,.60,.90,.96,.96,.94],zone:'Стены'},
 genvoice:{name:'Мембранная панель GenVoice',units:'шт',w:.63,h:1.2,d:.15,alpha:referenceBands('genvoice'),zone:'Стены'},
 membraneMulti:{name:'Многослойная мембранная панель',units:'шт',w:.63,h:1.2,d:.23,alpha:referenceBands('membraneMulti'),zone:'Стены'},
 diffuser:{name:'Диффузор Skyline',units:'шт',w:.60,h:.60,d:.16,alpha:[.05,.08,.12,.15,.18,.20],zone:'Стены / потолок'},
 gobo:{name:'Двусторонняя панель GOBO',units:'шт',w:.63,h:1.5,d:.12,alpha:[.27,.60,.90,.96,.95,.94],zone:'Пол'},
 screen:{name:'Акустическая ширма',units:'компл.',w:.63,h:1.5,d:.12,alpha:[.27,.60,.90,.96,.95,.94],zone:'Пол'},
 // The site does not provide octave-band laboratory curves for these SKUs.
 // Use conservative illustrative class profiles only, not a measured result.
 siteWoodFrame:{name:'Мобильная панель Wood Frame',units:'шт',w:1.04,h:2.08,d:.12,alpha:[.27,.60,.90,.96,.95,.94],zone:'Пол'},
 sitePremium:{name:'Панель премиум',units:'шт',w:.63,h:1.2,d:.12,alpha:[.24,.60,.90,.96,.96,.94],zone:'Стены'},
 sitePhoto:{name:'Панель с фотопечатью',units:'шт',w:.63,h:1.2,d:.11,alpha:[.22,.55,.85,.92,.92,.90],zone:'Стены'},
 siteQrd:{name:'Диффузор QRD',units:'мод.',w:.7,h:.6,d:.12,alpha:[.05,.08,.10,.10,.11,.12],zone:'Стены'},
 siteQrd7:{name:'Диффузор QRD-7',units:'шт',w:.486,h:1.23,d:.16,alpha:[.05,.09,.12,.12,.13,.14],zone:'Стены'},
 sitePrd:{name:'Диффузор PRD',units:'шт',w:.4,h:1.2,d:.08,alpha:[.04,.06,.10,.10,.12,.12],zone:'Стены'}
};
for(const [k,d] of Object.entries(siteModelDims))Object.assign(specs[k],d,{name:siteModelName(k)});
export const clone=x=>JSON.parse(JSON.stringify(x));
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const initial=()=>({version:1,name:'Комната Hi-Fi',L:5.4,W:4.1,H:2.85,temp:20,type:'hifi',officeActivity:'focus',officeCount:0,officeInitialized:false,wall:'concrete',finish:'plaster',floor:'laminate',soft:false,seatType:'chair',seatVariant:'',seatColor:'',system:'2.0',orientation:'front',speakerType:'auto',speakerCatalogId:'',speakerModel:'',speakerDimensions:{},speakerDiameterOverride:null,studioStandPreference:'',monitorInches:5,treatmentPreset:'',xo:80,phase:0,symmetric:true,Ls:{x:1.05,z:.70,y:1.15},Rs:{x:3.05,z:.70,y:1.15},ear:{x:2.05,z:3.15,y:1.18},sub:{x:.69,z:1.28,y:.23},qty:{side:4,front:2,ceiling:2,rear:0,trap:4,tube:0,tubeMembrane:0,tallPanel:0,genvoice:0,membraneMulti:0,diffuser:2,gobo:0,screen:0,siteWoodFrame:0,sitePremium:0,sitePhoto:0,siteQrd:0,siteQrd7:0,sitePrd:0},screenSections:3,presetSizing:{},colors:{panel:'#d2c3ad',trap:'#426a9d',diffuser:'#b9895f',wall:'#c9cecb',floor:'#a9825d'},theme:'neutral',prices:{},dimensions:{},absorption:{},manualPlacements:[],itemOverrides:{},furniture:[],roomOpenings:[],projector:{enabled:false},frequency:60,mapStyle:'flatness',mapSource:'system',mapHeight:'ear',view:'room',camera:'orbit',night:false,rayZone:'all',raySource:'both',chart:'bass'});
export const speed=s=>331.3+.606*s.temp;
export const volume=s=>s.W*s.L*s.H;
export const surface=s=>2*(s.W*s.L+s.W*s.H+s.L*s.H);
const nominalBandCache=new Map();
export const tubeKeys=['tube','tubeMembrane'];
export const isTube=k=>tubeKeys.includes(k);
export const dim=(s,k,id)=>{const base={...specs[k],...(s.dimensions[k]||{})},override=id&&s.itemOverrides?.[id]||{},d={...base,...override};if(isTube(k))d.d=d.w;let alpha=s.absorption[k]||specs[k].alpha;
 if(!s.absorption[k]&&isPressureProduct(k)&&(s.dimensions[k]||override.w||override.d)){const key=[k,d.w,d.d].join('|');if(!nominalBandCache.has(key)){nominalBandCache.set(key,referenceBands(k,d));if(nominalBandCache.size>100)nominalBandCache.delete(nominalBandCache.keys().next().value);}alpha=nominalBandCache.get(key);}
 return {...d,alpha};};
// Physical dimensions remain the catalogue dimensions. The mounted face has
// transposed width/height when an individual rectangular panel is turned 90°.
export const canRotatePanel=k=>['side','front','rear','tallPanel','ceiling','genvoice','membraneMulti','diffuser',...newSiteWallKeys].includes(k);
export const mountedDim=(s,k,id)=>{const d=dim(s,k,id);return canRotatePanel(k)&&s.itemOverrides?.[id]?.panelTurn===90?{...d,w:d.h,h:d.w}:d;};
export const alphaAt=(s,k,f,d=dim(s,k))=>profileAlpha(k,d,f,speed(s),s.absorption[k]||null,d.alpha);
export const absorptionRange=(s,k,f)=>{const d=dim(s,k);return profileRange(k,d,f,speed(s),s.absorption[k]||null,d.alpha);};
export const estimatedResonances=(s,k)=>resonances(k,dim(s,k),speed(s));

export function normalize(raw={}){const base=initial();if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};const s={...base,...raw};
  for(const [k,a,b] of [['L',2.2,15],['W',2,12],['H',2,6],['temp',0,40],['frequency',20,250]])s[k]=clamp(Number.isFinite(+s[k])?+s[k]:base[k],a,b);
  for(const k of ['Ls','Rs','ear','sub']){const p={...base[k],...(raw[k]||{})};s[k]={x:clamp(Number.isFinite(+p.x)?+p.x:base[k].x,.2,s.W-.2),z:clamp(Number.isFinite(+p.z)?+p.z:base[k].z,.2,s.L-.2),y:clamp(Number.isFinite(+p.y)?+p.y:base[k].y,.15,s.H-.15)}}
  s.qty=Object.fromEntries(Object.keys(specs).map(k=>[k,raw.qty?.[k]??base.qty[k]]));s.prices={...raw.prices};s.dimensions={...raw.dimensions};s.absorption={...raw.absorption};s.colors={...base.colors,...raw.colors};
  for(const k of Object.keys(specs)){
   if(s.dimensions[k]&&typeof s.dimensions[k]==='object'){const v={...s.dimensions[k]};for(const d of ['w','h','d'])v[d]=clamp(Number(v[d])||specs[k][d],.05,d==='d'?1:3);if(isTube(k)){v.w=Math.min(v.w,1);v.d=v.w;}s.dimensions[k]=v;}else delete s.dimensions[k];
   if(Array.isArray(s.absorption[k]))s.absorption[k]=oct.map((_,i)=>clamp(Number(s.absorption[k][i])||0,0,.99));else delete s.absorption[k];
   s.qty[k]=clamp(Math.round(Number.isFinite(+s.qty[k])?+s.qty[k]:0),0,16);s.prices[k]=Math.max(0,Number.isFinite(+s.prices[k])?+s.prices[k]:0);
  }
  // Quantities and real product dimensions must survive a room resize. The
  // placement solver reports items which do not fit rather than deleting them.
  for(const [k,allowed] of Object.entries({type:['hifi','studio','cinema','office'],wall:['concrete','gypsum'],finish:['plaster','concrete','wood','gypsum'],floor:['laminate','tile','carpet','wood'],seatType:['chair','sofa'],system:['2.0','2.1','none'],view:['room','bass','rays'],camera:['orbit','top','seat'],chart:['bass','full','rt','modes'],rayZone:['all','side','front','rear','vertical'],raySource:['L','R','both','sub','all']})){if(!allowed.includes(s[k]))s[k]=base[k]}
  if(s.type==='office'){s.speakerModel='';s.speakerCatalogId='';s.speakerDimensions={};s.speakerDiameterOverride=null;s.system='none';s.chart='rt';s.view='room';s.camera=s.camera==='seat'?'orbit':s.camera;if(s.visualMode==='surround')s.visualMode='model';}else if(s.system==='none')s.system='2.0';
  s.officeActivity=Object.hasOwn(officeActivities,s.officeActivity)?s.officeActivity:'focus';s.officeCount=clamp(Math.round(+s.officeCount||defaultOfficeCount(s)),1,10);s.officeInitialized=raw.officeInitialized===true;
  for(const k of ['panel','trap','diffuser','wall','floor'])if(!/^#[0-9a-f]{6}$/i.test(s.colors[k]))s.colors[k]=base.colors[k];
  for(const k of ['soft','symmetric','night'])s[k]=typeof s[k]==='boolean'?s[k]:base[k];
  s.orientation=['front','short','long','corner'].includes(s.orientation)?s.orientation:'front';
  const catalogSelection=speakerSelection(s.speakerCatalogId);
  if(catalogSelection){Object.assign(s,catalogSelection);const override=Number(raw.speakerDiameterOverride);s.speakerDiameterOverride=Number.isFinite(override)&&override>=2&&override<=15&&Math.abs(override-catalogSelection.monitorInches)>.001?override:null;if(s.speakerDiameterOverride){const ratio=s.speakerDiameterOverride/catalogSelection.monitorInches;s.monitorInches=s.speakerDiameterOverride;s.speakerDimensions=Object.fromEntries(Object.entries(catalogSelection.speakerDimensions||{}).map(([k,v])=>[k,v*ratio]));s.speakerModel=catalogSelection.speakerModel+' · эскиз '+s.speakerDiameterOverride+'″';}}else{s.speakerCatalogId='';s.speakerDiameterOverride=null;}
  s.speakerType=['auto','tower','bookshelf','monitor'].includes(s.speakerType)?s.speakerType:'auto';
  s.speakerModel=String(s.speakerModel||'').slice(0,100);
  s.speakerDimensions=Object.fromEntries(['w','h','d'].flatMap(k=>{const v=Number(s.speakerDimensions?.[k]);return Number.isFinite(v)&&v>0?[[k,clamp(v,k==='h'?.10:.08,k==='h'?Math.min(3,s.H-.115):1)]]:[];}));
  if(s.type==='cinema')s.qty.front=0;
  s.screenSections=[2,3,4].includes(+s.screenSections)?+s.screenSections:3;
  s.presetSizing=Object.fromEntries(['trap','tube','tubeMembrane'].filter(k=>Number.isFinite(s.presetSizing?.[k])).map(k=>[k,s.presetSizing[k]]));
  s.manualPlacements=Array.isArray(raw.manualPlacements)?raw.manualPlacements.slice(0,Object.keys(specs).length*16).filter(p=>p&&typeof p.id==='string'&&Object.hasOwn(specs,p.id.split(':')[0])&&/^[a-zA-Z][a-zA-Z0-9]*:(?:[0-9]|1[0-5])$/.test(p.id)&&['left','right','front','rear','ceiling','floor','corner'].includes(p.zone)&&!(s.type==='cinema'&&wallRoles(s).front.includes(p.zone))&&+p.id.split(':')[1]<(s.qty[p.id.split(':')[0]]||0)&&[p.x,p.y,p.z].every(Number.isFinite)).map(p=>({id:p.id,zone:p.zone,x:p.x,y:p.y,z:p.z,rot:Number.isFinite(p.rot)?p.rot:0})):[];
  s.itemOverrides={};for(const [id,entry] of Object.entries(raw.itemOverrides||{})){const [k,i]=id.split(':');if(!specs[k]||!/^\d+$/.test(i)||+i>=s.qty[k]||!entry||typeof entry!=='object')continue;const v={};for(const key of ['w','h','d'])if(Number.isFinite(+entry[key])&&+entry[key]>0)v[key]=clamp(+entry[key],.05,key==='d'?1:isTube(k)&&key==='w'?1:3);if(isTube(k)&&v.w)v.d=v.w;if(/^#[0-9a-f]{6}$/i.test(entry.color||''))v.color=entry.color;if(canRotatePanel(k)&&+entry.panelTurn===90)v.panelTurn=90;if(Object.keys(v).length)s.itemOverrides[id]=v;}
  s.treatmentPreset=['bare','basic','opt','max','free'].includes(s.treatmentPreset)?s.treatmentPreset:'';s.monitorInches=Number.isFinite(+s.monitorInches)&&+s.monitorInches>=2&&+s.monitorInches<=15?+s.monitorInches:5;if(s.system!=='2.1'&&['all','sub'].includes(s.raySource))s.raySource='both';s.mapStyle=['frequency','level','flatness'].includes(s.mapStyle)?s.mapStyle:'flatness';s.mapSource=s.mapSource==='sub'&&s.system==='2.1'?'sub':'system';s.mapHeight=['ear','sub','floor'].includes(s.mapHeight)?s.mapHeight:'ear';if(s.mapHeight==='sub'&&s.system!=='2.1')s.mapHeight='ear';s.xo=[60,80,100].includes(+s.xo)?+s.xo:80;s.phase=+s.phase===180?180:0;
  const seat=orientedAabb(orientedFurniture(s,'seat')),offset={x:seat.x-s.ear.x,z:seat.z-s.ear.z};
  s.ear.x=clamp(s.ear.x,seat.w/2+.05-offset.x,s.W-seat.w/2-.05-offset.x);s.ear.z=clamp(s.ear.z,seat.d/2+.025-offset.z,s.L-seat.d/2-.025-offset.z);
  s.name=String(s.name||base.name).slice(0,80);s.sub.y=.23;
  for(const k of ['Ls','Rs']){
   const g=speakerGeometry(s,k),r=Math.max(.2,g.radius+.02);
   s[k].x=clamp(s[k].x,r,s.W-r);s[k].z=clamp(s[k].z,r,s.L-r);s[k].y=g.axis;
  }
  s.seatVariant=typeof raw.seatVariant==='string'&&raw.seatVariant&&furnitureVariant('sofa',raw.seatVariant)?.id===raw.seatVariant?raw.seatVariant:'';s.seatColor=validFurnitureColor(raw.seatColor)?raw.seatColor.toLowerCase():'';s.furniture=normalizeFurniture(s,raw.furniture);if(s.type==='office'&&!s.officeInitialized){s.furniture=normalizeFurniture(s,makeOfficeFurniture(s).items);s.officeInitialized=true;}
  s.roomOpenings=normalizeRoomOpenings(raw.roomOpenings,s);if(s.type==='hifi'&&s.system==='2.1')s.sub=safeHifiSub(s);if(s.type==='cinema')constrainCinema(s);s.projector=normalizeProjector(raw.projector,s);return s;
}
export function resize(s,key,value){const before=clone(s),prior=s[key],frame=orientationFrame(s).id;s[key]=value;const openings=(s.roomOpenings||[]).map(o=>({...o,offset:o.offset*wallLength(s,o.wall)/wallLength(before,o.wall)}));if(openings.some(o=>validateRoomOpening(s,o,openings)))return normalize(before);s.roomOpenings=openings;const axis={W:'x',L:'z',H:'y'}[key];for(const k of ['Ls','Rs','ear','sub'])s[k][axis]*=value/prior;const n=normalize(s);return frame!==orientationFrame(n).id?placement(n,'classic'):n;}
export function orient(s,orientation){if(!['front','short','long','corner'].includes(orientation))return normalize(s);const next=normalize({...s,orientation});return placement(next,'classic');}
export function modes(s,limit=250){const c=speed(s),out=[];for(let x=0;x<=Math.floor(2*s.W*limit/c);x++)for(let y=0;y<=Math.floor(2*s.H*limit/c);y++)for(let z=0;z<=Math.floor(2*s.L*limit/c);z++){if(!(x+y+z))continue;const f=c/2*Math.hypot(x/s.W,y/s.H,z/s.L);if(f<=limit){const order=+(x>0)+ +(y>0)+ +(z>0);out.push({x,y,z,f,order,label:['','Осевые','Касательные','Косые'][order]})}}return out.sort((a,b)=>a.f-b.f)}
// Use the very same mounted geometry as the 3D scene, not requested quantities that did not fit.
let placementCache=new Map();
export const responseKey=(s,full,bare)=>JSON.stringify([s.type,s.officeActivity,s.orientation,s.speakerType,s.speakerDimensions,s.W,s.L,s.H,s.temp,s.wall,s.finish,s.floor,s.soft,s.seatType,s.system,s.xo,s.phase,s.Ls,s.Rs,s.ear,s.sub,s.qty,s.screenSections,s.monitorInches,s.dimensions,s.absorption,s.manualPlacements,s.itemOverrides,s.furniture,s.roomOpenings,full,bare]);
export function acousticLayout(s){const key=JSON.stringify([s.type,s.orientation,s.speakerType,s.speakerDimensions,s.W,s.L,s.H,s.soft,s.Ls,s.Rs,s.ear,s.sub,s.system,s.seatType,s.qty,s.screenSections,s.monitorInches,s.dimensions,s.manualPlacements,s.itemOverrides,s.furniture,s.roomOpenings]);if(placementCache.has(key))return placementCache.get(key);const data=layoutTreatment(s);placementCache.set(key,data);while(placementCache.size>24)placementCache.delete(placementCache.keys().next().value);return data;}
function materialAt(f,name){
 const value=interpolateBands(f,materials[name]);
 // LF data for room structures are unspecified: do not infer a sealed panel
 // resonance for drywall. Only fabric materials roll off below their lowest band.
 return f<125&&['carpet','curtain'].includes(name)?value*Math.sqrt(Math.max(1,f)/125):value;
}
function decayContext(s,bare=false,layout=null){
 const wall=s.wall==='gypsum'?'gypsum':s.finish,floor=s.floor;
 const items=(bare?[]:(layout||acousticLayout(s).placed)).map(p=>{const k=p.k,d=dim(s,k,p.id);let area=d.w*d.h,subtract=p.zone==='ceiling'?'plaster':wall;
  if(isTube(k)){area=Math.PI*d.w*d.h;subtract=null;}
  else if(k==='trap'){area=Math.hypot(d.w,d.d)*d.h;subtract=null;}
  else if(isMobilePanel(k)||k==='screen'){area*=1.6*(k==='screen'?(s.screenSections||3):1);subtract=null;}
  return{p,k,d,area,subtract};
 });
 return {S:surface(s),V:volume(s),wall,floor,wallArea:2*(s.W*s.H+s.L*s.H),floorArea:s.W*s.L,items,
  furniture:furnitureAbsorption(s,materials[floor],materials[wall],materials.carpet)};
}
function lossAt(s,f,c,mode=null){
 const wa=materialAt(f,c.wall),fa=materialAt(f,c.floor),ca=materialAt(f,'plaster');
 let A=c.wallArea*wa+c.floorArea*(fa+ca);
 if(s.soft){if(s.floor!=='carpet')A+=Math.min(c.floorArea,s.W*.64*s.L*.55)*(materialAt(f,'carpet')-fa);A+=Math.min(3,s.L*s.H*.3)*(materialAt(f,'curtain')-wa);}
 const low=f<125?Math.sqrt(Math.max(1,f)/125):1;
 if(s.type!=='office')A+=(s.seatType==='sofa'?1.5:.6)*interpolateBands(f,[.10,.28,.50,.70,.81,.82])*low;
 A+=interpolateBands(f,c.furniture)*low;
 for(const {p,k,d,area,subtract} of c.items){
  const delta=area*(alphaAt(s,k,f,d)-(subtract?materialAt(f,subtract):0));
  A+=delta;
  // Pressure-driven resonators damp a room mode according to their overlap
  // with its pressure field. The finite area average and a bounded pressure
  // factor are a conservative lumped approximation, not a full wave solver.
  if(mode&&delta>0&&isPressureProduct(k))A+=delta*(modeCoupling(s,mode,p,d)-1);
 }
 const mean=clamp(A/c.S,.002,.96),air=interpolateBands(f,[0,0,0,.0001,.0005,.0015]);
 return (24*Math.LN10/speed(s))*c.V/(-c.S*Math.log1p(-mean)+4*air*c.V);
}
// Seconds, Eyring-style prediction at an arbitrary frequency. At 31.5 / 63 Hz
// the diffuse-field assumption is weak: this is an indicative decay estimate.
export function decayEstimate(s,f,bare=false){return lossAt(s,f,decayContext(s,bare));}
export function rt60(s,bare=false){const context=decayContext(s,bare);return oct.map(f=>lossAt(s,f,context));}
function avgCos2(n,D,center,length){
 if(!n)return 1;
 const k=Math.PI*n/D,a=clamp(center-length/2,0,D),b=clamp(center+length/2,0,D);
 return b-a<1e-8?Math.cos(k*center)**2:.5+(Math.sin(2*k*b)-Math.sin(2*k*a))/(4*k*(b-a));
}
export function modeCoupling(s,m,p,d=dim(s,p.k,p.id)){
 const face=canRotatePanel(p.k)&&s.itemOverrides?.[p.id]?.panelTurn===90?{...d,w:d.h,h:d.w}:d;let x=p.x,z=p.z,w=face.w,depth=face.d,height=face.h;
 if(p.zone==='corner'){x+=p.sx*d.w/2;z+=p.sz*d.w/2;depth=d.w;}
 else if(isTube(p.k))depth=d.w;
 else if(p.zone==='left'||p.zone==='right'){w=face.d;depth=face.w;}else if(p.zone==='ceiling'){depth=face.h;height=face.d;}
 const sq=avgCos2(m.x,s.W,x,w)*avgCos2(m.y,s.H,p.y,height)*avgCos2(m.z,s.L,z,depth);
 const normalization=2**((m.x>0)+(m.y>0)+(m.z>0));
 // Avoid an unjustified ideal mathematical corner gain for a finite resonator.
 return clamp(normalization*sq,.05,3);
}
// Seconds, mode-specific damping prediction; retained separately from the
// global Eyring RT estimate and never presented as a measured reverberation time.
export function modalDecay(s,m,bare=false,context=null){return lossAt(s,m.f,context||decayContext(s,bare),m);}

export const schroeder=(s,rt=rt60(s))=>2000*Math.sqrt(rt[2]/volume(s));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
// The cabinet interior is not a valid listening sample. Bound point-source
// divergence at a conservative effective radius (40 cm woofer enclosure).
const sourceMinRadius=(s,p)=>p===s.sub?.22:.35;
export const acousticSourceDistance=(s,p,receiver)=>Math.max(sourceMinRadius(s,p),dist(p,receiver));
const bounceDef=s=>[
 {id:'left',name:'Левая стена (X=0)',axis:'x',plane:0},{id:'right',name:'Правая стена (X=W)',axis:'x',plane:s.W},{id:'front',name:'Исходная стена (Z=0)',axis:'z',plane:0},{id:'rear',name:'Противоположная стена (Z=L)',axis:'z',plane:s.L},{id:'floor',name:'Пол',axis:'y',plane:0},{id:'ceiling',name:'Потолок',axis:'y',plane:s.H}].map(b=>({...b,zone:wallRole(s,b.id),zones:wallZones(s,b.id)}));
export function reflections(s,source=s.Ls,ear=s.ear){return bounceDef(s).map(b=>{const mirror={...source,[b.axis]:2*b.plane-source[b.axis]};const t=(b.plane-ear[b.axis])/(mirror[b.axis]-ear[b.axis]);const point={x:ear.x+t*(mirror.x-ear.x),y:ear.y+t*(mirror.y-ear.y),z:ear.z+t*(mirror.z-ear.z)};const direct=dist(source,ear),path=dist(mirror,ear);return {...b,point,path,direct,extra:path-direct,ms:(path-direct)/speed(s)*1000,valid:t>=0&&t<=1};})}
function band(f,arr){if(f<=oct[0])return arr[0];if(f>=oct[5])return arr[5];const i=oct.findIndex(x=>x>=f);const t=Math.log(f/oct[i-1])/Math.log(oct[i]/oct[i-1]);return arr[i-1]*(1-t)+arr[i]*t;}
export function reflectionAbsorption(s,b,f,bare=false,layout=null){let a=materialAt(f,b.id==='floor'?s.floor:b.id==='ceiling'?'plaster':s.wall==='gypsum'?'gypsum':s.finish);const p=b.point;
 if(s.soft&&p&&b.id==='floor'&&Math.abs(p.x-s.W/2)<=s.W*.32&&Math.abs(p.z-s.L*.53)<=s.L*.275)a=materialAt(f,'carpet');
 if(s.soft&&p&&b.id==='left'){const w=Math.min(1.48,s.L*.29),h=Math.min(1.36,s.H*.48),y=Math.min(s.H-h/2-.2,s.H*.59),z=s.L*.73;if(Math.abs(p.z-z)<w/2+.24&&p.y>=0&&p.y<=y+h/2)a=materialAt(f,'curtain');}
 if(!bare&&p){for(const item of layout||acousticLayout(s).placed){if(item.zone!==b.id||!['side','front','rear','tallPanel','ceiling','diffuser','genvoice','membraneMulti',...newSiteWallKeys].includes(item.k))continue;const d=mountedDim(s,item.k,item.id);let margin;if(item.zone==='ceiling')margin=Math.min(d.w/2-Math.abs(p.x-item.x),d.h/2-Math.abs(p.z-item.z));else if(item.zone==='left'||item.zone==='right')margin=Math.min(d.w/2-Math.abs(p.z-item.z),d.h/2-Math.abs(p.y-item.y));else margin=Math.min(d.w/2-Math.abs(p.x-item.x),d.h/2-Math.abs(p.y-item.y));if(margin>=0){ // Wavelength-dependent edge smoothing is an explicit heuristic, not a diffraction solver.
 const blend=clamp(.5+margin/Math.max(.025,Math.min(.25,speed(s)/(8*f))),0,1);a=a+(alphaAt(s,item.k,f,dim(s,item.k,item.id))-a)*blend;break;}}}
 return clamp(a,0,.99);}
export const pressureReflection=alpha=>Math.sqrt(clamp(1-alpha,0,1));
export const modalQ=(f,T)=>Math.max(.05,Math.PI*f*T/(3*Math.LN10));
export function modalTerm(s,m,f,T,shapeProduct){const scale=speed(s)**2/(Math.PI*volume(s))*2**m.order*shapeProduct,a=m.f*m.f-f*f,b=f*m.f/modalQ(m.f,T),den=a*a+b*b;return {re:scale*a/den,im:-scale*b/den};}
function shape(s,m,p){return Math.cos(Math.PI*m.x*p.x/s.W)*Math.cos(Math.PI*m.y*p.y/s.H)*Math.cos(Math.PI*m.z*p.z/s.L)}
export const sbir=(s,p)=>{const a=reflections(s,p),roles=wallRoles(s),distance=r=>Math.abs(p[r.axis]-r.plane),nearest=ids=>a.filter(r=>ids.includes(r.id)).sort((x,y)=>distance(x)-distance(y))[0],front=nearest(roles.front),side=nearest(roles.side.filter(id=>id!==front?.id))||nearest(roles.side);const exact=r=>r?.valid&&r.extra>.005?speed(s)/(2*r.extra):null;return {front:speed(s)/(4*Math.max(.05,distance(front))),side:speed(s)/(4*Math.max(.05,distance(side))),frontExact:exact(front),sideExact:exact(side),frontWall:front?.id,sideWall:side?.id};};
function memo(map,key,make,limit=24){if(map.has(key))return map.get(key);const r=make();map.set(key,r);if(map.size>limit)map.delete(map.keys().next().value);return r;}
function pointKey(p){return p.x+'|'+p.y+'|'+p.z}
function axisShape(s,p,prep){if(!prep.axis)prep.axis=new Map();if(!prep.maxMode){const max=[0,0,0];for(const m of prep.ms){max[0]=Math.max(max[0],m.x);max[1]=Math.max(max[1],m.y);max[2]=Math.max(max[2],m.z)}prep.maxMode=max;}
 return memo(prep.axis,pointKey(p),()=>[Array.from({length:prep.maxMode[0]+1},(_,i)=>Math.cos(Math.PI*i*p.x/s.W)),Array.from({length:prep.maxMode[1]+1},(_,i)=>Math.cos(Math.PI*i*p.y/s.H)),Array.from({length:prep.maxMode[2]+1},(_,i)=>Math.cos(Math.PI*i*p.z/s.L))],32);}
function sourceResponse(s,f,source,ear,ms,rt,bare,prep){if(!prep.reflectionCache)prep.reflectionCache=new Map();const data=memo(prep.reflectionCache,pointKey(source)+';'+pointKey(ear),()=>({distance:dist(source,ear),r:acousticSourceDistance(s,source,ear),bounce:reflections(s,source,ear)}));const r=data.r,k=2*Math.PI*f/speed(s);let re=1,im=0;if(prep.layoutContext!==s||prep.layoutBare!==bare){prep.layout=bare?[]:acousticLayout(s).placed;prep.layoutContext=s;prep.layoutBare=bare;prep.modalDecays=null;prep.modalWeights=null;}const layout=bare?[]:prep.layout;
 for(const b of data.bounce){if(!b.valid)continue;const a=reflectionAbsorption(s,b,f,bare,layout),co=pressureReflection(a)*r/Math.max(sourceMinRadius(s,source),b.path);const phase=-k*b.extra;re+=co*Math.cos(phase);im+=co*Math.sin(phase);}re/=r;im/=r;
 // Physically scaled Neumann modal Green function, with damping derived from RT60.
 // Blend the truncated modal field into the first-image field instead of adding both at full strength.
 const transition=clamp(schroeder(s,rt),100,220),low=.62*transition,high=Math.min(290,1.3*transition),blend=(1-(clamp((f-low)/(high-low),0,1)**2*(3-2*clamp((f-low)/(high-low),0,1))))*clamp((data.distance-.35)/.8,0,1);
 if(blend>0){const S=axisShape(s,source,prep),E=axisShape(s,ear,prep),scale=speed(s)**2/(Math.PI*volume(s));let mr=-scale/(f*f),mi=0; // n=(0,0,0): uniform cavity pressure term.
 if(!prep.modalDecays){const context=decayContext(s,bare,layout);prep.modalDecays=ms.map(m=>modalDecay(s,m,bare,context));}if(!prep.modalWeights)prep.modalWeights=new Map();const weights=memo(prep.modalWeights,String(f),()=>ms.map((m,i)=>{const t=modalTerm(s,m,f,prep.modalDecays[i],1),taper=clamp((300-m.f)/40,0,1);return [t.re*taper,t.im*taper]}),180);
 for(let i=0;i<ms.length;i++){const m=ms[i],v=S[0][m.x]*S[1][m.y]*S[2][m.z]*E[0][m.x]*E[1][m.y]*E[2][m.z];mr+=weights[i][0]*v;mi+=weights[i][1]*v;}
 const c=Math.cos(k*data.distance),sn=Math.sin(k*data.distance),ar=mr*c-mi*sn,ai=mr*sn+mi*c;re=re*(1-blend)+ar*blend;im=im*(1-blend)+ai*blend;}
 return {re,im,r,distance:data.distance};}

export function lr4Magnitudes(f,xo){const k=(f/xo)**4;return [k/(1+k),1/(1+k)]}
const lr=lr4Magnitudes;
export function directReference(s,f,ear=s.ear){const L=Math.max(.35,dist(s.Ls,ear)),R=Math.max(.35,dist(s.Rs,ear));let ref=(1/L**2+1/R**2)/2;if(s.system==='2.1'){const Sub=acousticSourceDistance(s,s.sub,ear),[hp,lp]=lr(f,s.xo);ref=((hp/L+lp/Sub)**2+(hp/R+lp/Sub)**2)/2;}return ref;}
export function level(s,f,ear=s.ear,bare=false,prepared){const prep=prepared||{ms:modes(s,300),rt:rt60(s,bare)},ms=prep.ms,rt=prep.rt;const L=sourceResponse(s,f,s.Ls,ear,ms,rt,bare,prep),R=sourceResponse(s,f,s.Rs,ear,ms,rt,bare,prep);let ref=(1/L.r**2+1/R.r**2)/2,energy=(L.re**2+L.im**2+R.re**2+R.im**2)/2;
  if(s.system==='2.1'){const Sub=sourceResponse(s,f,s.sub,ear,ms,rt,bare,prep);const [hp,lp]=lr(f,s.xo);const sign=s.phase===180?-1:1;
    const combine=a=>{const d=2*Math.PI*f*(Sub.distance-a.distance)/speed(s),re=Sub.re*Math.cos(d)+Sub.im*Math.sin(d),im=Sub.im*Math.cos(d)-Sub.re*Math.sin(d);return (hp*a.re+lp*sign*re)**2+(hp*a.im+lp*sign*im)**2};energy=(combine(L)+combine(R))/2;ref=((hp/L.r+lp/Sub.r)**2+(hp/R.r+lp/Sub.r)**2)/2}
 return clamp(10*Math.log10(Math.max(1e-8,energy/(Number.isFinite(prep.fixedReference)&&prep.fixedReference>0?prep.fixedReference:ref))),-36,36);
}
export function subLevel(s,f,ear=s.ear,prepared){const prep=prepared||{ms:modes(s,300),rt:rt60(s)},r=sourceResponse(s,f,s.sub,ear,prep.ms,prep.rt,false,prep),ref=Number.isFinite(prep.fixedSubReference)&&prep.fixedSubReference>0?prep.fixedSubReference:1/acousticSourceDistance(s,s.sub,s.ear)**2;return clamp(10*Math.log10(Math.max(1e-8,(r.re*r.re+r.im*r.im)/ref)),-36,36);}
export function stereoGeometry(s){const base=dist(s.Ls,s.Rs),l=dist(s.Ls,s.ear),r=dist(s.Rs,s.ear),angle=Math.acos(clamp((l*l+r*r-base*base)/(2*Math.max(.0001,l*r)),-1,1))*180/Math.PI;return {base,l,r,angle,behind:toLocal(s,s.ear).v-Math.max(toLocal(s,s.Ls).v,toLocal(s,s.Rs).v)};}
export function curve(s,full=false,bare=false,n=null){const a=20,b=full?20000:250,prepared={ms:modes(s,300),rt:rt60(s,bare)},log=(lo,hi,count)=>Array.from({length:count},(_,i)=>lo*(hi/lo)**(i/(count-1)));const freqs=n?log(a,b,n):full?[...log(20,300,241),...log(300,20000,181).slice(1)]:log(a,b,241);return freqs.map(f=>({f,db:level(s,f,s.ear,bare,prepared)}));}
// The floor footprints below match (or conservatively enclose) the 3D stand,
// cabinet, rack, studio desk and seat. These are geometric, not acoustic driver data.
const cabinetRadius=s=>Math.max(speakerGeometry(s,'Ls').radius,speakerGeometry(s,'Rs').radius);
const rectangleClearance=distanceToOrientedRect;
function workstation(s){return s.type==='hifi'?orientedFurniture(s,'rack'):s.type==='studio'?orientedFurniture(s,'desk'):null;}
function seatBounds(s){return orientedFurniture(s,'seat');}
function nearCorner(s,p,r){
 const w=Math.max(s.qty?.trap?dim(s,'trap').w:0,s.qty?.tube?dim(s,'tube').w:0,s.qty?.tubeMembrane?dim(s,'tubeMembrane').w:0);
 const d=Math.max(s.qty?.trap?dim(s,'trap').d:0,s.qty?.tube?dim(s,'tube').w:0,s.qty?.tubeMembrane?dim(s,'tubeMembrane').w:0);
 if(!w||!d)return false;
 return [w/2,s.W-w/2].some(x=>[d/2,s.L-d/2].some(z=>rectangleClearance(p,{x,z,w,d})<r));
}
function pinnedFloorConflict(s,p,r){
 for(const item of s.manualPlacements||[]){
  if(item.zone!=='floor')continue;const key=item.id.split(':')[0];if(!specs[key])continue;
  const d=dim(s,key,item.id),co=Math.abs(Math.cos(item.rot||0)),si=Math.abs(Math.sin(item.rot||0));
  const g=key==='screen'?screenGeometry(d,s.screenSections):null;
  let w=g?.width??(isMobilePanel(key)?d.w+.15:d.w),depth=g?.depth??(isMobilePanel(key)?Math.max(.25,d.d):d.d);
  [w,depth]=[co*w+si*depth,si*w+co*depth];
  if(rectangleClearance(p,{x:item.x,z:item.z,w,d:depth})<r+.03)return key;
 }
 return null;
}
export function stereoSubConflict(s,p=s.sub){
 if(s.system!=='2.1')return null;
 const r=.31;
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return 'invalid';
 if(p.x<r||p.x>s.W-r||p.z<r||p.z>s.L-r)return 'wall';
 if(s.type==='hifi'){const h=hifiSubConflict(s,p);if(h)return h;}
 const desk=workstation(s);
 if(desk&&rectangleClearance(p,desk)<r+.035)return s.type==='hifi'?'rack':'desk';
 for(const key of ['Ls','Rs'])if(Math.hypot(s[key].x-p.x,s[key].z-p.z)<r+cabinetRadius(s)+.05)return key;
 if(rectangleClearance(p,seatBounds(s))<r+.035)return 'seat';
 if(nearCorner(s,p,r+.02))return 'trap';
 // constrainCinema() uses an axis-aligned corner safety box; honor the
 // same conservative boundary so normalize() cannot move the scored result.
 if(s.type==='cinema'){
  const w=Math.max(s.qty?.trap?dim(s,'trap').w:0,s.qty?.tube?dim(s,'tube').w:0,s.qty?.tubeMembrane?dim(s,'tubeMembrane').w:0),d=Math.max(s.qty?.trap?dim(s,'trap').d:0,s.qty?.tube?dim(s,'tube').w:0,s.qty?.tubeMembrane?dim(s,'tubeMembrane').w:0);
  if(w&&d&&[0,s.W].some(x=>[0,s.L].some(z=>Math.abs(p.x-x)<w+.32&&Math.abs(p.z-z)<d+.32)))return 'trap';
 }

 // Check explicitly pinned floor items first; don't silently jump that item out of the way.
 return pinnedFloorConflict(s,p,r)||furnitureConflictAt(s,p,r);
}
export function safeStereoSub(s,requested=s.sub){
 const point={...requested,y:.23};if(!stereoSubConflict(s,point))return point;
 const r=.31,base={x:clamp(point.x,r,s.W-r),z:clamp(point.z,r,s.L-r)};
 let best=null,score=Infinity;
 const xs=[base.x,...Array.from({length:Math.ceil(s.W/.15)},(_,i)=>r+i*.15).filter(x=>x<=s.W-r),s.W-r],
       zs=[base.z,...Array.from({length:Math.ceil(s.L/.15)},(_,i)=>r+i*.15).filter(z=>z<=s.L-r),s.L-r];
 for(const x of xs)for(const z of zs){const p={x,y:.23,z};if(stereoSubConflict(s,p))continue;const v=Math.hypot(x-base.x,z-base.z)+.01*z;if(v<score){score=v;best=p;}}
 return best||point;
}
export function speakerClear(s){
 if(s.type==='office')return true;
 const r=cabinetRadius(s),desk=workstation(s),seat=seatBounds(s);
 for(const q of [desk,seat])if(q){const cr=Math.hypot(q.w,q.d)/2;if(furnitureConflictAt(s,q,cr)||pinnedFloorConflict(s,q,cr))return false;}
 return ['Ls','Rs'].every(k=>{const p=s[k];return p.x>=r&&p.x<=s.W-r&&p.z>=r&&p.z<=s.L-r&&(!desk||rectangleClearance(p,desk)>=r)&&rectangleClearance(p,seat)>=r&&!nearCorner(s,p,r*.9)&&!pinnedFloorConflict(s,p,r)&&!furnitureConflictAt(s,p,r);})&&Math.hypot(s.Ls.x-s.Rs.x,s.Ls.z-s.Rs.z)>=2*r+.1;
}

export function placement(s,preset){
 if(s.type==='office')return normalize(s);
 const next=clone(s),f=orientationFrame(s);
 if(s.type==='cinema'){cinemaPreset(next,preset);if(next.system==='2.1')next.sub=safeStereoSub(next,next.sub);return normalize(next);}
 const radius=cabinetRadius(s),edge=Math.max(radius+.08,Math.min(.5,f.width*.15)),maxOff=Math.max(.35,f.width/2-edge),minFront=Math.max(radius+.04,.29);
 const maxDepth=maxOff*Math.sqrt(3),minDepth=Math.min(s.type==='studio'?1.18:1.50,maxDepth);
 let earV=clamp(f.length*(preset==='living'?.62:preset==='close'?.28:.38),.65,f.length-.5);
 let front=preset==='close'?minFront:clamp(f.length*(preset==='living'?.15:.075),.42,Math.max(.42,earV-minDepth));
 const y=(s.Ls.y+s.Rs.y)/2;
 if(f.id==='corner'){
  const targetEar=earV,targetFront=preset==='close'?Math.max(.65,radius*Math.SQRT2):earV*(preset==='living'?.36:.40);
  let best=null,score=Infinity;
  const earValues=[targetEar,...Array.from({length:Math.ceil(f.length/.1)},(_,i)=>.65+i*.1)];
  for(const ev of earValues){if(ev>.0&&ev<f.length-.56){for(let v=Math.max(.45,edge*Math.SQRT2);v<ev-.55;v+=.055){
   const off=Math.hypot(ev-v,y-s.ear.y)*Math.tan((preset==='close'?55:60)*Math.PI/360);if(off<(preset==='close'?.35:.42)||off>lateralLimit(s,v,edge))continue;
   const candidate={...next,ear:fromLocal(s,{u:0,v:ev,y:s.ear.y}),Ls:fromLocal(s,{u:-off,v,y}),Rs:fromLocal(s,{u:off,v,y})};
   if(!speakerClear(candidate))continue;
   const value=(preset==='close'?1:3)*Math.abs(ev-targetEar)+(preset==='close'?8:1)*Math.abs(v-targetFront)+Math.max(0,(preset==='close'?.8:1.3)-2*off)*2;
   if(value<score){score=value;best={ev,v,off};}
  }}}
  if(best){earV=best.ev;front=best.v;next.ear=fromLocal(s,{u:0,v:earV,y:s.ear.y});next.Ls=fromLocal(s,{u:-best.off,v:front,y});next.Rs=fromLocal(s,{u:best.off,v:front,y});}
  else {front=f.length*.35;earV=f.length*.70;const off=Math.max(.12,Math.min(lateralLimit(s,front,radius+.025),Math.hypot(earV-front,y-s.ear.y)/Math.sqrt(3)));next.ear=fromLocal(s,{u:0,v:earV,y:s.ear.y});next.Ls=fromLocal(s,{u:-off,v:front,y});next.Rs=fromLocal(s,{u:off,v:front,y});}
 }else{
  if(preset==='close')earV=clamp(Math.min(earV,front+maxDepth),front+minDepth,f.length-.5);
  else {front=Math.max(front,earV-maxDepth);if(earV-front<minDepth){front=Math.max(minFront,earV-minDepth);if(earV-front<minDepth)earV=Math.min(f.length-.5,front+minDepth);}}
  const off=Math.min(maxOff,Math.max(.35,Math.hypot(earV-front,y-s.ear.y)/Math.sqrt(3)));
  next.ear=fromLocal(s,{u:0,v:earV,y:s.ear.y});next.Ls=fromLocal(s,{u:-off,v:front,y});next.Rs=fromLocal(s,{u:off,v:front,y});
 }
 if(next.system==='2.1'){const sv=Math.max(.34,front+.34),su=-Math.min(f.width*.27,lateralLimit(s,sv,.31));next.sub=safeStereoSub(next,fromLocal(s,{u:su,v:sv,y:.23}));}
 return normalize(next);
}
const searchFreqs=Array.from({length:28},(_,i)=>25*(220/25)**(i/27));
function acousticScore(s,values){
 const avg=values.reduce((a,b)=>a+b,0)/values.length,rms=Math.sqrt(values.reduce((a,b)=>a+(b-avg)**2,0)/values.length),worst=Math.min(...values),g=stereoGeometry(s);
 const penalty=Math.abs(g.angle-60)*.11+(.7<toLocal(s,s.Ls).v&&toLocal(s,s.Ls).v<1.2?.3:0);
 return {rms,score:rms+.12*Math.max(0,-worst-8)+penalty};
}
function stereoAdmissible(s){const g=stereoGeometry(s),f=orientationFrame(s),a=toLocal(s,s.Ls),b=toLocal(s,s.Rs),e=toLocal(s,s.ear),minBase=s.type==='hifi'?Math.min(1.70,f.width*.47):Math.min(1.1,f.width*.38);
 return g.base>=minBase&&g.behind>=(s.type==='hifi'?.95:s.type==='studio'?1.08:.65)&&g.angle>=50&&g.angle<=70&&Math.abs(g.l-g.r)<=.12&&Math.abs(e.u)<.2&&a.u<b.u&&Math.abs(a.u+b.u)<.2&&Math.abs(a.v-b.v)<.2&&speakerClear(s);
}
function stereoSearchKey(s){return [s.Ls.x,s.Ls.z,s.Ls.y,s.Rs.x,s.Rs.z,s.Rs.y,s.ear.x,s.ear.z,s.ear.y].map(n=>n.toFixed(5)).join('|');}
function searchSubPoints(s){
 const r=.31,p=(x,z)=>({x:clamp(x,r,s.W-r),y:.23,z:clamp(z,r,s.L-r)});
 const points=[];
 // Cover the front wall, sides and rear rather than assuming a front corner.
 for(const fx of [.1,.25,.5,.75,.9])for(const fz of [.07,.24,.50,.76,.93])points.push(p(s.W*fx,s.L*fz));
 return points;
}
export function optimize(s){
 if(s.type==='office')return null;
 const ms=modes(s,300),freq=searchFreqs,preps=new Map(),seen=new Set(),review=new Map();let best=null,count=0,stereoCount=0,subCount=0;
 const prepFor=n=>{const rt=rt60(n),key=rt.join(',');if(!preps.has(key)){preps.set(key,{ms,rt});if(preps.size>8)preps.delete(preps.keys().next().value);}return preps.get(key);};
 function evaluate(n){
  if(n.system==='2.1'&&stereoSubConflict(n))return;
  if(fixedPins.length){const placed=acousticLayout(n).placed;if(fixedPins.some(p=>!placed.some(q=>q.id===p.id&&q.manual&&q.zone===p.zone&&Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)<.001)))return;}
  const sk=stereoSearchKey(n),key=sk+(n.system==='2.1'?'|'+n.sub.x.toFixed(4)+'|'+n.sub.z.toFixed(4):'');
  if(seen.has(key))return;seen.add(key);const prep=prepFor(n);
  const oldPhase=n.phase,phases=n.system==='2.1'?[oldPhase,oldPhase===180?0:180]:[oldPhase];
  if(n.system==='2.1')subCount++;
  let local=null;
  for(const phase of phases){
   // The two phases differ only by polarity. Re-use the same modal weights,
   // axis shapes and reflection geometry, and retain the user's phase on ties.
   n.phase=phase;const values=freq.map(f=>level(n,f,n.ear,false,prep));
   const scored=acousticScore(n,values);count++;
   if(!local||scored.score<local.score-1e-8)local={...scored,s:{...n,sub:{...n.sub}},phase};
  }
  n.phase=oldPhase;
  if(!local)return;
  if(!review.has(sk)||review.get(sk).score>local.score)review.set(sk,local);
  if(!best||local.score<best.score-1e-8)best=local;
 }
 const source=normalize(s),stereoSeen=new Set(),fixedPins=acousticLayout(source).placed.filter(p=>p.manual);
 function offer(n,withCurrent=false){
  if(n.type==='cinema')constrainCinema(n,{protectScreen:true});
  if(!stereoAdmissible(n))return;
  const sk=stereoSearchKey(n);if(stereoSeen.has(sk))return;stereoSeen.add(sk);stereoCount++;
  if(n.system!=='2.1'){evaluate(n);return;}
  // Coarse joint search: assess each stereo geometry at two widely different
  // feasible positions before selecting candidates for a full subwoofer search.
  if(withCurrent&&!stereoSubConflict(n))evaluate(n);
  const points=[{x:n.W*.23,z:.36,y:.23},{x:n.W*.76,z:n.L*.68,y:.23},...searchSubPoints(n)];
  let valid=0;for(const p of points){if(stereoSubConflict(n,p))continue;evaluate({...n,sub:p});if(++valid>=2)break;}
 }
 offer(source,true);
 for(const preset of ['classic','living','close'])offer(placement(source,preset));
 const frame=orientationFrame(source),rad=cabinetRadius(source)+.05;
 for(const ez of [.32,.38,.43,.50,.56,.62,.68,.76])for(const sz of (frame.id==='corner'?[.13,.20,.27,.34,.41]:[.06,.08,.12,.17,.22]))for(const spread of [.18,.22,.28,.34]){
  if(sz>=ez-.12)continue;const n=clone(source),ev=frame.length*ez,sv=clamp(frame.length*sz,.32,frame.length-.5),off=frame.id==='corner'?lateralLimit(source,sv,rad)*spread/.34:frame.width*spread;
  if(off<.35)continue;
  n.ear=fromLocal(source,{u:0,v:ev,y:source.ear.y});
  n.Ls=fromLocal(source,{u:-off,v:sv,y:source.Ls.y});n.Rs=fromLocal(source,{u:off,v:sv,y:source.Rs.y});
  offer(n);
 }
 if(source.system==='2.1'&&best){
  // Refine joint search on the strongest four independent stereo geometries.
  const shortlist=[...review.values()].sort((a,b)=>a.score-b.score).slice(0,4);
  for(const result of shortlist){const base=result.s;for(const sub of searchSubPoints(base))evaluate({...base,sub});}
  // Local search around the globally best feasible woofer point.
  const base=best.s,stepX=Math.max(.12,base.W*.046),stepZ=Math.max(.12,base.L*.045);
  for(const dx of [-stepX,0,stepX])for(const dz of [-stepZ,0,stepZ])evaluate({...base,sub:{x:clamp(base.sub.x+dx,.31,base.W-.31),z:clamp(base.sub.z+dz,.31,base.L-.31),y:.23}});
 }
 if(best){best.s=normalize(best.s);best.count=count;best.stereoCount=stereoCount;best.subCount=subCount;}
 return best;
}
export function estimate(s){let sum=0,missing=0,count=0,lines=[];for(const k of Object.keys(specs)){const q=s.qty[k];if(!q)continue;count+=q;const prices=Array.from({length:q},(_,i)=>pricedItem(k,s.prices[k],dim(s,k,k+':'+i),s.avitoPricesVersion));const total=prices.some(p=>p===null)?null:prices.reduce((a,b)=>a+b,0);if(total===null)missing++;else sum+=total;lines.push({k,q,p:prices.every(p=>p===prices[0])?prices[0]:total/q,total,name:specs[k].name})}return {sum,missing,count,lines}}
export function nearestModes(s){return modes(s,250).filter(m=>m.order===1).slice(0,9)}
