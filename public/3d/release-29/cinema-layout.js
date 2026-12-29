/* Screen geometry is in the listening frame, never a rotated acoustic room. */
import {orientationFrame,toLocal,fromLocal,lateralLimit,mirrorPoint,wallRoles,orientedFurniture,distanceToOrientedRect} from './orientation.js';
import {speakerGeometry} from './speaker-geometry.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const TOWER_WIDTH=.275,TOWER_DEPTH=.34,TOWER_BASE=.043;
const radius=Math.hypot(TOWER_WIDTH,TOWER_DEPTH)/2;
export function towerGeometry(y,H){const h=clamp((y-TOWER_BASE)/.84,.48,Math.max(.48,H-TOWER_BASE-.05));return {w:TOWER_WIDTH,d:TOWER_DEPTH,h,cy:TOWER_BASE+h/2,bottom:TOWER_BASE,axis:TOWER_BASE+.84*h};}
function speakerRadii(s){const a=speakerGeometry(s,'Ls'),b=speakerGeometry(s,'Rs');return {r:Math.max(a.radius,b.radius),body:Math.max(Math.hypot(a.w,a.d),Math.hypot(b.w,b.d))/2};}
export function cinemaScreen(s){
 const f=orientationFrame(s),rr=speakerRadii(s),corner=f.id==='corner';
 let w=Math.max(.55,Math.min(f.width*(corner?.43:.68),f.width-2*(rr.r+rr.body+.11),s.H*.56*16/9,4.2));
 let v=corner?Math.min(f.length*.36,w/2+.24):.055;
 if(corner)w=Math.min(w,Math.max(.55,2*lateralLimit(s,v,.11)));
 const h=w*9/16,bottom=clamp(s.H*.25,.35,s.H-h-.16),p=fromLocal(s,{u:0,v,y:bottom+h/2});
 return {...p,w,h,rot:f.rot,v,bottom,top:bottom+h,left:(f.width-w)/2,right:(f.width+w)/2,uLeft:-w/2,uRight:w/2,freeStanding:corner};
}
function trapDepth(s){return Math.max(s.qty?.trap?(s.dimensions?.trap?.d||.5):0,s.qty?.tube?(s.dimensions?.tube?.w||.4):0,s.qty?.tubeMembrane?(s.dimensions?.tubeMembrane?.w||.4):0);}
export function cinemaSpeakerBounds(s){
 const f=orientationFrame(s),sc=cinemaScreen(s),rr=speakerRadii(s),margin=rr.r+.025,needed=sc.w/2+rr.body+.045;
 // The screen projection is a recommended *preset* clearance, not a
 // physical wall across the floor. Prevent cabinet/screen collisions by
 // depth, and allow L/R to be repositioned independently within the room.
 // A user who places a speaker in the viewing cone receives a warning.
 let front=Math.max(.32,trapDepth(s)+rr.r+.075,sc.v+rr.r+.055);
 if(f.id==='corner')front=Math.max(front,needed+margin*Math.SQRT2);
 front=clamp(front,.28,Math.max(.28,f.length-1.0));
 const ear=toLocal(s,s.ear),seat=orientedFurniture(s,'seat'),seatFront=ear.v+.04-seat.d/2;
 const rear=Math.max(front,Math.min(f.length-margin,seatFront-rr.r-.045));
 const pairClearance=rr.r+.055,maxOff=lateralLimit(s,front,margin),minOff=Math.min(maxOff,pairClearance);
 return {xMin:f.width/2-maxOff,xMax:f.width/2-minOff,front,rear,minOff,maxOff,needed,pairClearance,margin};
}
function cornerConflict(s,p,margin){
 const tw=Math.max(s.qty?.trap?(s.dimensions?.trap?.w||.5):0,s.qty?.tube?(s.dimensions?.tube?.w||.4):0,s.qty?.tubeMembrane?(s.dimensions?.tubeMembrane?.w||.4):0),td=trapDepth(s);
 if(!tw||!td)return false;
 return [0,s.W].some(x=>[0,s.L].some(z=>Math.abs(p.x-x)<tw+margin&&Math.abs(p.z-z)<td+margin));
}
function subConflict(s,p){
 const r=.30,rr=speakerRadii(s);
 if(p.x<r||p.x>s.W-r||p.z<r||p.z>s.L-r||cornerConflict(s,p,r+.02))return true;
 if([s.Ls,s.Rs].some(q=>Math.hypot(p.x-q.x,p.z-q.z)<r+rr.r+.04))return true;
 if(distanceToOrientedRect(p,orientedFurniture(s,'seat'))<r+.05)return true;
 return false;
}
export function constrainCinema(s,{protectScreen=false}={}){
 const b=cinemaSpeakerBounds(s);
 for(const k of ['Ls','Rs']){
  const p=s[k],q=toLocal(s,p),left=k==='Ls',v=clamp(q.v,b.front,b.rear),maxOff=lateralLimit(s,v,b.margin),minOff=Math.min(maxOff,protectScreen?b.needed:b.pairClearance),sign=left?-1:1,u=sign*clamp(sign*q.u,minOff,maxOff);
  const g=speakerGeometry(s,k),w=fromLocal(s,{u,v,y:g.axis});Object.assign(p,w);
 }
 if(s.symmetric){s.Rs=mirrorPoint(s,s.Ls);}
 if(s.system==='2.1'){
  const requested={...s.sub,y:.23};
  if(!subConflict(s,requested))s.sub=requested;
  else{
   let best=null,score=Infinity;
   const xs=[clamp(requested.x,.30,s.W-.30),s.W*.50],zs=[clamp(requested.z,.30,s.L-.30),.33];
   for(let x=.30;x<=s.W-.30;x+=.16)xs.push(x);
   for(let z=.30;z<=s.L-.30;z+=.16)zs.push(z);
   for(const x of xs)for(const z of zs){const p={x,z,y:.23};if(subConflict(s,p))continue;const d=Math.hypot(p.x-requested.x,p.z-requested.z)+.1*toLocal(s,p).v;if(d<score){best=p;score=d;}}
   if(best)s.sub=best;else s.sub=requested;
  }
 }
 return s;
}
export function cinemaPreset(s,preset){
 const f=orientationFrame(s),b=cinemaSpeakerBounds(s),v=clamp(b.front+(preset==='close'?0:preset==='living'?.16:.05),b.front,Math.max(b.front,f.length-.9)),off=Math.min(lateralLimit(s,v,b.margin),b.needed);
 s.Ls=fromLocal(s,{u:-off,v,y:s.Ls.y});s.Rs=fromLocal(s,{u:off,v,y:s.Rs.y});
 const base=2*off,aim=preset==='classic'?66:preset==='living'?52:60,ideal=v+base/(2*Math.tan(aim*Math.PI/360));
 const near=v+base/(2*Math.tan(70*Math.PI/360)),far=v+base/(2*Math.tan(50*Math.PI/360));
 const target=preset==='classic'?Math.min(ideal,f.length*.38):preset==='living'?Math.max(ideal,f.length*.62):ideal;
 s.ear=fromLocal(s,{u:0,v:clamp(clamp(target,near,far),.65,f.length-.5),y:s.ear.y});
 return constrainCinema(s,{protectScreen:true});
}
export function cinemaWarnings(s){
 const warnings=[],sc=cinemaScreen(s),rr=speakerRadii(s);
 for(const k of ['Ls','Rs']){
  const p=s[k],u=toLocal(s,p).u,left=k==='Ls';
  if(left?u+rr.body>sc.uLeft-.02:u-rr.body<sc.uRight+.02)warnings.push('Колонка перекрывает часть экрана; сдвиньте её в сторону для просмотра.');
  if(cornerConflict(s,p,rr.body+.02))warnings.push('Колонка близка к угловой ловушке.');
 }
 if(s.system==='2.1'&&subConflict(s,s.sub))warnings.push('Не удалось найти свободное место для сабвуфера.');
 if(toLocal(s,s.ear).v-Math.max(toLocal(s,s.Ls).v,toLocal(s,s.Rs).v)<.55)warnings.push('Недостаточная дистанция до фронтальных колонок.');
 return [...new Set(warnings)];
}
