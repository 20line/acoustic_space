import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { registerHooks } from 'node:module';
import { furnitureVariants,furnitureParts,furnitureThumbnail } from '../public/3d/release-36/furniture-catalog.js';
registerHooks({resolve(specifier,context,nextResolve){return specifier==='three'?{url:new URL('../public/3d/vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:nextResolve(specifier,context);}});
const {buildSeatDesign,buildListeningSofa}=await import('../public/3d/release-36/furniture-render.js');
const T=await import('three');
const fake={webgl:true,geoCache:new Map(),mat(c,t,r){return new T.MeshStandardMaterial({color:c})},mesh(geo,m,xyz,rot,g){const o=new T.Mesh(geo,m);o.position.set(...xyz);o.rotation.y=rot;g.add(o);return o},box(w,h,d,x,y,z,m,r,g){return this.mesh(new T.BoxGeometry(w,h,d),m,[x,y,z],r,g)},roundedBox(w,h,d,x,y,z,m,g,r){return this.box(w,h,d,x,y,z,m,r,g)}};
for(const [type,kind,w,d] of [['cinema','sofa',1.8,.80],['hifi','chair',.61,.80],['studio','chair',.61,.80],['office','chair',.61,.80],['cinema','chair',.78,.90],['hifi','sofa',1.8,.80]])test(type+' '+kind+' visible inside acoustic envelope',()=>{
 const g=new T.Group();assert.ok(buildSeatDesign(fake,{type,seatType:kind},g,()=>null,{w,d},{offsetZ:0}));
 g.updateMatrixWorld(true);const box=new T.Box3().setFromObject(g);
 assert.ok(g.children.length>=5&&g.children.length<=42,'mesh count '+g.children.length);
 assert.ok(box.min.x>=-w/2-.014&&box.max.x<=w/2+.014,'x bounds '+box.min.x+' '+box.max.x);
 assert.ok(box.min.z>=-d/2-.014&&box.max.z<=d/2+.014,'z bounds '+box.min.z+' '+box.max.z);
 assert.ok(box.min.y>=-.005&&box.max.y<=1.12,'height bounds '+box.min.y+' '+box.max.y);
 assert.ok(g.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0)<5000,'polygon budget');
 if(type==='cinema')assert.ok(g.children.filter(o=>o.geometry.type==='CylinderGeometry').length>=4,'cup holders');
});
test('all catalog cards and all geometry dimensions valid',()=>{
 for(const kind of ['sofa','chair','desk','cornerSofa','wardrobe'])for(const m of furnitureVariants(kind)){
  const parts=furnitureParts({...m,kind,variant:m.id});assert.ok(parts.length>0, m.id);
  for(const p of parts)assert.ok(p.w>0&&p.h>0&&p.d>0&&Number.isFinite(p.x+p.y+p.z),m.id);
  assert.ok(furnitureThumbnail(kind,m.id).startsWith('data:image/svg+xml'),m.id);
 }
});
test('existing scene hook works with no explicit seat design and preserves color',()=>{
 const g=new T.Group();assert.ok(buildListeningSofa(fake,{type:'cinema',seatType:'sofa',seatColor:'#abcdef'},g,()=>null,{w:1.75,d:.8}));
 assert.ok(g.children.some(o=>o.material.color.getHexString()==='abcdef'));
});
