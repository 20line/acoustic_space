import {monitorCabinet} from './monitor-geometry.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function effectiveSpeakerType(s){return s.speakerType&&s.speakerType!=='auto'?s.speakerType:s.type==='studio'?'monitor':'tower';}
// Geometry only: without measured manufacturer response, driver diameter/model
// name and cabinet dimensions must not imply a different predicted SPL spectrum.
export function speakerGeometry(s,key='Ls'){
 const p=s[key]||s.Ls||{y:1.15};
 if(key==='sub')return{type:'sub',tower:false,w:.40,h:.40,d:.41,cy:.23,axis:.23,radius:Math.hypot(.40,.41)/2,standW:0,standD:0,tweeterY:0};
 const type=effectiveSpeakerType(s),tower=type==='tower',custom=s.speakerDimensions||{},m=monitorCabinet(s.monitorInches||5);
 const w=clamp(custom.w??(tower?.275:type==='bookshelf'?Math.max(.20,m.w):m.w),.08,1),d=clamp(custom.d??(tower?.34:type==='bookshelf'?Math.max(.24,m.d):m.d),.08,1);
 const maxHeight=Math.max(.2,s.H-.115);
 const h=clamp(custom.h??(tower?(p.y-.043)/.84:m.h),tower?.48:.10,maxHeight);
 const tweeterY=(tower?.34:.25)*h;
 const axis=tower?.043+.84*h:clamp(p.y,.06+h/2+tweeterY,s.H-.055-h/2+tweeterY);
 const cy=tower?.043+h/2:axis-tweeterY;
 const standW=tower?w+.08:Math.max(.30,w+.025),standD=tower?d+.07:Math.max(.28,d+.025);
 const radius=Math.max(Math.hypot(w,d),Math.hypot(standW,standD))/2;
 return{type,tower,w,h,d,cy,axis,tweeterY,standW,standD,radius,wooferRadius:Math.min(.0254*(s.monitorInches||5)/2,w*.43,h*.3),tweeterRadius:Math.min(.032,w*.16)};
}
export function speakerPlacementBounds(s,key='Ls'){const g=speakerGeometry(s,key);return g.tower&&s.speakerDimensions?.h?{minY:g.axis,maxY:g.axis}:g.tower?{minY:.043+.84*.48,maxY:.043+.84*Math.max(.48,s.H-.115)}:{minY:.06+g.h*.75,maxY:s.H-.055-g.h*.25};}

// Schematic driver topology for the selected, verified crossover type. The
// visual arrangement is illustrative; it does not change the response model.
export function speakerFaceDrivers(s,key='Ls',g=speakerGeometry(s,key),catalogRow=null){
 const {w,h,tower,wooferRadius,tweeterRadius,tweeterY}=g,r=Math.min(wooferRadius||.134,w*.40,h*.37),t=Math.min(tweeterRadius||.032,w*.12,h*.13),ways=catalogRow?.ways;
 if(key==='sub')return [[0,.134,'woofer',0]];
 const n=Math.max(1,Math.min(4,catalogRow?.wooferCount|| (tower&&!catalogRow?3:1)));
 const horiz=catalogRow?.horizontal||w>h*1.35;
 // PMC 6-2: paired woofers on one side, mid and tweeter on the other.
 // Dutch & Dutch 8c has only mid and HF on its face; 2 woofers are rear-mounted.
 if(catalogRow?.id==='pmc6-2'){const side=key==='Rs'?-1:1,br=Math.min(r,h*.19,w*.215);return [[h*.23,br,'woofer',-side*w*.24],[-h*.23,br,'woofer',-side*w*.24],[h*.01,Math.min(w*.10,h*.10),'mid',side*w*.19],[h*.25,t,'tweeter',side*w*.19]];}
 if(catalogRow?.id==='dutch-dutch-8c')return [[-h*.17,Math.min(r,w*.40,h*.24),'mid',0],[h*.25,t,'tweeter',0]];
 if(catalogRow?.id==='focal-trio6')return [[-h*.27,Math.min(r,h*.20,w*.38),'woofer'],[h*.02,Math.min(w*.29,h*.15),'mid'],[h*.32,t,'tweeter']];
 if(catalogRow?.id==='pmc-prodigy5')return [[h*.15,Math.min(r,h*.13),'woofer'],[h*.34,t,'tweeter']];
 if(horiz){
  if(catalogRow?.id==='adam-a77h')return [[0,Math.min(r,h*.37,w*.17),'woofer',-w*.31],[0,Math.min(r,h*.37,w*.17),'woofer',w*.31],[-h*.20,Math.min(h*.20,w*.10),'mid',0],[h*.29,t,'tweeter',0]];
  if(ways===3){const side=key==='Rs'?-1:1;return [[0,Math.min(r,h*.40,w*.24),'woofer',-side*w*.24],[-h*.18,Math.min(h*.21,w*.13),'mid',side*w*.24],[h*.28,t,'tweeter',side*w*.24]];}
  return [[0,Math.min(r,h*.36,w*.18),'woofer',-w*.29],[0,Math.min(r,h*.36,w*.18),'woofer',w*.29],[0,t,'tweeter',0]];
 }
 if(catalogRow?.coaxial){
   if(ways===2)return [[0,r,'woofer',0],[0,t,'tweeter',0]];
   const yy=tower?h*.29:h*.15,mid=Math.min(w*.28,h*.18,r*.80),count=tower?n:1;
   const bassYs=Array.from({length:count},(_,i)=>tower?h*(.04-i*.43/Math.max(1,count-1)):-h*.25);
   return [[yy,mid,'mid'],[yy,t*.80,'tweeter'],...bassYs.map(y=>[y,Math.min(r,tower?h*.185/count:h*.20),'woofer'])];
 }
 if(tower){
  const m=ways===3?Math.max(1,catalogRow?.midCount||1):0,ny=n+m;
  const bass=Math.min(r,h*.34/ny,w*.40),mid=Math.min(bass*(catalogRow?.midSameSize?1:.75),h*.10);
  const stack=Array.from({length:ny},(_,i)=>[h*(.16-i*.53/Math.max(1,ny-1)),i<m?mid:bass,i<m?'mid':'woofer']);
  return [[h*.34,t,'tweeter'],...stack];
 }
 if(ways===3)return [[h*.32,t,'tweeter'],[h*.06,Math.min(w*.24,h*.105),'mid'],[-h*.23,Math.min(r,h*.19),'woofer']];
 if(ways===2.5||n===2)return [[0,t,'tweeter'],[h*.26,Math.min(r,h*.18),'woofer'],[-h*.26,Math.min(r,h*.18),'woofer']];
 return [[-h*.15,r,'woofer'],[tweeterY,t,'tweeter']];
}
