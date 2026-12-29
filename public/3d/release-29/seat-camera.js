const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const wrapYaw=v=>((v+180)%360+360)%360-180;
export const seatLook=(yaw=0,pitch=0,fov=68)=>({yaw:wrapYaw(Number(yaw)||0),pitch:clamp(Number(pitch)||0,-83,83),fov:clamp(Number(fov)||68,30,95)});
export function anglesTo(eye,target){const x=target.x-eye.x,y=target.y-eye.y,z=target.z-eye.z;return seatLook(Math.atan2(x,-z)*180/Math.PI,Math.atan2(y,Math.hypot(x,z))*180/Math.PI);}
export function lookVector(look){const {yaw,pitch}=seatLook(look.yaw,look.pitch,look.fov),a=yaw*Math.PI/180,b=pitch*Math.PI/180;return {x:Math.sin(a)*Math.cos(b),y:Math.sin(b),z:-Math.cos(a)*Math.cos(b)};}
export function rotateSeat(look,dx,dy){return seatLook(look.yaw+dx*.23,look.pitch-dy*.23,look.fov);}
export function zoomSeat(look,factor){return seatLook(look.yaw,look.pitch,look.fov*factor);}
export function listeningEye(state,bounds=null){if(state.visualMode==='custom'&&bounds?.ear)return {...bounds.ear};if(state.visualMode==='surround'){const p=state.surroundPro?.listeners,active=p?.find(x=>x.id===state.surroundPro?.activeListener)||p?.[0];if(active)return {x:active.x,y:active.y,z:active.z};}return {...state.ear};}
export function listeningTarget(state,eye,bounds=null){const s=bounds||state;if(state.visualMode==='custom')return {x:s.W/2,y:eye.y-.1,z:0};if(state.visualMode==='surround'){const c=state.surroundPro?.channels||[],center=c.find(x=>x.id==='C'),l=c.find(x=>x.id==='L'),r=c.find(x=>x.id==='R');if(center)return {x:center.x,y:center.y,z:center.z};if(l&&r)return{x:(l.x+r.x)/2,y:(l.y+r.y)/2,z:(l.z+r.z)/2};}if(state.Ls&&state.Rs)return {x:(state.Ls.x+state.Rs.x)/2,y:(state.Ls.y+state.Rs.y)/2,z:(state.Ls.z+state.Rs.z)/2};return {x:s.W/2,y:eye.y,z:0};}
