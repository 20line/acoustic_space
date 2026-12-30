import assert from 'node:assert/strict';
import * as M from '../public/3d/release-36/model.js';
import {presetTreatment} from '../public/3d/release-36/treatment-presets.js';
import {furnitureLayout} from '../public/3d/release-36/furniture.js';
import {acousticRecommendations} from '../public/3d/release-36/acoustic-recommendations.js';
import {collectReportData} from '../public/3d/release-36/report-design.js';
import {populatePlanForPurpose} from '../public/3d/release-36/floorplan.js';
import {officeFurnitureCount,officeTarget} from '../public/3d/release-36/office.js';
const base=M.normalize({...M.initial(),type:'office',officeActivity:'calls'});
assert.equal(base.system,'none');assert.equal(base.chart,'rt');assert.equal(base.view,'room');assert.equal(officeFurnitureCount(furnitureLayout(base).placed),4);assert.equal(base.furniture.length,8);
assert.equal(M.normalize(JSON.parse(JSON.stringify(base))).furniture.length,8);
assert.equal(M.normalize({...base,furniture:[]}).furniture.length,0); // deleting all remains deleted
assert.equal(M.normalize({...base,type:'hifi'}).system,'2.0');
for(const dims of [[2,2.2,2],[4.1,5.4,2.85],[8,10,3.2]]){
 const s=M.normalize({...M.initial(),type:'office',W:dims[0],L:dims[1],H:dims[2]});const b=M.rt60(s,true);let prev=Infinity;
 for(const kit of ['basic','opt','max','free']){const n=M.normalize({...s,...presetTreatment(s,kit)}),r=M.rt60(n),items=M.acousticLayout(n),f=furnitureLayout(n);
   assert.equal(items.unplaced.length,0);assert.equal(f.unplaced.length,0);assert.ok(r.every(Number.isFinite));assert.ok(r[2]<=b[2]);assert.equal(n.qty.trap+n.qty.tube+n.qty.tubeMembrane+n.qty.diffuser,0);
   if(kit!=='free'){assert.ok((r[2]+r[3])/2<prev+.035);prev=(r[2]+r[3])/2;}
 }
}
const r=acousticRecommendations(base);assert.equal(r.early.total,0);assert.ok(r.sources.some(s=>s.url.endsWith('77437.html')));assert.ok(r.target.goal===officeTarget(base).goal);
const d=collectReportData(base);assert.equal(d.geometry,null);assert.equal(d.response.length,0);assert.ok(d.coordinates.length===4);assert.ok(d.diagnostics.every(a=>!/стереобаз|SBIR/i.test(a.detail)));
const fp=populatePlanForPurpose({},base);assert.ok(fp.items.some(p=>p.type==='desk'));assert.ok(fp.items.some(p=>p.type==='chair'));assert.ok(fp.items.every(p=>!['speaker','subwoofer'].includes(p.type)));
console.log('Office v36 model / placement / kits / report / custom plan: passed');
