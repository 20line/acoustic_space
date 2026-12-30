import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import * as M from '../public/3d/release-31/model.js';
import { cinemaWarnings, cinemaSpeakerBounds, cinemaScreen } from '../public/3d/release-31/cinema-layout.js';
import { speakerMode, speakerMovePatch } from '../public/3d/release-31/speaker-control.js';
import { presetTreatment } from '../public/3d/release-31/treatment-presets.js';
const near=(a,b,tol=1e-8)=>Math.abs(a-b)<tol;
const create=(orientation='short',dims={},system='2.0')=>{
 let s=M.placement(M.normalize({...M.initial(),...dims,type:'cinema',seatType:'sofa',orientation,system}),'classic');
 return M.normalize({...s,...presetTreatment(s,'basic')});
};
for(const orientation of ['short','long','corner']) {
 test(`cinema individual movement, ${orientation}: independent L and R, physical separation and screen warning`,()=>{
  const s=create(orientation);assert.equal(s.seatType,'sofa');assert.deepEqual(cinemaWarnings(s),[]);assert.ok(M.speakerClear(s));
  const b=cinemaSpeakerBounds(s);assert.ok(b.maxOff-b.minOff>.5);
  for(const key of ['Ls','Rs']) {
   const single={...s,symmetric:speakerMode(s,key).symmetric},other=key==='Ls'?'Rs':'Ls';
   const local=M.toLocal(single,single[key]),next=M.fromLocal(single,{...local,u:local.u+(key==='Ls'?1:-1)*.65});
   const moved=M.normalize({...single,...speakerMovePatch(single,key,next.x,next.z,next.y)});
   assert.ok(Math.hypot(moved[key].x-single[key].x,moved[key].z-single[key].z)>.60);
   assert.deepEqual(moved[other],single[other]);
   assert.ok(M.speakerClear(moved));
   assert.ok(cinemaWarnings(moved).some(x=>x.includes('экрана')));
   assert.ok(M.toLocal(moved,moved[key]).v>cinemaScreen(moved).v+M.speakerGeometry(moved,key).radius);
  }
 });
 test(`cinema mirrored movement, ${orientation}: explicit pair mode`,()=>{
  const s=create(orientation),n={...s,symmetric:speakerMode(s,'pair').symmetric};const local=M.toLocal(n,n.Rs),point=M.fromLocal(n,{...local,u:local.u-.45});
  const moved=M.normalize({...n,...speakerMovePatch(n,'Rs',point.x,point.z,point.y)});
  const a=M.toLocal(moved,moved.Ls),r=M.toLocal(moved,moved.Rs);
  assert.ok(near(a.u,-r.u));assert.ok(near(a.v,r.v));assert.ok(M.speakerClear(moved));
  assert.ok(Math.abs(r.u-local.u)>.4);assert.ok(Math.abs(a.u+local.u)>.4);
 });
}
test('scaled basic cinema treatment: standard vs 50 m², valid layout and screen clear',()=>{
 const s=create(),big=create('short',{W:5,L:10,H:3});
 for(const c of [s,big]) {
  assert.equal(c.qty.front,0); assert.ok(c.qty.side>2);assert.ok(c.qty.ceiling>2);assert.ok(c.qty.rear>=2);assert.ok(c.qty.trap>=4);
  assert.equal(M.acousticLayout(c).unplaced.length,0);assert.ok(M.rt60(c)[2]<M.rt60(c,true)[2]);
  const wallRoles=M.wallRoles(c);assert.ok(!M.acousticLayout(c).placed.some(p=>wallRoles.front.includes(p.zone)));
 }
 assert.ok(big.qty.side+big.qty.ceiling>s.qty.side+s.qty.ceiling);
});
test('cinema 2.1: subwoofer does not overlap on default preset or moved L/R',()=>{
 const s=create('short',{},'2.1');assert.equal(M.stereoSubConflict(s),null);
 const n={...s,symmetric:false},l=M.toLocal(n,n.Ls),point=M.fromLocal(n,{...l,u:l.u+.50});const moved=M.normalize({...n,...speakerMovePatch(n,'Ls',point.x,point.z,point.y)});
 assert.equal(M.stereoSubConflict(moved),null);assert.deepEqual(moved.Rs,n.Rs);
});
test('manual blank and carpet treatment remain physically constrained',()=>{
 const s=create('short',{W:3,L:4,H:2.5,floor:'carpet'});
 assert.equal(M.acousticLayout(s).unplaced.length,0);assert.equal(s.qty.front,0);const bare=M.normalize({...s,...presetTreatment(s,'bare')});assert.equal(M.acousticLayout(bare).placed.length,0);
});

test('dragging a single cinema speaker across centre stops at its legal side instead of bouncing',()=>{
 const s={...create(),symmetric:false},local=M.toLocal(s,s.Ls),point=M.fromLocal(s,{...local,u:1.5});
 const moved=M.normalize({...s,...speakerMovePatch(s,'Ls',point.x,point.z,point.y)});
 const actual=M.toLocal(moved,moved.Ls);assert.ok(near(actual.u,-cinemaSpeakerBounds(moved).pairClearance));assert.deepEqual(moved.Rs,s.Rs);
});

test('automatic cinema search preserves clear screen',()=>{
 const s=create();const best=M.optimize(s);assert.ok(best?.s);assert.ok(!cinemaWarnings(best.s).some(w=>w.includes('экрана')));
});
