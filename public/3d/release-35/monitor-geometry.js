// Diameter is the nominal LF driver size. These are representative cabinet
// dimensions, not manufacturer data; they never alter predicted frequency response.
export function monitorCabinet(inches=5){
 const diameter=.0254*inches,w=Math.max(.16,diameter+.065),h=Math.max(.25,diameter*1.64+.135),d=Math.max(.19,diameter*.8+.105),tweeterY=h*.25;
 return {w,h,d,tweeterY,wooferRadius:Math.min(diameter/2,w*.43),tweeterRadius:Math.min(.032,w*.16)};
}
export function raySources(s){if(s.raySource==='sub'&&s.system==='2.1')return ['sub'];if(s.raySource==='all'&&s.system==='2.1')return ['Ls','Rs','sub'];if(s.raySource==='R')return ['Rs'];if(s.raySource==='L')return ['Ls'];return ['Ls','Rs'];}
