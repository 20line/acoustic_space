import {mirrorPoint,orientationFrame} from './orientation.js';
import {speakerGeometry} from './speaker-geometry.js';
import {speakerThumbnail} from './speaker-visuals.js';
import {getSpeaker} from './speaker-catalog.js';

export const stereoKeys=['Ls','Rs'];
export const isStereoSpeaker=k=>stereoKeys.includes(k);
export const otherSpeaker=k=>k==='Ls'?'Rs':'Ls';
// A mode or a selection changes only the UI / preference; positions change
// exclusively when the user actually drags or edits a coordinate.
export function speakerMode(s,mode,selected='Ls'){
 const key=isStereoSpeaker(mode)?mode:isStereoSpeaker(selected)?selected:'Ls';
 return {key,symmetric:mode==='pair'};
}
// Mirror in the true listening frame, never in the raw screen coordinates.
// At a diagonal corner the feasible symmetric region is bounded by the
// shorter wall, otherwise normalization can clamp one of the pair alone.
export function speakerMovePatch(s,k,x,z,y){
 const p={...s[k],x,z,y:y??s[k].y};
 if(!s.symmetric||!isStereoSpeaker(k))return {[k]:p};
 const other=otherSpeaker(k),r=Math.max(.2,speakerGeometry(s,k).radius+.02,speakerGeometry(s,other).radius+.02);
 const room=orientationFrame(s),side=room.id==='corner'?Math.min(s.W,s.L):null;
 if(side!==null){p.x=Math.max(r,Math.min(side-r,p.x));p.z=Math.max(r,Math.min(side-r,p.z));}
 else{p.x=Math.max(r,Math.min(s.W-r,p.x));p.z=Math.max(r,Math.min(s.L-r,p.z));}
 return {[k]:p,[other]:{...s[other],...mirrorPoint(s,p),y:p.y}};
}
// Original schematic thumbnails, not manufacturer's photos. For custom
// speaker models the nominal geometric dimensions drive the illustration.
export function currentSpeakerImage(s,k='Ls'){
 if(k==='sub'){
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="176" viewBox="0 0 220 176"><rect width="220" height="176" rx="7" fill="#e6e1d7"/><path d="M66 50l20-15h75l-20 15z" fill="#6a6e70"/><path d="M141 50l20-15v87l-20 16z" fill="#242a2d"/><rect x="66" y="50" width="75" height="88" rx="3" fill="#3c4447"/><circle cx="103.5" cy="94" r="31" fill="#111718" stroke="#677276" stroke-width="2"/><circle cx="103.5" cy="94" r="25" fill="#566064"/><circle cx="103.5" cy="94" r="11" fill="#22282a"/><path d="M70 139v5m67-5v5" stroke="#252b2b" stroke-width="4"/></svg>');
 }
 const chosen=getSpeaker(s.speakerCatalogId);
 if(chosen)return speakerThumbnail(s.speakerDiameterOverride?{...chosen,wooferInches:s.monitorInches,dimensions:s.speakerDimensions}:chosen);
 const g=speakerGeometry(s,k);
 return speakerThumbnail({type:g.type,wooferInches:s.monitorInches,ways:g.tower?3:2,dimensions:{w:g.w,h:g.h,d:g.d},wooferCount:g.tower?2:1,brand:''});
}
