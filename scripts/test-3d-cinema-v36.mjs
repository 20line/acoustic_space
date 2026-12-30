import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../public/3d/release-36/model.js';
import {cinemaScreen} from '../public/3d/release-36/cinema-layout.js';
import {presetTreatment} from '../public/3d/release-36/treatment-presets.js';
import {toLocal,fromLocal} from '../public/3d/release-36/orientation.js';
import {cinemaLayouts,cinemaChannelAngles,cinemaChannelTarget,cinemaRecommendation,makeCinemaLayout,cinemaLayoutIssues} from '../public/3d/release-36/cinema-engine-v36.js';
import {normalizeSurroundPro,moveSurroundObject,channelGeometry} from '../public/3d/release-36/surround-pro.js';
import {autoProjector,projectorFit,projectorMounts} from '../public/3d/release-36/projector.js';
import {collectReportData} from '../public/3d/release-36/report-design.js';

const make=(W=4.1,L=5.4,H=2.85,orientation='short')=>M.placement(M.normalize({...M.initial(),W,L,H,orientation,type:'cinema',seatType:'sofa',qty:Object.fromEntries(Object.keys(M.initial().qty).map(k=>[k,0]))}),'classic');
test('real channel counts, overhead angle targets, centre below screen',()=>{
 const s=make(),ear={...s.ear,x:s.W/2,z:s.L*.57};
 for(const [layout,ids] of Object.entries(cinemaLayouts)){
  const p=makeCinemaLayout(s,layout,1,{ear});
  assert.deepEqual(p.channels.map(x=>x.id),ids);
  assert.equal(p.subs.length,layout==='2.0'?0:1);
  if(ids.includes('C'))assert.ok(p.channels.find(x=>x.id==='C').y+.09<cinemaScreen(s).bottom);
  for(const a of p.channels.filter(x=>x.id.startsWith('T'))){
   const angle=cinemaChannelAngles(s,a,p.listeners[0]),t=cinemaChannelTarget(a.id,layout);
   assert.equal(a.mount,'ceiling');assert.ok(a.y>s.H-.2);assert.ok(angle.sagittal>=t.sagittal[0]&&angle.sagittal<=t.sagittal[1],layout+': '+a.id);
  }
  assert.equal(cinemaLayoutIssues(s,p).length,0,layout);
 }
});
test('tier recommendation fits normal room and avoids unneeded ceiling channels in budget tier',()=>{
 const base=make(),s=M.normalize({...base,...presetTreatment(base,'basic')});
 const budget=cinemaRecommendation(s,{tier:'budget'}),balanced=cinemaRecommendation(s),premium=cinemaRecommendation(s,{tier:'premium'});
 assert.equal(budget.raw.layout,'5.1');assert.equal(balanced.raw.layout,'5.1.4');assert.equal(premium.raw.layout,'7.1.4');
 for(const r of [budget,balanced,premium])assert.equal(r.issues.length,0);
});
test('orientation relative azimuth is correct for long wall and diagonal',()=>{
 for(const orientation of ['short','long','corner']){
  const s=make(5,7,3,orientation),ear=fromLocal(s,{u:0,v:2.5,y:1.15}),p=fromLocal(s,{u:1,v:2.5-Math.sqrt(3),y:1.15});
  const geo=channelGeometry(s,{id:'R',...p},ear,'5.1');
  assert.ok(Math.abs(geo.azimuth-30)<1e-5,orientation+' '+geo.azimuth);
 }
});
test('awkward geometry produces explicit issues rather than a false confirmation',()=>{
 const s=make(2.4,3.0,2.0),p=makeCinemaLayout(s,'7.1.4',1);
 assert.ok(cinemaLayoutIssues(s,p).some(x=>['clearance','height','angle','distance'].includes(x.kind)));
 const simpler=cinemaRecommendation(s,{tier:'premium'});
 assert.ok(simpler.raw.channels.length<11||simpler.issues.length>0);
 const moved=moveSurroundObject(s,normalizeSurroundPro(s,p),'R',{x:.05,z:.05,y:.05});
 assert.ok(cinemaLayoutIssues(s,moved).some(x=>x.id==='R'));
});
test('custom contour geometry and plan mismatch explicitly warned',()=>{
 const s=make(),p=M.normalize({...s,floorplan:{vertices:[{x:0,z:0},{x:410,z:0},{x:410,z:300},{x:260,z:300},{x:260,z:540},{x:0,z:540}],items:[],ceiling:{kind:'flat',low:285,high:285}}});
 const raw=makeCinemaLayout(p,'5.1.2',1);
 assert.ok(cinemaLayoutIssues(p,raw).some(x=>x.kind==='plan'));
 const stale={...p,W:5};
 assert.ok(cinemaLayoutIssues(stale,makeCinemaLayout(stale,'5.1',1)).some(x=>x.kind==='plan'));
});
test('source mount and actual channel coordinates persist across JSON and report',()=>{
 const s=make(),r=cinemaRecommendation(s,{tier:'premium'}),raw=M.normalize({...s,surroundPro:r.raw,visualMode:'surround'});
 const restored=normalizeSurroundPro(raw,JSON.parse(JSON.stringify(raw.surroundPro)));
 assert.deepEqual(restored.channels,r.raw.channels);assert.equal(restored.version,2);
 const report=collectReportData(raw);assert.equal(report.cinema.layout,r.raw.layout);assert.equal(report.coordinates.length,r.raw.channels.length+r.raw.subs.length+r.raw.listeners.length);assert.equal(report.coordinates.find(p=>p.key==='C').y,r.raw.channels.find(p=>p.id==='C').y);
});
test('projector mounting choices change geometry and persist',()=>{
 const s=make();
 for(const mount of Object.keys(projectorMounts)){
  const p=autoProjector(s,{mount,install:true}),f=projectorFit(s,p);
  assert.equal(p.mount,mount);assert.equal(f.corners.length,4);assert.ok(f.edge<.01);assert.equal(M.normalize({...s,projector:p}).projector.mount,mount);
  if(mount==='floor'){assert.ok(p.y<.85);assert.ok(f.warnings.some(w=>w.includes('UST')));}
 }
 assert.ok(autoProjector(s,{mount:'rear'}).z>autoProjector(s,{mount:'floor'}).z);
});
