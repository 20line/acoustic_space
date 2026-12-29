// Preliminary acoustic profiles, not test reports from Acoustic Space.
// Cavity-backed membrane principle: Sakagami et al., Applied Acoustics 49(3), 1996,
// DOI 10.1016/S0003-682X(96)00025-4. The mass, cavity fractions and damping below
// are deliberately labeled assumptions until actual product parameters are known.
// ASC's commercial TubeTrap uses a different proprietary pressure-loss design;
// its published test coefficients are NOT assigned to our modeled membrane tube.
const oct=[125,250,500,1000,2000,4000];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const pressureKeys=['tubeMembrane','genvoice','membraneMulti'];
export const isPressureProduct=k=>pressureKeys.includes(k);
const nominal={
 tubeMembrane:{w:.4,h:1,d:.4},
 genvoice:{w:.63,h:1.2,d:.15},
 membraneMulti:{w:.63,h:1.2,d:.23}
};
const assumptions={
 // [effective depth fraction, assumed areal mass kg/m², peak, oscillator Q]
 // Tube's equivalent air cavity is represented by diameter/4. It is not a
 // coupled cylindrical shell simulation; parameters stand for an estimate.
 tubeMembrane:{params:[[.25,7.5,.80,.75]],background:.25},
 genvoice:{params:[[.8,4.0,.78,1.35]],background:.11},
 membraneMulti:{params:[[.53,7.0,.72,.95],[.34,4.0,.60,1.25]],background:.15}
};
export const profileAssumptions=k=>assumptions[k]?{...assumptions[k],params:assumptions[k].params.map(x=>[...x])}:null;
export function resonanceFrequency(mass,depth,c=343,rho=1.204){return c*Math.sqrt(rho)/(2*Math.PI*Math.sqrt(Math.max(1e-6,mass*depth)));}
const resonant=(f,f0,q)=>{const x=f/Math.max(1,f0),r=(x/q)**2;return r/((1-x*x)**2+r);};
export function resonances(k,geometry=nominal[k],c=343){const a=assumptions[k];if(!a)return [];const g=geometry||nominal[k],depth=k==='tubeMembrane'?g.w:g.d;return a.params.map(([frac,mass,peak,q])=>({frequency:resonanceFrequency(mass,depth*frac,c),peak,q,mass,depth:depth*frac}));}
function modeled(k,g,f,c,frequencyFactor=1,peakFactor=1,qFactor=1){
 const a=assumptions[k],geometry=g||nominal[k];
 // Background models fabric/damping and rolls off at LF; no fictitious high-frequency diffusion credit.
 const background=a.background*(f*f/(f*f+1125));
 let nonAbs=1-background;
 for(const r of resonances(k,geometry,c))nonAbs*=1-clamp(r.peak*peakFactor,0,.98)*resonant(f,r.frequency*frequencyFactor,r.q*qFactor);
 // Layer overlap reduces remaining incident energy, never adds coefficients above 1.
 return clamp(1-nonAbs,0,.98);
}
export function interpolateBands(f,arr){
 if(f<=oct[0])return arr[0];
 if(f>=oct[oct.length-1])return arr.at(-1);
 const i=oct.findIndex(x=>x>=f),x=Math.log(f/oct[i-1])/Math.log(oct[i]/oct[i-1]);return arr[i-1]*(1-x)+arr[i]*x;
}
export function profileAlpha(k,g,f,c=343,custom=null,alpha=[]){
 f=Math.max(1,f);
 if(isPressureProduct(k)){
  if(custom){
   if(f>=125)return interpolateBands(f,custom);
   const ratio=modeled(k,g,f,c)/Math.max(.001,modeled(k,g,125,c));
   return clamp(custom[0]*ratio,0,.99);
  }
  return modeled(k,g,f,c);
 }
 const bands=custom||alpha;
 if(f>=125)return interpolateBands(f,bands);
 // Do not assign the 125 Hz coefficient unchanged to every 20–100 Hz mode.
 // Non-resonant treatment rolls off approximately quadratically, less steeply
 // for deep corner absorbers. User-provided six bands stay exact at/above 125.
 const n=['trap','tube'].includes(k)?1.1:k==='diffuser'?.9:1.5;
 const depth=k==='trap'?Math.hypot(g.w,g.d)/2:k==='tube'?g.w/2:Math.max(.05,g.d);
 const fc=clamp(72*.20/depth,25,200),roll=x=>Math.pow(x/fc,n)/(1+Math.pow(x/fc,n));
 return clamp(bands[0]*roll(f)/Math.max(.001,roll(125)),0,.99);
}
export function profileRange(k,g,f,c=343,custom=null,alpha=[]){
 const mid=profileAlpha(k,g,f,c,custom,alpha);
 if(custom)return f>=125?{low:mid,mid,high:mid,estimated:false,source:'user'}:{low:mid*.7,mid,high:Math.min(.99,mid*1.3),estimated:true,source:'user-extrapolated'};
 if(!isPressureProduct(k))return {low:Math.max(0,mid*.75),mid,high:Math.min(.99,mid*1.25),estimated:true,source:'illustrative'};
 let vals=[mid];for(const fac of [.8,1,1.25])for(const pk of [.8,1,1.12])for(const q of [.8,1,1.25])vals.push(modeled(k,g,f,c,fac,pk,q));
 return {low:Math.min(...vals),mid,high:Math.max(...vals),estimated:true,source:'illustrative'};
}
export const referenceBands=(k,g=nominal[k])=>oct.map(f=>+modeled(k,g,f,343).toFixed(3));
