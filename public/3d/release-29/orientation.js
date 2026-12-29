/* Listening coordinates never change the physical room axes. u is transverse,
   v is depth along the selected listening direction; x,z remain world metres. */
const C=Math.SQRT1_2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function orientationFrame(s){
 const o=s.orientation||'front',xAxis=o==='long'?s.L>=s.W:o==='short'?s.W>s.L:false;
 if(o==='corner')return {id:'corner',ox:0,oz:0,dx:C,dz:C,rx:C,rz:-C,length:Math.min(s.W,s.L)*Math.SQRT2,width:Math.min(s.W,s.L)*Math.SQRT2,rot:Math.PI/4};
 if(xAxis)return {id:'left',ox:0,oz:s.L/2,dx:1,dz:0,rx:0,rz:-1,length:s.W,width:s.L,rot:Math.PI/2};
 return {id:'front',ox:s.W/2,oz:0,dx:0,dz:1,rx:1,rz:0,length:s.L,width:s.W,rot:0};
}
export function toLocal(s,p){const f=orientationFrame(s),x=p.x-f.ox,z=p.z-f.oz;return {u:x*f.rx+z*f.rz,v:x*f.dx+z*f.dz,y:p.y};}
export function fromLocal(s,p){const f=orientationFrame(s);const x=f.ox+(p.u||0)*f.rx+p.v*f.dx,z=f.oz+(p.u||0)*f.rz+p.v*f.dz,round=v=>Math.round(v*1e10)/1e10;return{x:f.id==='corner'?round(x):x,z:f.id==='corner'?round(z):z,y:p.y};}
export function mirrorPoint(s,p){const local=toLocal(s,p);return fromLocal(s,{...local,u:-local.u});}
export function lateralLimit(s,v,margin=0){
 const f=orientationFrame(s);if(f.id!=='corner')return Math.max(0,f.width/2-margin);
 // 45-degree centerline. A symmetric pair must lie inside both actual x and z boundaries.
 return Math.max(0,Math.min(v-margin*Math.SQRT2,s.W*Math.SQRT2-v-margin*Math.SQRT2,s.L*Math.SQRT2-v-margin*Math.SQRT2));
}
export function centerDepthBounds(s,margin=.2){const f=orientationFrame(s),m=margin*(f.id==='corner'?Math.SQRT2:1);return {min:m,max:Math.max(m,f.length-m)};}
export function wallRoles(s){
 const id=orientationFrame(s).id;
 return id==='left'?{front:['left'],rear:['right'],side:['rear','front']}:
 id==='corner'?{front:['front','left'],rear:['right','rear'],side:['left','front','rear','right']}:
 {front:['front'],rear:['rear'],side:['left','right']};
}
export function wallRole(s,id){const r=wallRoles(s);return r.front.includes(id)?'front':r.rear.includes(id)?'rear':r.side.includes(id)?'side':'vertical';}
export function wallZones(s,id){const r=wallRoles(s),a=['front','side','rear'].filter(k=>r[k].includes(id));return a.length?a:['vertical'];}
export function orientationLabel(s){return {front:'Исходная стена',short:'Короткая стена',long:'Длинная стена',corner:'Из угла 45°'}[s.orientation||'front']||'Исходная стена';}
export function orientedAabb(c){const t=c.rot||0;return {...c,w:Math.abs(c.w*Math.cos(t))+Math.abs(c.d*Math.sin(t)),d:Math.abs(c.w*Math.sin(t))+Math.abs(c.d*Math.cos(t))};}
export function distanceToOrientedRect(p,c){
 const dx=p.x-c.x,dz=p.z-c.z,co=Math.cos(c.rot||0),si=Math.sin(c.rot||0);
 const x=dx*co-dz*si,z=dx*si+dz*co;
 return Math.hypot(Math.max(0,Math.abs(x)-c.w/2),Math.max(0,Math.abs(z)-c.d/2));
}
export function orientedFurniture(s,kind){
 const f=orientationFrame(s),a=toLocal(s,s.Ls),b=toLocal(s,s.Rs),ear=toLocal(s,s.ear);
 if(kind==='seat'){const p=fromLocal(s,{u:ear.u,v:ear.v+.04,y:0});return {...p,w:s.seatType==='sofa'?Math.min(1.8,f.width*.48):.61,d:.80,rot:f.rot};}
 const desk=kind==='desk',w=Math.min(desk?1.65:1.10,f.width*(desk?.45:.32)),d=desk?.65:.45;
 let v=desk?clamp(.65+(a.v+b.v)/2,.50,Math.max(.5,ear.v-.6)):Math.max(.38,(a.v+b.v)/2-.22);
 const ext=orientedAabb({w,d,rot:f.rot}),m=f.id==='corner'?Math.max(ext.w,ext.d)*C:.5*d;
 v=clamp(v,m+.05,Math.max(m+.05,f.length-m-.05));
 return {...fromLocal(s,{u:0,v,y:0}),w,d,rot:f.rot};
}
// Distance along the listening axis to the far room wall from an actual point.
export function rearClearance(s,p=s.ear){
 const f=orientationFrame(s),t=[];
 if(f.dx>0)t.push((s.W-p.x)/f.dx);if(f.dz>0)t.push((s.L-p.z)/f.dz);
 return Math.max(0,Math.min(...t));
}
