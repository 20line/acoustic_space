// Plan projection of a hinged fabric screen, in metres.
// d.w is the width of one panel, never the projected width of a whole product.
// A shallow zigzag supports the folded structure without impossible zero-depth geometry.
export function screenGeometry(d,sections=3){
 const n=[2,3,4].includes(+sections)?+sections:3,w=Number(d.w),depth=Number(d.d),angle=25*Math.PI/180;
 let x=0,z=0,minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 const leaves=[];
 for(let i=0;i<n;i++){
  const yaw=i%2===0?angle:-angle,c=Math.cos(yaw),s=Math.sin(yaw);
  const cx=x+w*c/2,cz=z-w*s/2; leaves.push({x:cx,z:cz,yaw});
  for(const u of [-w/2,w/2])for(const v of [-depth/2,depth/2]){const xx=cx+c*u+s*v,zz=cz-s*u+c*v;minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minZ=Math.min(minZ,zz);maxZ=Math.max(maxZ,zz);}
  x+=w*c;z-=w*s;
 }
 const ox=(minX+maxX)/2,oz=(minZ+maxZ)/2;
 return {sections:n,width:maxX-minX,depth:maxZ-minZ,unfoldedWidth:n*w,leaves:leaves.map(p=>({...p,x:p.x-ox,z:p.z-oz}))};
}
