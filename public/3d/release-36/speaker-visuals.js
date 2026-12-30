/*
 * Original diagram thumbnails generated from cabinet proportions and verified
 * crossover topology, not manufacturer's product images. Cabinet colour,
 * contour, driver locations, finishes and stands are illustrative only.
 * These are not measurements nor acoustic-model parameters.
 */
import {getSpeaker,speakerCatalog} from './speaker-catalog.js';
import {speakerWaysData} from './speaker-ways.js';
import {speakerFaceDrivers} from './speaker-geometry.js';
import {speakerLook} from './speaker-look.js';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const finite=(v,f)=>Number.isFinite(+v)&&+v>0?+v:f;
const lookup=row=>typeof row==='string'?getSpeaker(row):row;
export const speakerWays=row=>{const n=lookup(row)?.ways;return [2,2.5,3].includes(n)?n:null;};
export const speakerWaysLabel=row=>({2:'Двухполосные',2.5:'2,5-полосные',3:'Трёхполосные'}[speakerWays(row)]||'Полосность не подтверждена');
export const speakerTypeLabel=row=>lookup(row)?.type==='tower'?'Напольные':'Полочные / на стойках';
export function speakerWaysSource(row){return lookup(row)?.waysSource||null;}
const searchNormal=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/ё/g,'е').replace(/,/g,'.').replace(/[‐–—−]/g,'-').trim();
const searchTerms=(v)=>searchNormal(v).split(/\s+/).filter(Boolean);
export function filterSpeakers({query='',category='all',type='all',ways='all',inches='all'}={}){
 const q=searchTerms(query),nways=String(ways).replace(',','.'),ni=String(inches).replace(',','.');
 return speakerCatalog.filter(row=>{
  if(category!=='all'&&category!==row.category)return false;
  if(type!=='all'&&(type==='stand'?row.type==='tower':row.type!==type))return false;
  if(nways!=='all'&&(nways==='unknown'?speakerWays(row)!==null:Number(nways)!==speakerWays(row)))return false;
  if(ni!=='all'&&Number(ni)!==row.wooferInches)return false;
  const hay=searchNormal([row.name,row.id,row.category==='studio'?'студийные студия monitor':'hifi hi-fi хайфай',speakerTypeLabel(row),speakerWaysLabel(row),String(row.wooferInches)+'″',String(row.wooferInches)+' дюймов'].map(v=>v+' '+(globalThis.acousticLocalization?.translate(v)||v)).join(' '));
  return q.every(term=>hay.includes(term));
 });
}
const thumbCache=new Map();
const r2=n=>Number(n.toFixed(2));
function cabinet(row){
 const tower=row.type==='tower',lf=.0254*finite(row.wooferInches,5);
 const d=row.dimensions||{};
 const horizontal=row.horizontal===true||d.w>d.h*1.12;
 const count=Math.round(clamp(finite(row.wooferCount,1),1,4));
 const w=finite(d.w,tower?Math.max(.18,lf*1.35):horizontal?Math.max(.34,lf*(count+1.35)):Math.max(.13,lf*1.35));
 const h=finite(d.h,tower?1.02:horizontal?Math.max(.15,lf*1.35):Math.max(.22,lf*(count+1.55)));
 return {tower,horizontal,w,h,d:finite(d.d,Math.max(.17,lf*1.5)),lf,count};
}
// The same manufacturer palette and driver placement are used in thumbnails
// and 3D. A finish is an original illustration, not a manufacturer's photo.
export function speakerThumbnail(rowOrId){
 const raw=lookup(rowOrId);if(!raw)return '';
 const row={...raw,...(speakerWaysData(raw.id)||{})};
 const key=row.id?row.id+'|'+row.wooferInches+'|'+JSON.stringify(row.dimensions||{}):'';if(key&&thumbCache.has(key))return thumbCache.get(key);
 const c=cabinet(row),p=speakerLook(row),px=220,py=176,inset=12,depthRatio=clamp(c.d/c.w,.5,2.1);
 const maxW=c.tower?72:c.horizontal?148:115,maxH=c.tower?148:119;
 const scale=Math.min(maxW/c.w,maxH/c.h),w=c.w*scale,h=c.h*scale,d=clamp(w*.24*depthRatio,10,28),dy=d*.43;
 const standH=c.tower?0:24,x=(px-w-d)/2,y=py-inset-h-standH,cx=x+w*.5,cy=y+h*.5;
 const rad=Math.max(1.2,Math.min(w,h)*p.bevel*1.35),pts=a=>a.map(v=>v.map(r2).join(',')).join(' ');
 const front=`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(rad)}" fill="url(#front)" stroke="#24282a" stroke-width=".7"/>`;
 const side=`<path d="M${r2(x+w-rad)} ${r2(y)} L${r2(x+w+d-rad*.5)} ${r2(y-dy)} Q${r2(x+w+d)} ${r2(y-dy)} ${r2(x+w+d)} ${r2(y-dy+rad*.6)} L${r2(x+w+d)} ${r2(y+h-dy-rad*.5)} Q${r2(x+w+d)} ${r2(y+h-dy)} ${r2(x+w+d-rad*.6)} ${r2(y+h-dy)} L${r2(x+w-rad)} ${r2(y+h)} Z" fill="url(#side)" stroke="#282c2d" stroke-opacity=".4" stroke-width=".7"/>`;
 const topPoly=`<polygon points="${pts([[x+rad,y],[x+d,y-dy],[x+w+d-rad*.5,y-dy],[x+w-rad,y]])}" fill="${p.top}" stroke="#252b2a" stroke-opacity=".45" stroke-width=".7"/>`;
 const stand=c.tower?`<rect x="${r2(x-3)}" y="${r2(y+h-1)}" width="${r2(w+6)}" height="4" rx="2" fill="#222728"/>`:
   `<path d="M${r2(cx-4)} ${r2(y+h)}h8v20h-8z" fill="#595b59"/><rect x="${r2(cx-w*.38)}" y="${r2(y+h+19)}" width="${r2(w*.76)}" height="5" rx="2" fill="#353c3d"/>`;
 const wg={...c,wooferRadius:c.lf/2,tweeterRadius:Math.min(.032,c.w*.16),tweeterY:c.h*.25};
 const slots=speakerFaceDrivers({monitorInches:row.wooferInches},'Ls',wg,row);
 const drivers=slots.map(([yy,r,kind,xx=0])=>{
  const rr=Math.max(1.9,r*scale*.92),X=r2(cx+xx*scale),Y=r2(cy-yy*scale),R=r2(rr);
  if(kind==='tweeter'){
   if(p.tweeter==='coax')return `<circle cx="${X}" cy="${Y}" r="${r2(rr*1.18)}" fill="#697773" stroke="${p.rim}" stroke-width=".7"/><path d="M${r2(X-rr*.82)} ${Y}h${r2(rr*1.64)}M${X} ${r2(Y-rr*.82)}v${r2(rr*1.64)}" stroke="#d4d7cf" stroke-width=".6"/><circle cx="${X}" cy="${Y}" r="${r2(rr*.45)}" fill="#c6cec8"/>`;
   if(p.tweeter==='ribbon'){const a=Math.min(rr*2.7,w*.35),b=Math.min(rr*1.65,h*.13);return `<rect x="${r2(X-a)}" y="${r2(Y-b)}" width="${r2(a*2)}" height="${r2(b*2)}" rx="1.5" fill="#161c20"/><rect x="${r2(X-a*.58)}" y="${r2(Y-b*.59)}" width="${r2(a*1.16)}" height="${r2(b*1.18)}" rx=".8" fill="#c4a25a"/><path d="M${r2(X-a*.36)} ${r2(Y-b*.58)}v${r2(b*1.16)}M${X} ${r2(Y-b*.58)}v${r2(b*1.16)}M${r2(X+a*.36)} ${r2(Y-b*.58)}v${r2(b*1.16)}" stroke="#66563c" stroke-width=".8"/>`;}
   const style=p.tweeter,ax=Math.min(w*.42,rr*(style==='horn'||style==='flare'?4.1:3.0)),ay=Math.min(h*.18,rr*(style==='horn'?3.0:2.1));
   const guide=style==='horn'?`<rect x="${r2(X-ax)}" y="${r2(Y-ay)}" width="${r2(ax*2)}" height="${r2(ay*2)}" rx="1" fill="url(#wave)" stroke="#454b4d" stroke-width=".7"/>`:
      style==='flare'?`<path d="M${r2(X-ax)} ${r2(Y-ay*.7)} Q${X} ${r2(Y-ay*1.5)} ${r2(X+ax)} ${r2(Y-ay*.7)} Q${r2(X+ax*.68)} ${Y} ${r2(X+ax)} ${r2(Y+ay*.7)} Q${X} ${r2(Y+ay*1.5)} ${r2(X-ax)} ${r2(Y+ay*.7)} Q${r2(X-ax*.68)} ${Y} ${r2(X-ax)} ${r2(Y-ay*.7)} Z" fill="url(#wave)" stroke="#55595d" stroke-width=".5"/>`:
      style.includes('waveguide')?`<ellipse cx="${X}" cy="${Y}" rx="${r2(ax)}" ry="${r2(ay)}" fill="url(#wave)"/>`:'';
   return guide+`<circle cx="${X}" cy="${Y}" r="${R}" fill="#111819" stroke="${p.rim}" stroke-width=".6"/><circle cx="${X}" cy="${Y}" r="${r2(rr*.61)}" fill="${style==='metal-dome'||style==='inverted'?'#d0d5d6':'#838e91'}"/><circle cx="${r2(X-rr*.1)}" cy="${r2(Y-rr*.15)}" r="${r2(rr*.27)}" fill="${style==='inverted'?'#3f4a4b':'#d4d8d6'}"/>`;
  }
  const cap=kind==='mid'&&p.tweeter==='coax'?'':`<circle cx="${X}" cy="${Y}" r="${r2(rr*.30)}" fill="${p.dust}" stroke="${p.coneDark}" stroke-width=".6"/>`;
  return `<circle cx="${X}" cy="${Y}" r="${R}" fill="#161c20" stroke="${p.rim}" stroke-width=".8"/><circle cx="${X}" cy="${Y}" r="${r2(rr*.85)}" fill="url(#cone)"/>`+`<circle cx="${X}" cy="${Y}" r="${r2(rr*.75)}" fill="url(#grain)" opacity=".55"/>`+cap;
 }).join('');
 const port=p.port==='slot'?`<rect x="${r2(x+w*.21)}" y="${r2(y+h*.936)}" width="${r2(w*.58)}" height="${r2(Math.max(2,h*.034))}" rx="1.2" fill="#131719"/>`:p.port==='double'?`<circle cx="${r2(x+w*.20)}" cy="${r2(y+h*.947)}" r="${r2(Math.min(w*.11,h*.035))}" fill="#141819"/><circle cx="${r2(x+w*.80)}" cy="${r2(y+h*.947)}" r="${r2(Math.min(w*.11,h*.035))}" fill="#141819"/>`:'';
 const grain=p.conePattern==='fiber'?'<path d="M0 0L4 4M-2 2L2 6M2 -2L6 2M0 4L4 0M-2 2L2 -2M2 6L6 2" stroke="#d9e1d8" stroke-opacity=".32" stroke-width=".45"/>':p.conePattern==='metal'||p.conePattern==='radial'?'<path d="M0 0L0 4M2 0L2 4" stroke="#fff" stroke-opacity=".22" stroke-width=".5"/>':'<path d="M0 2H4" stroke="#fff" stroke-opacity=".12" stroke-width=".5"/>';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${py}" viewBox="0 0 ${px} ${py}"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#f8f6f1"/><stop offset="1" stop-color="#dedad0"/></linearGradient><linearGradient id="front" x2="1" y2="1"><stop stop-color="${p.face}"/><stop offset="1" stop-color="${p.face}"/></linearGradient><linearGradient id="side" x2="1" y2="0"><stop stop-color="${p.side}"/><stop offset="1" stop-color="${p.cabinet}"/></linearGradient><radialGradient id="cone" cx=".35" cy=".22" r=".82"><stop stop-color="${p.cone}"/><stop offset=".65" stop-color="${p.cone}"/><stop offset="1" stop-color="${p.coneDark}"/></radialGradient><radialGradient id="wave"><stop stop-color="#111619"/><stop offset=".65" stop-color="#333a3d"/><stop offset="1" stop-color="${p.face}"/></radialGradient><pattern id="grain" width="4" height="4" patternUnits="userSpaceOnUse">${grain}</pattern><radialGradient id="sh"><stop stop-color="#50463b" stop-opacity=".25"/><stop offset="1" stop-color="#50463b" stop-opacity="0"/></radialGradient></defs><rect width="${px}" height="${py}" rx="7" fill="url(#bg)"/><ellipse cx="${r2(cx+5)}" cy="${py-inset+3}" rx="${r2(w*.72+d*.5)}" ry="12" fill="url(#sh)"/>${stand}${side}${topPoly}${front}${drivers}${port}</svg>`;
 const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
 if(key)thumbCache.set(key,uri);
 return uri;
}
