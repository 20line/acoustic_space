export const qualityOptions=['auto','fast','detail'];
export function renderPixelRatio(profile,dpr,webgl,quick=false){
 const v=Number.isFinite(dpr)&&dpr>0?dpr:1;
 if(quick)return Math.max(.75,Math.min(v,profile==='fast'?.85:1));
 if(profile==='detail')return Math.min(2,Math.max(webgl?1.5:1.4,v));
 return Math.max(.75,Math.min(v,profile==='fast'?.95:webgl?1.55:1.35));
}
// Adapt to actual viewport, not a reduced feature set. Limit fill rate on touch devices.
export function viewportPixelRatio(profile,dpr,webgl,quick=false,{mobile=false,width=900,height=550}={}){
 const base=renderPixelRatio(profile,dpr,webgl,quick);
 if(!mobile)return base;
 const pixels=Math.max(1,width*height);
 const cap=profile==='detail'?1.4e6:quick?2.5e5:webgl?6e5:4e5;
 const limit=profile==='detail'?1.65:quick?.85:1.2;
 return Math.max(.65,Math.min(base,limit,Math.sqrt(cap/pixels)));
}
