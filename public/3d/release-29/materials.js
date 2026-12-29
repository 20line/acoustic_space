import * as T from 'three';
const imageCache=new Map(), tintCache=new Map();
const types=['veneer','leather','cloth','floor','plaster'];
export async function loadMaterials(){await Promise.all(types.flatMap(type=>['diff','normal','rough'].map(async map=>{const key=type+'-'+map;try{const im=new Image();im.src=new URL('../materials/'+key+'.jpg',import.meta.url).href;await im.decode();imageCache.set(key,im)}catch{}})));}
const rgb=s=>{const c=new T.Color(s||'#ababab').getHexString(T.SRGBColorSpace);return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16))};
export function photoTexture(kind,base){const type=kind==='wood'?'veneer':kind==='carpet'?'cloth':kind;const source=imageCache.get(type+'-diff');if(!source)return null;
 const key=type+':'+base;let canv=tintCache.get(key);if(canv){tintCache.delete(key);tintCache.set(key,canv);while(tintCache.size>24)tintCache.delete(tintCache.keys().next().value);}
 if(!canv){canv=document.createElement('canvas');canv.width=source.naturalWidth;canv.height=source.naturalHeight;const g=canv.getContext('2d',{willReadFrequently:true});g.drawImage(source,0,0);const im=g.getImageData(0,0,canv.width,canv.height),p=im.data;let avg=0;for(let i=0;i<p.length;i+=4)avg+=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];avg/=p.length/4;const color=rgb(base),contrast=type==='veneer'?1.05:type==='floor'?.85:type==='leather'?1.1:type==='cloth'?.62:.7;for(let i=0;i<p.length;i+=4){const lum=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2],ratio=Math.max(.35,Math.min(1.7,1+contrast*(lum/Math.max(1,avg)-1)));for(let j=0;j<3;j++){const realHue=type==='veneer'||type==='floor'||type==='leather'?(p[i+j]-lum)*.19:0;p[i+j]=Math.round(Math.max(0,Math.min(255,color[j]*ratio+realHue)));}}g.putImageData(im,0,0);tintCache.set(key,canv);while(tintCache.size>24)tintCache.delete(tintCache.keys().next().value);}
 const t=new T.CanvasTexture(canv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.userData={baseColor:base,kind:type,photo:true};return t;
}
export function attachPbr(mat,albedo,scale=1){if(!albedo?.userData.photo)return;let type=albedo.userData.kind;for(const [kind,prop] of [['normal','normalMap'],['rough','roughnessMap']]){const image=imageCache.get(type+'-'+kind);if(!image)continue;const tex=new T.Texture(image);tex.wrapS=tex.wrapT=T.RepeatWrapping;if(albedo.userData.pbrRepeat)tex.repeat.set(...albedo.userData.pbrRepeat);else tex.repeat.copy(albedo.repeat);tex.offset.copy(albedo.offset);tex.anisotropy=8;tex.needsUpdate=true;mat[prop]=tex}
 mat.normalScale.set(.5*scale,.5*scale);if(mat.roughnessMap)mat.roughness=type==='leather'?.75:1;
}
