import {rayStagePoint,stageGeometry} from './visual-placement.js';
import {roomWalls} from './room-openings.js';
import {projectorFit,projectorBody} from './projector.js';
import {wallSegments} from './room-openings.js';
import {newSiteWallKeys,slottedSiteKeys,siteDiffuserKeys,isMobilePanel} from './site-catalog.js';
import {buildFurniture,buildListeningSofa} from './furniture-render.js';
import {furnitureBounds,furnitureLayout,moveFurniture} from './furniture.js';
import {screenGeometry} from './screen-geometry.js';
import {monitorCabinet,raySources} from './monitor-geometry.js';
import {hifiRackBounds} from './hifi-layout.js';
import {orientationFrame,orientedFurniture,wallRoles} from './orientation.js';
import {speakerGeometry,speakerFaceDrivers} from './speaker-geometry.js';
import {getSpeaker} from './speaker-catalog.js';
import {speakerLook} from './speaker-look.js';
import {cinemaScreen,towerGeometry} from './cinema-layout.js';
import {layoutTreatment,placeTreatment,productForSurface,snapPlacement,zoneLabel} from './treatment-layout.js';
import {anglesTo,lookVector,rotateSeat,zoomSeat,listeningEye,listeningTarget} from './seat-camera.js';
import * as THREE from 'three';
import {buildCustomRoom,buildSurround,customBounds} from './scene-pro.js';
import {calculateMap,mapKey,findFlatZone,mapHeight,mapSource,mapColorRange,sampleMap} from './bass-map.js';
import {photoTexture,attachPbr} from './materials.js';
import {speakerFace,equipmentFace,deskScreen,keyboardFace,surfaceTexture,beveledBox,foldedDrape,upholsteryTexture,windowView} from './render-detail.js';
import {renderPixelRatio,viewportPixelRatio,qualityOptions} from './render-quality.js';
import {SoftwareRenderer} from './software-renderer.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {clamp,dim,mountedDim,canRotatePanel,specs,reflections,modes,rt60,level,acousticLayout} from './model.js';
const stage=document.getElementById('stage'), host=document.getElementById('render'), cvs=document.getElementById('fallback');
const vec=p=>new THREE.Vector3(p.x,p.y,p.z),rad=Math.PI/180;
const isTube=k=>['tube','tubeMembrane'].includes(k),isDiffuser=k=>['diffuser','skylineCeiling'].includes(k);
const palette={plaster:'#c9cecb',concrete:'#a8aeb0',wood:'#b89168',gypsum:'#dadbd5',laminate:'#a9825d',tile:'#bbc5c1',carpet:'#827c6e'};
function itemTransforms(s){return acousticLayout(s).placed;}
export {itemTransforms};
function colorBass(db){const t=clamp((db+18)/36,0,1),pal=[[31,74,164],[53,178,205],[191,220,186],[242,154,70],[196,40,52]],i=Math.min(3,Math.floor(t*4)),f=t*4-i;return new THREE.Color().setRGB((pal[i][0]*(1-f)+pal[i+1][0]*f)/255,(pal[i][1]*(1-f)+pal[i+1][1]*f)/255,(pal[i][2]*(1-f)+pal[i+1][2]*f)/255,THREE.SRGBColorSpace)}
function texture(kind,base){const existing=photoTexture(kind,base);if(existing)return existing;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);let seed=27;const rnd=()=>((seed= Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 if(kind==='wood'){for(let r=0;r<8;r++){const y=r*32;x.fillStyle='rgba(20,9,3,'+(rnd()*.18)+')';x.fillRect(0,y,256,32);x.strokeStyle='#59472e55';x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();for(let i=0;i<30;i++){const yy=y+rnd()*32;x.strokeStyle=rnd()>.5?'#e7d2ab33':'#3e2e2644';x.beginPath();x.moveTo(0,yy);x.bezierCurveTo(64,yy+(rnd()-.5)*5,192,yy+(rnd()-.5)*4,256,yy);x.stroke()}const joint=rnd()*256;x.fillStyle='#59472e77';x.fillRect(joint,y,1,32)}}else if(kind==='cloth'){for(let i=0;i<256;i+=3){x.fillStyle='#ffffff12';x.fillRect(i,0,1,256);x.fillRect(0,i,256,1);x.fillStyle='#00000017';x.fillRect(i+1,0,1,256);x.fillRect(0,i+1,256,1)}}else{for(let i=0;i<2000;i++){x.fillStyle=rnd()>.5?'#ffffff0d':'#1111110b';x.fillRect(rnd()*256,rnd()*256,2,2)}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.userData.baseColor=base;t.userData.kind=kind;return t}
function colorFlat(score){const v=clamp(score/10,0,1),pal=[[37,180,146],[140,199,112],[247,190,75],[225,98,57],[168,47,63]],i=Math.min(3,Math.floor(v*4)),f=v*4-i;return new THREE.Color().setRGB(...pal[i].map((c,k)=>(c*(1-f)+pal[i+1][k]*f)/255),THREE.SRGBColorSpace);}
export class Viewer{
 constructor(onMove,onDragEnd=()=>{}){this.onMove=onMove;this.onDragEnd=onDragEnd;this.drawQueued=false;this.revision=0;this.mapSeq=0;this.mapCache=new Map();this.mapBusy=false;this.mapPending=null;this.mapPendingPromise=null;this.mapMesh=null;this.dragDirty=false;this.drawFrame=0;this.s=null;this.drag=null;this.pick=[];this.camMode='orbit';this.zoom=1;this.ready=false;this.quality='auto';this.capturing=false;this.mobile=matchMedia('(pointer:coarse)').matches||innerWidth<=700;
 let r;this.webgl=false;
 try{const glCanvas=document.createElement('canvas'),context=glCanvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true});if(!context)throw Error('WebGL2 unavailable');r=new THREE.WebGLRenderer({canvas:glCanvas,context,antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(renderPixelRatio(this.quality,window.devicePixelRatio||1,true));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;r.toneMapping=THREE.ACESFilmicToneMapping;r.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(r.domElement);cvs.style.display='none';this.webgl=true;}catch(e){r=new SoftwareRenderer(cvs);host.style.display='none';cvs.style.display='block';}
 r.toneMappingExposure=1.08;this.renderer=r;this.scene=new THREE.Scene();this.perspective=new THREE.PerspectiveCamera(42,1,.045,150);this.orthographic=new THREE.OrthographicCamera(-1,1,1,-1,.045,150);this.camera=this.perspective;this.ctrl=new OrbitControls(this.camera,r.domElement);this.ctrl.enableDamping=false;this.ctrl.minDistance=1;this.ctrl.maxDistance=40;this.ctrl.maxPolarAngle=Math.PI/2-.025;this.ctrl.enablePan=true;this.ctrl.addEventListener('change',()=>this.requestDraw());this.ctrl.addEventListener('start',()=>{this.renderer.quick=true;});this.ctrl.addEventListener('end',()=>{this.renderer.quick=false;this.requestDraw();});this.raycaster=new THREE.Raycaster();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);this.scene.userData.room={W:4.1,L:5.4};this.scene.add(new THREE.HemisphereLight('#e7f2ff','#75604d',1.14));const bounce=new THREE.DirectionalLight('#c3d5e6',.58);bounce.position.set(6,5,-4);this.scene.add(bounce);this.sun=new THREE.DirectionalLight('#fff0d6',3);this.sun.castShadow=true;this.sun.shadow.mapSize.set(this.mobile?1024:2048,this.mobile?1024:2048);this.sun.shadow.camera.left=-12;this.sun.shadow.camera.right=12;this.sun.shadow.camera.top=12;this.sun.shadow.camera.bottom=-12;this.sun.shadow.normalBias=.018;this.scene.add(this.sun,this.sun.target);this.shadowDirty=true;this.ready=true;this.bind3d();if(this.webgl)this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.useSoftwareFallback();},{once:true});this.initMapWorker();document.getElementById('renderMode').textContent=this.webgl?'3D WEBGL · PBR':'3D · SOFTWARE RENDER';
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>this.resize()).observe(stage);else addEventListener('resize',()=>this.resize());}
 setRenderQuality(q){this.quality=qualityOptions.includes(q)?q:'auto';this.requestDraw();}
 syncRenderResolution(){if(this.capturing||!this.lastWidth||!this.lastHeight)return;const ratio=viewportPixelRatio(this.quality,window.devicePixelRatio||1,this.webgl,this.renderer.quick,{mobile:this.mobile,width:this.lastWidth,height:this.lastHeight});if(this.webgl){if(Math.abs(this.renderer.getPixelRatio()-ratio)>.001)this.renderer.setPixelRatio(ratio);}else if(Math.abs(this.renderer.dpi-ratio)>.001){this.renderer.dpi=ratio;this.renderer.setSize(this.lastWidth,this.lastHeight,false);}}
 resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;if(this.ready){if(w!==this.lastWidth||h!==this.lastHeight){this.renderer.setSize(w,h,false);this.lastWidth=w;this.lastHeight=h;}if(this.camera.isOrthographicCamera&&this.s){const ar=w/h,bs=this.visualBounds||this.s,scale=Math.max(bs.L*1.14,bs.W*1.14/ar);this.camera.left=-scale*ar/2;this.camera.right=scale*ar/2;this.camera.top=scale/2;this.camera.bottom=-scale/2;}else {this.camera.aspect=w/h;if(this.camMode==='orbit'){const fit=clamp(1.35/(w/h),1,2.4),prior=this._orbitFit||1;if(Math.abs(fit-prior)>.001){this.camera.position.sub(this.ctrl.target).multiplyScalar(fit/prior).add(this.ctrl.target);this._orbitFit=fit;this.camera.lookAt(this.ctrl.target);}}}this.camera.updateProjectionMatrix();this.draw()}else this.draw2d();}
 mat(color,tex=null,rough=.8){const key=JSON.stringify([color,rough,tex?.userData.kind,tex?.userData.baseColor,tex?.repeat.x,tex?.repeat.y,tex?.offset.x,tex?.offset.y,tex?.userData.surface,tex?.userData.pbrRepeat,tex?.userData.textureKey]);if(this.matCache?.has(key)){tex?.dispose();return this.matCache.get(key)}const mat=new THREE.MeshStandardMaterial({color:tex?'#ffffff':color,map:tex,roughness:rough,metalness:0,bumpMap:tex&&!tex.userData.photo&&tex.userData.kind==='cloth'?tex:null,bumpScale:.0018});mat.userData={baseColor:tex?.userData.baseColor||color,kind:tex?.userData.kind||'solid',edge:true};if(this.webgl)attachPbr(mat,tex,tex?.userData.kind==='leather'?.65:tex?.userData.kind==='cloth'?.55:.35);this.matCache?.set(key,mat);return mat}

 mesh(g,m,p,ry=0,parent=this.group){const obj=new THREE.Mesh(g,m);obj.position.set(...p);obj.rotation.y=ry;obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj}
 box(w,h,d,x,y,z,m,rot=0,parent=this.group){const key=[w,h,d].join('|');let g=this.geoCache?.get(key);if(!g){g=new THREE.BoxGeometry(w,h,d);this.geoCache?.set(key,g);}return this.mesh(g,m,[x,y,z],rot,parent)}

 roundedBox(w,h,d,x,y,z,m,parent=this.group,rot=0,radius=Infinity){const key='bevel:'+w+'|'+h+'|'+d+'|'+radius;let g=this.geoCache?.get(key);if(!g){g=beveledBox(w,h,d,radius);this.geoCache?.set(key,g);}return this.mesh(g,m,[x,y,z],rot,parent)}
 detailPlane(w,h,x,y,z,tex,parent=this.group,rx=0){const mat=this.mat('#fff',tex,.78);const g=new THREE.PlaneGeometry(w,h),o=this.mesh(g,mat,[x,y,z],0,parent);o.rotation.x=rx;o.castShadow=false;return o}

 sceneKey(s){return JSON.stringify([s.W,s.L,s.H,s.type,s.orientation,s.speakerType,s.speakerCatalogId,s.speakerDimensions,s.finish,s.floor,s.soft,s.seatType,s.seatVariant,s.seatColor,s.system,s.monitorInches,s.screenSections,s.Ls,s.Rs,s.ear,s.sub,s.qty,s.dimensions,s.itemOverrides,s.headphoneStandCount,s.manualPlacements,s.furniture,s.roomOpenings,s.projector,s.colors,s.theme,s.view,s.view==='rays'?s.rayZone:null,s.view==='rays'?s.raySource:null,s.visualMode||'model',s.visualMode==='custom'?{vertices:s.floorplan?.vertices,items:s.floorplan?.items,ceiling:s.floorplan?.ceiling}:null,s.visualMode==='surround'?s.surroundPro:null]);}
 set(s,{reset=false,interactive=false}={}){const old=this.s,nextKey=this.sceneKey(s);this.s=s;if(!this.ready)return;
 if(interactive&&this.group&&old){this.renderer.quick=true;this.dragDirty=true;this.updatePositions(s);if(s.view==='bass'||s.view==='rays'){this.setOverlayVisibility(false);this.updateStereoGuide(s);this.flatBest=null;}this.draw();return;}
 this.renderer.quick=false;const rebuild=nextKey!==this.previousSceneKey||this.dragDirty||!this.group;this.dragDirty=false;this.previousSceneKey=nextKey;
 if(rebuild){this.rebuild();}else if(s.view==='bass'&&this.currentMapKey!==mapKey(s)){this.requestMap(s);}
 this.applyLighting(s);if(reset||!old||this.camMode!==s.camera||old.W!==s.W||old.L!==s.L||old.H!==s.H||old.visualMode!==s.visualMode||(s.visualMode==='custom'&&rebuild))this.setCam(s.camera,reset||this.camMode!==s.camera||old?.visualMode!==s.visualMode||old?.orientation!==s.orientation);else if(s.camera==='seat'&&(rebuild||old?.ear.x!==s.ear.x||old?.ear.z!==s.ear.z||old?.ear.y!==s.ear.y))this.setCam('seat',false);else if(rebuild||old?.night!==s.night||s.view==='bass')this.draw();
 }
 updateStereoGuide(s){if(s.view!=='bass'||!this.group)return;const from=[s.Ls,s.ear,s.Rs];if(!this.stereoGuide){this.stereoGuide=new THREE.Line(new THREE.BufferGeometry().setFromPoints(from.map(vec)),new THREE.LineBasicMaterial({color:'#f5d477',transparent:true,opacity:.9,depthTest:false}));this.stereoGuide.renderOrder=10;this.group.add(this.stereoGuide);}else{const a=this.stereoGuide.geometry.attributes.position;from.forEach((v,i)=>a.setXYZ(i,v.x,v.y,v.z));a.needsUpdate=true;this.stereoGuide.geometry.computeBoundingSphere()}this.stereoGuide.visible=true;}
 updateFlatMarker(){if(!this.group)return;if(!this.flatBest){if(this.flatMarker)this.flatMarker.visible=false;return}const p=this.flatBest;if(!this.flatMarker){const geo=new THREE.RingGeometry(.13,.21,40);geo.rotateX(-Math.PI/2);this.flatMarker=this.mesh(geo,new THREE.MeshBasicMaterial({color:'#77ffd0',side:THREE.DoubleSide,depthTest:false}),[p.x,.07,p.z]);this.flatMarker.castShadow=false;this.flatMarker.receiveShadow=false;this.flatMarker.renderOrder=11;this.flatMarker.userData.overlay=true;}this.flatMarker.position.set(p.x,.07,p.z);this.flatMarker.visible=true;}
 updateMapLabels(){const root=document.getElementById('mapLabels');if(!root)return;const s=this.s;root.hidden=!s||s.view!=='bass'||s.camera==='seat';if(root.hidden)return;document.getElementById('mapEar').textContent=s.seatType==='sofa'?'Диван':'Кресло';let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;this.camera.updateMatrixWorld();for(const [id,p] of [['mapL',s.Ls],['mapR',s.Rs],['mapEar',s.ear],['mapSub',s.system==='2.1'?s.sub:null],['mapBest',this.flatBest?{...this.flatBest,y:.13}:null]]){const el=document.getElementById(id);if(!el)continue;el.hidden=!p;if(!p)continue;const v=vec(p).project(this.camera);el.hidden=v.z>1||v.z<-1||Math.abs(v.x)>.98||Math.abs(v.y)>.98;if(!el.hidden){el.style.left=((v.x+1)*w/2)+'px';el.style.top=((1-v.y)*h/2)+'px';if(id==='mapBest')el.textContent='Кандидат · '+this.flatBest.score.toFixed(1)+' дБ RMS';}}}
 updatePositions(s){this.shadowDirty=true;if(s.visualMode==='surround'&&s.surroundPro){const raw=s.surroundPro,ear=raw.listeners?.find(p=>p.id===raw.activeListener)||raw.listeners?.[0]||s.ear;for(const p of [...raw.channels,...raw.subs,...raw.listeners]){const g=this.dynamicGroups?.['surround:'+p.id];if(!g)continue;g.position.set(p.x,0,p.z);if(!p.id.startsWith('P'))g.rotation.y=Math.atan2(ear.x-p.x,ear.z-p.z);}return;}for(const k of ['Ls','Rs','sub','ear']){const g=this.dynamicGroups?.[k];if(!g)continue;const p=s[k];g.position.set(p.x,0,p.z);if(k!=='ear')g.rotation.y=Math.atan2(s.ear.x-p.x,s.ear.z-p.z);}if(this.mapMesh)this.mapMesh.visible=false;}
 setOverlayVisibility(v){for(const o of this.group?.children||[])if(o.userData.overlay)o.visible=v;}
 applyLighting(s){const g=this.visualBounds||s,signature=JSON.stringify([g.W,g.L,g.H,s.night,s.soft]);if(signature!==this.lightKey){this.lightKey=signature;this.shadowDirty=true;const H=g.H||s.H,extent=Math.hypot(g.W,g.L,H)*.62;this.sun.target.position.set(g.W/2,H*.35,g.L/2);this.sun.position.set(-g.W*.40,H*2.0,g.L*.72);const c=this.sun.shadow.camera;c.left=c.bottom=-extent;c.right=c.top=extent;c.near=.1;c.far=Math.hypot(g.W,g.L,H)*3.2;c.updateProjectionMatrix();this.sun.intensity=s.night?1.15:2.7;this.sun.color.set(s.night?'#ffd19d':'#fff3dd');this.renderer.toneMappingExposure=s.night?.83:1.04;this.scene.userData.room.night=s.night;}}
 useSoftwareFallback(){if(!this.webgl)return;const oldTarget=this.ctrl.target.clone();this.ctrl.dispose();host.style.display='none';cvs.style.display='block';this.webgl=false;this.renderer=new SoftwareRenderer(cvs);this.renderer.toneMappingExposure=this.s?.night?.82:1.04;this.lastWidth=0;this.lastHeight=0;this.ctrl=new OrbitControls(this.camera,cvs);this.ctrl.target.copy(oldTarget);this.ctrl.enableDamping=false;this.ctrl.enableRotate=this.s?.camera==='orbit';this.ctrl.enabled=this.s?.camera!=='seat';this.ctrl.addEventListener('change',()=>this.requestDraw());this.ctrl.addEventListener('start',()=>{this.renderer.quick=true;});this.ctrl.addEventListener('end',()=>{this.renderer.quick=false;this.requestDraw();});this.bind3d();if(this.camMode==='seat')this.applySeatLook();document.getElementById('renderMode').textContent='3D · РЕЗЕРВНЫЙ РЕНДЕР';this.resize();}
 requestDraw(){if(this.drawFrame||document.hidden)return;this.drawFrame=requestAnimationFrame(()=>{this.drawFrame=0;this.draw();});}
 initMapWorker(){try{this.mapWorker=new Worker(new URL('./bass-worker.js',import.meta.url),{type:'module'});this.mapWorker.onmessage=e=>this.finishMap(e.data);this.mapWorker.onerror=()=>{this.mapWorker?.terminate();this.mapWorker=null;const job=this.activeMapJob;this.mapBusy=false;if(job&&job.id===this.latestMapId){this.mapPending=job;}this.activeMapJob=null;this.runMapJob();};}catch{this.mapWorker=null}}
 requestMap(s){const key=mapKey(s);if(this.mapMesh&&this.currentMapKey===key&&this.mapMesh.visible)return;if(this.mapRequestedKey===key&&(this.mapPending?.key===key||this.activeMapJob?.key===key&&this.activeMapJob.id===this.latestMapId))return;this.mapRequestedKey=key;const id=++this.mapSeq;this.latestMapId=id;const cached=this.mapCache.get(key);if(cached){this.mapPending=null;this.mapResolver?.(false);this.mapResolver=null;this.applyMap(cached.values,cached.grid,key);this.mapPendingPromise=Promise.resolve(true);return;}if(this.mapMesh)this.mapMesh.visible=false;const probe=document.getElementById('mapProbe');if(probe)probe.hidden=true;this.flatBest=null;this.updateFlatMarker();this.currentMapKey=null;this.mapPending={id,key,s:JSON.parse(JSON.stringify(s)),grid:s.mapStyle==='frequency'?26:18};this.mapResolver?.(false);this.mapPendingPromise=new Promise(r=>this.mapResolver=r);const cap=document.getElementById('mapProgress');if(cap)cap.textContent='Расчёт карты…';this.runMapJob();}
 runMapJob(){if(this.mapBusy||!this.mapPending)return;const job=this.mapPending;this.mapPending=null;this.activeMapJob=job;this.mapBusy=true;if(this.mapWorker){this.mapWorker.postMessage({id:job.id,s:job.s,grid:job.grid});}else setTimeout(()=>{if(job.id!==this.latestMapId){this.mapBusy=false;this.runMapJob();return;}try{this.finishMap({id:job.id,values:calculateMap(job.s,job.s.mapStyle==='frequency'?16:10),grid:job.s.mapStyle==='frequency'?16:10});}catch(e){this.finishMap({id:job.id,error:String(e)})}},0);}
 finishMap(data){const job=this.activeMapJob;this.mapBusy=false;if(job&&data.id===job.id&&data.values){this.mapCache.set(job.key,{values:data.values,grid:data.grid});while(this.mapCache.size>6)this.mapCache.delete(this.mapCache.keys().next().value);if(data.id===this.latestMapId&&this.s.view==='bass'&&mapKey(this.s)===job.key){this.applyMap(data.values,data.grid,job.key);this.mapResolver?.(true);this.mapResolver=null;}}
 if(job&&data.id===job.id&&data.error&&data.id===this.latestMapId){const cap=document.getElementById('mapProgress');if(cap)cap.textContent='Ошибка расчёта';this.mapRequestedKey=null;this.mapResolver?.(false);this.mapResolver=null;}this.activeMapJob=null;this.runMapJob();}
 updateMapLegend(){if(this.s?.view!=='bass'||!this.mapRange||this.currentMapKey!==mapKey(this.s))return;const el=document.getElementById('mapScale');if(!el)return;const {lo,hi,adaptive}=this.mapRange;if(this.s.mapStyle==='flatness')return;const f=x=>(x>0?'+':'')+String(x).replace('-','−');el.innerHTML='Синий: тише · '+f(lo)+' дБ <span>'+(adaptive?'Автошкала · ':'')+'Красный: громче · '+f(hi)+' дБ</span>';}
 probeMap(e){const el=document.getElementById('mapProbe');if(!el)return;if(this.s?.view!=='bass'||!this.mapSamples||!this.mapMesh?.visible||this.drag||this.seatDrag||this.camMode==='seat'){el.hidden=true;return;}const b=this.renderer.domElement.getBoundingClientRect();this.raycaster.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1),this.camera);const p=this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.045),new THREE.Vector3());if(!p||p.x<0||p.x>this.s.W||p.z<0||p.z>this.s.L){el.hidden=true;return;}const v=sampleMap(this.mapSamples.values,this.mapSamples.grid,this.s,p.x,p.z);el.hidden=false;el.textContent='X '+p.x.toFixed(2)+' · Z '+p.z.toFixed(2)+' м · '+(v>0&&this.s.mapStyle!=='flatness'?'+':'')+v.toFixed(1)+' дБ'+(this.s.mapStyle==='flatness'?' RMS':' отн.');}
 applyMap(values,grid,key){if(this.s.view!=='bass'||!this.group)return;if(this.mapMesh){this.group.remove(this.mapMesh);this.mapMesh.geometry.dispose();this.mapMesh.material.map?.dispose();this.mapMesh.material.dispose();}const s=this.s,g=new THREE.PlaneGeometry(s.W,s.L,8,8);g.rotateX(-Math.PI/2);
 const range=mapColorRange(s,values);this.mapRange=range;this.mapSamples={values,grid};const color=s.mapStyle==='flatness'?colorFlat:colorBass,canvas=document.createElement('canvas'),N=192;canvas.width=canvas.height=N;const ctx=canvas.getContext('2d'),img=ctx.createImageData(N,N);const at=(x,z)=>values[z*(grid+1)+x];const isTube=k=>['tube','tubeMembrane'].includes(k),isDiffuser=k=>['diffuser','skylineCeiling'].includes(k);
const palette=Array.from({length:361},(_,i)=>color(s.mapStyle==='flatness'?i/36:(i-180)/10).getHex(THREE.SRGBColorSpace));
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){const gx=x/(N-1)*grid,gz=z/(N-1)*grid,ix=Math.min(grid-1,Math.floor(gx)),iz=Math.min(grid-1,Math.floor(gz)),tx=gx-ix,tz=gz-iz,v=(1-tz)*((1-tx)*at(ix,iz)+tx*at(ix+1,iz))+tz*((1-tx)*at(ix,iz+1)+tx*at(ix+1,iz+1)),c=palette[Math.round(clamp(s.mapStyle==='flatness'?v*36:(v-range.lo)/(range.hi-range.lo)*360,0,360))],i=(z*N+x)*4;img.data[i]=c>>16;img.data[i+1]=(c>>8)&255;img.data[i+2]=c&255;img.data[i+3]=255;}
 ctx.putImageData(img,0,0);const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.userData={photo:true,heatmap:true};map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;const mat=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.76,side:THREE.DoubleSide,depthWrite:false});this.mapMesh=this.mesh(g,mat,[s.W/2,.045,s.L/2]);this.mapMesh.castShadow=false;this.mapMesh.receiveShadow=false;this.mapMesh.userData.layer=-1;this.mapMesh.userData.overlay=true;this.currentMapKey=key;this.updateMapLegend();this.flatBest=s.mapStyle==='flatness'?findFlatZone(s,values,grid):null;this.updateFlatMarker();const cap=document.getElementById('mapProgress');if(cap)cap.textContent='Карта готова';this.requestDraw();}


 rebuild(){this.clearTreatmentGhost();this.shadowDirty=true;const s=this.s;this.scene.userData.room={W:s.W,L:s.L,night:s.night};if(this.group){this.scene.remove(this.group);const geo=new Set(),mats=new Set(),textures=new Set();this.group.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const t of [m.map,m.normalMap,m.roughnessMap,m.bumpMap])if(t)textures.add(t);}});for(const x of this.geoCache?.values()||[])geo.add(x);for(const m of this.matCache?.values()||[]){mats.add(m);for(const t of [m.map,m.normalMap,m.roughnessMap,m.bumpMap])if(t)textures.add(t);}for(const x of geo)x.dispose();for(const x of textures)x.dispose();for(const x of mats)x.dispose();}
 this.matCache=new Map();this.geoCache=new Map();this.dynamicGroups={};this.projectorGroup=null;this.mapMesh=null;this.flatBest=null;this.flatMarker=null;this.stereoGuide=null;this.currentMapKey=null;this.mapRequestedKey=null;this.group=new THREE.Group();this.scene.add(this.group);this.pick=[];this.treatmentPick=[];this.walls=[];this.visualBounds=null;this.revision++;
 if(s.visualMode==='custom'&&s.view==='room'&&buildCustomRoom(this,s)){this.latestMapId=++this.mapSeq;this.mapPending=null;this.mapResolver?.(false);this.mapResolver=null;this.applyLighting(s);return;}
 let floorTex=texture(s.floor==='carpet'?'cloth':s.floor==='tile'?'plaster':'floor',s.theme==='neutral'?palette[s.floor]:s.colors.floor);floorTex.repeat.set(s.W/2.0,s.L/2.0);floorTex=surfaceTexture(floorTex,'floor',s.W/2,s.L/2);let wallTex=texture(s.finish==='wood'?'wood':'plaster',s.theme==='neutral'?palette[s.finish]:s.colors.wall);wallTex.repeat.set(2,2);wallTex=surfaceTexture(wallTex,'wall',2,2);
 const floor=this.mat('#fff',floorTex,.92),wall=this.mat('#fff',wallTex,.97),base=this.mat('#565e59');const platform=this.box(s.W+.24,.08,s.L+.24,s.W/2,-.155,s.L/2,this.mat('#26302e'));platform.userData.layer=-5;const floorBase=this.box(s.W+.08,.12,s.L+.08,s.W/2,-.06,s.L/2,floor);floorBase.userData.layer=-3;if(!this.webgl){const planeGeo=new THREE.PlaneGeometry(s.W,s.L,12,12);planeGeo.rotateX(-Math.PI/2);const plane=this.mesh(planeGeo,floor,[s.W/2,.006,s.L/2]);plane.userData.layer=-2.8;plane.castShadow=false;}

 for(const side of ['front','rear','left','right']){const along=side==='front'||side==='rear',z=side==='front'?-.05:s.L+.05,x=side==='left'?-.05:s.W+.05;const group=new THREE.Group();this.group.add(group);const {segments,opens}=wallSegments(s,side);const flat=(span,h,depth,t,y,mat,layer=-4,inner=false)=>{const xx=along?t:(inner?(side==='left'?.035:s.W-.035):x),zz=along?(inner?(side==='front'?.035:s.L-.035):z):t;const o=this.box(along?span:depth,h,along?depth:span,xx,y,zz,mat,0,group);o.userData.layer=layer;o.castShadow=false;return o;};if(!opens.length){const o=flat((along?s.W:s.L)+.1,s.H,.1,along?s.W/2:s.L/2,s.H/2,wall);o.userData.layer=-4;}else for(const seg of segments)flat(seg.to-seg.from,seg.top-seg.bottom,.10,(seg.from+seg.to)/2,(seg.bottom+seg.top)/2,wall);
  for(const seg of segments.filter(q=>q.bottom===0))flat(seg.to-seg.from,.07,.04,(seg.from+seg.to)/2,.035,base,-2.6,true);
  const frame=this.mat('#e6ded1',null,.7),glass=this.mat('#92b7cc',null,.24),doorMat=this.mat('#9d7855',texture('wood','#9d7855'),.75),handle=this.mat('#423d39',null,.4);
  for(const o of opens){const first=group.children.length;const f=Math.min(.045,o.width*.15,o.height*.15),cy=o.sill+o.height/2;for(const sign of [-1,1])flat(f,o.height,.13,o.offset+sign*(o.width-f)/2,cy,frame,-2,true);flat(o.width,f,.13,o.offset,o.sill+o.height-f/2,frame,-2,true);if(o.type==='window'){flat(o.width,f,.13,o.offset,o.sill+f/2,frame,-2,true);flat(o.width-2*f,o.height-2*f,.025,o.offset,cy,glass,-2,true);if(o.width>.7)flat(.026,o.height-2*f,.05,o.offset,cy,frame,-1.9,true);}else{flat(o.width-2*f,o.height-f,.04,o.offset,cy-f/2,doorMat,-2,true);flat(.08,.03,.095,o.offset+o.width*.32,Math.min(1.05,o.height-.16),handle,-1.9,true);}for(const m of group.children.slice(first)){m.userData.stageObjectId=o.id;m.userData.stageObjectCategory='opening';}}
  this.walls.push({side,group,wallIndex:roomWalls.indexOf(side)});}
 const ceilmat=this.mat('#e9e9de',texture('plaster','#e9e9de'));this.ceilingGroup=new THREE.Group();this.group.add(this.ceilingGroup);this.box(s.W+.08,.08,s.L+.08,s.W/2,s.H+.04,s.L/2,ceilmat,0,this.ceilingGroup);for(const xx of [.22,.78])for(const zz of [.20,.75]){const lightMat=new THREE.MeshBasicMaterial({color:'#fff7dd'});const o=this.mesh(new THREE.CylinderGeometry(.065,.065,.016,24),lightMat,[s.W*xx,s.H-.009,s.L*zz],0,this.ceilingGroup);}
 const fabric=this.mat(s.colors.panel,texture('cloth',s.colors.panel));const trapMat=this.mat(s.colors.trap,texture('cloth',s.colors.trap));const wood=this.mat(s.colors.diffuser,texture('wood',s.colors.diffuser));const dark=this.mat('#21262a',null,.72),black=this.mat('#0b1115',null,.5),cone=this.mat('#77838a',null,.63),seat=this.mat(s.type==='studio'?'#555e58':'#765139',texture(s.type==='studio'?'cloth':'leather',s.type==='studio'?'#555e58':'#765139'),s.type==='studio'?.92:.55),stand=this.mat('#343a3b',null,.45);
 for(const p of itemTransforms(s)){const d=mountedDim(s,p.k,p.id),color=p.color||s.itemOverrides?.[p.id]?.color,faceMat=color?this.mat(color,texture('cloth',color)):fabric,bodyMat=color?this.mat(color,texture('cloth',color)):trapMat,diffMat=color?this.mat(color,texture('wood',color)):wood;let before=this.group.children.length;
 if(p.ceiling&&isDiffuser(p.k)){const cellW=d.w/7,cellH=d.h/7,cs=Math.cos(p.rot||0),sn=Math.sin(p.rot||0);for(let i=0;i<7;i++)for(let j=0;j<7;j++){const h=Math.min(d.d,.018+((i*i+j*j+3*i+j)%7)/6*Math.max(0,d.d-.018)),u=(i-3)*cellW,v=(j-3)*cellH;let m=this.box(cellW*.98,h,cellH*.98,p.x+cs*u+sn*v,p.y+d.d/2-h/2,p.z-sn*u+cs*v,diffMat,p.rot||0);m.userData.overhead=true;}}
 else if(p.ceiling){const o=this.webgl?this.roundedBox(d.w,d.d,d.h,p.x,p.y,p.z,faceMat,this.group,0,.006):this.box(d.w,d.d,d.h,p.x,p.y,p.z,faceMat);o.userData.overhead=true;for(const x of [-.35,.35]){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(p.x+x*d.w,p.y+d.d/2,p.z),new THREE.Vector3(p.x+x*d.w,s.H,p.z)]);this.group.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:'#849396'})))}}
 else if(p.k==='trap'){let shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(d.w*p.sx,0);shape.lineTo(0,d.d*-p.sz);shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:d.h-.008,bevelEnabled:false});g.rotateX(-Math.PI/2);this.mesh(g,bodyMat,[p.x,p.y-d.h/2+.004,p.z]);}
 else if(isTube(p.k)){const tx=p.x+p.sx*d.w/2,tz=p.z+p.sz*d.w/2;this.mesh(new THREE.CylinderGeometry(d.w/2,d.w/2,d.h-.01,48),bodyMat,[tx,p.y,tz]);if(p.k==='tubeMembrane'){const band=this.mat('#5b5e5a',null,.94);for(const off of [-d.h*.48,d.h*.48])this.mesh(new THREE.CylinderGeometry(d.w*.502,d.w*.502,.012,48),band,[tx,p.y+off,tz]);}}
 else if(p.k==='screen'){const cfg=screenGeometry(d,s.screenSections),co=Math.cos(p.rot),si=Math.sin(p.rot);for(const leaf of cfg.leaves){const x=p.x+co*leaf.x+si*leaf.z,z=p.z-si*leaf.x+co*leaf.z;this.roundedBox(d.w,d.h,d.d,x,p.y,z,faceMat,this.group,p.rot+leaf.yaw,.006);}}
 else if(slottedSiteKeys.includes(p.k)){const n=p.k==='siteQrd'?7:9,cs=Math.cos(p.rot),sn=Math.sin(p.rot);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*d.w/n,vdepth=Math.max(.018,d.d*(.2+.8*((i*i+2*i)%7)/6)),v=-d.d/2+vdepth/2;this.box(d.w/n*.83,d.h,vdepth,p.x+cs*u+sn*v,p.y,p.z-sn*u+cs*v,diffMat,p.rot);}}
 else if(isDiffuser(p.k)){const cell=d.w/7,cs=Math.cos(p.rot),sn=Math.sin(p.rot);for(let i=0;i<7;i++)for(let j=0;j<7;j++){const h=.025+((i*i+j*j+3*i+j)%7)/6*(d.d-.025),u=(i-3)*cell,v=-d.d/2+h/2;this.box(cell*.98,d.h/7*.98,h,p.x+cs*u+sn*v,p.y+(j-3)*d.h/7,p.z-sn*u+cs*v,diffMat,p.rot)}}
 else{if(!this.webgl&&!isMobilePanel(p.k)){const shadow=this.mat('#4b5150');shadow.transparent=true;shadow.opacity=.27;const ox=p.k==='side'?(p.x<s.W/2?-.009:.009):0,oz=p.k==='front'?-.009:p.k==='rear'?.009:0;this.box(d.w+.045,d.h+.045,d.d*.30,p.x+ox,p.y-.014,p.z+oz,shadow,p.rot);}if(this.webgl)this.roundedBox(d.w,d.h,d.d,p.x,p.y,p.z,faceMat,this.group,p.rot,.006);else this.box(d.w,d.h,d.d,p.x,p.y,p.z,faceMat,p.rot);if(isMobilePanel(p.k)){this.box(d.w+.15,.05,.25,p.x,.03,p.z,stand,p.rot);}}
 for(const o of this.group.children.slice(before)){o.userData.treatmentId=p.id;if(['side','front','rear','diffuser','tallPanel','genvoice','membraneMulti',...newSiteWallKeys].includes(p.k)&&!p.ceiling)o.userData.wallSide=p.zone;o.traverse(q=>{if(q.isMesh)q.userData.treatmentId=p.id});this.treatmentPick?.push(o);}
 }
 if(s.soft){if(s.floor!=='carpet'){const rug=this.mat('#9a917d',texture('cloth','#9a917d'));const rugMesh=this.roundedBox(s.W*.64,.025,s.L*.55,s.W/2,.016,s.L*.53,rug);rugMesh.userData.layer=-2.7;const binding=this.mat('#6f6556',texture('cloth','#6f6556'));for(const x of [-1,1]){const mesh=this.box(.037,.013,s.L*.55,s.W/2+x*s.W*.32,.033,s.L*.53,binding);mesh.userData.layer=-2.65;}for(const z of [-1,1]){const mesh=this.box(s.W*.64,.013,.037,s.W/2,.033,s.L*.53+z*s.L*.275,binding);mesh.userData.layer=-2.65;}}
 if(!s.roomOpenings?.length){const start=this.group.children.length,ww=Math.min(1.48,s.L*.29),hh=Math.min(1.36,s.H*.48),wy=Math.min(s.H-hh/2-.2,s.H*.59),wz=s.L*.73;const sash=this.mat('#343e40',null,.38),frame=this.mat('#af9980',texture('wood','#af9980'),.7);const skyT=windowView();const glass=new THREE.MeshBasicMaterial({map:skyT});glass.userData={baseColor:'#c1d6df',kind:'sky'};this.box(.025,hh,ww,.026,wy,wz,glass);for(const z of [-1,1])this.box(.055,hh+.14,.065,.060,wy,wz+z*(ww/2+.03),frame);for(const y of [-1,1])this.box(.055,.058,ww+.12,.060,wy+y*(hh/2+.03),frame);this.box(.033,hh,.027,.063,wy,wz,sash);this.box(.033,.023,ww,.063,wy,wz,sash);this.box(.18,.045,ww+.18,.115,wy-hh/2-.06,wz,frame);const rod=this.mat('#594d3e',null,.35);this.box(.035,.035,ww+.66,.19,Math.min(s.H-.06,wy+hh/2+.16),wz,rod);
 const drape=this.mat('#b7a89b',texture('cloth','#b7a89b'));drape.side=THREE.DoubleSide;const drapeH=Math.min(s.H-.12,wy+hh/2+.05),drapeW=.29;for(const sign of [-1,1])this.mesh(foldedDrape(drapeW,drapeH),drape,[.145,.055,wz+sign*(ww/2+.17)]);for(const o of this.group.children.slice(start))o.userData.wallSide='left';}
 }

 if(s.type==='studio'){
  const pos=orientedFurniture(s,'desk'),w=pos.w,g=new THREE.Group(),desk=this.mat('#795a42',texture('wood','#9b6c4a'));g.position.set(pos.x,0,pos.z);g.rotation.y=pos.rot;this.group.add(g);
  this.box(w,.06,.65,0,.73,0,desk,0,g);for(const x of [-.43,.43])for(const dz of [-.23,.23])this.box(.055,.70,.055,w*x,.35,dz,stand,0,g);
  this.box(.61,.36,.045,0,.98,-.16,black,0,g);this.detailPlane(.57,.32,0,.98,-.134,deskScreen(),g);this.box(.035,.12,.035,0,.79,-.15,stand,0,g);this.box(.49,.025,.17,0,.78,.17,dark,0,g);this.box(.60,.044,.18,0,.77,.05,dark,0,g);this.detailPlane(.575,.167,0,.795,.05,keyboardFace(),g,-Math.PI/2);this.box(.12,.03,.075,w*.28,.775,.19,dark,0,g);this.addHeadphoneStands(g,w,.76,Math.max(0,Math.min(2,s.headphoneStandCount||0)));for(let j=0;j<3;j++)this.mesh(new THREE.CylinderGeometry(.013,.013,.008,12),cone,[w*.28-.035+j*.034,.795,.21],0,g);
 }
 if(s.type==='hifi'){
  const pos=hifiRackBounds(s),rackW=pos.w,g=new THREE.Group(),rack=this.mat('#76513a',texture('wood','#76513a'),.45),alum=this.mat('#5c6468',null,.35);g.position.set(pos.x,0,pos.z);g.rotation.y=pos.rot||0;this.group.add(g);
  for(let level=0;level<3;level++){const yy=.15+level*.24;this.roundedBox(rackW,.042,.43,0,yy,0,rack,g);this.roundedBox(rackW*.73,.135,.31,0,yy+.09,0,level===1?alum:dark,g);this.detailPlane(rackW*.70,.117,0,yy+.09,.158,equipmentFace(level===1?'silver':'dark'),g);}
  for(const x of [-.46,.46])for(const z of [-.18,.18])this.box(.025,.75,.025,rackW*x,.375,z,stand,0,g);
 }
 if(s.type==='cinema'){
  const q=cinemaScreen(s),g=new THREE.Group(),frame=this.mat('#262729',null,.86),screen=new THREE.MeshBasicMaterial({color:'#101113',toneMapped:false});screen.userData={baseColor:'#101113',kind:'cinema-screen'};g.position.set(q.x,0,q.z);g.rotation.y=q.rot||0;this.group.add(g);
  if(!q.freeStanding)g.userData.wallSide=wallRoles(s).front[0];
  this.box(q.w+.046,q.h+.046,.039,0,q.y,0,frame,0,g);const face=this.mesh(new THREE.PlaneGeometry(q.w,q.h),screen,[0,q.y,.024],0,g);face.castShadow=false;face.receiveShadow=false;face.userData.depthBias=.08;
  if(q.freeStanding)for(const u of [-q.w*.46,q.w*.46]){this.box(.04,q.bottom,.04,u,q.bottom/2,0,frame,0,g);this.box(.20,.045,.36,u,.023,0,frame,0,g);}
  if(s.projector?.enabled){
   const f=projectorFit(s),p=f.p,body=new THREE.Group(),pos=new THREE.Vector3(p.x,p.y,p.z);body.position.copy(pos);body.rotation.order='YXZ';body.rotation.y=orientationFrame(s).rot-Math.PI-p.yaw*Math.PI/180;body.rotation.x=p.pitch*Math.PI/180;this.group.add(body);this.projectorGroup=body;
   const casing=this.mat('#e8e4df',null,.52),dark=this.mat('#35383d',null,.55),glass=this.mat('#75a9bc',null,.24);
   this.roundedBox(projectorBody.w,projectorBody.h,projectorBody.d,0,0,-.15,casing,body,0,.020);const lens=this.mesh(new THREE.CylinderGeometry(.047,.047,.045,24),dark,[0,0,.012],0,body);lens.rotation.x=Math.PI/2;const optic=this.mesh(new THREE.CylinderGeometry(.037,.037,.010,24),glass,[0,0,.038],0,body);optic.rotation.x=Math.PI/2;
   for(let j=0;j<7;j++)this.box(.018,.012,.16,-.145+j*.016,-.05,-.16,dark,0,body);
   if(p.mount==='floor'){const h=Math.max(.08,p.y-.075);this.roundedBox(.62,h,.55,p.x,h/2,p.z,dark,this.group,0,.025);}
   else if(p.mount==='rear'||p.mount==='wall'){const h=Math.max(.06,p.y-.10),f=orientationFrame(s);const mountGroup=new THREE.Group();mountGroup.position.set(p.x,0,p.z);mountGroup.rotation.y=f.rot;this.group.add(mountGroup);this.box(.53,.04,.48,0,h,0,dark,0,mountGroup);this.box(.06,.18,.055,0,h-.10,.14,dark,0,mountGroup);}
   else{const top=p.y+.075,drop=Math.max(.02,s.H-top);this.box(.06,drop,.055,p.x,top+drop/2,p.z,dark);this.box(.19,.035,.16,p.x,s.H-.0175,p.z,dark);}
   if(p.showBeam&&s.view==='room'&&f.corners.length===4){const colour=f.ok?'#68dab4':'#ffc06a',corners=f.corners.map(a=>new THREE.Vector3(a.x,a.y,a.z)),bounded=(end)=>{const d=end.clone().sub(pos);let t=1;for(const [axis,limit] of [['x',s.W],['y',s.H],['z',s.L]]){if(d[axis]>0)t=Math.min(t,(limit-pos[axis])/d[axis]);else if(d[axis]<0)t=Math.min(t,-pos[axis]/d[axis]);}return pos.clone().addScaledVector(d,Math.max(0,t));};const points=corners.map(bounded);const mat=new THREE.LineBasicMaterial({color:colour,transparent:true,opacity:.66});for(const path of [...points.map(a=>[pos,a]),[...points,points[0]]]){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),mat);line.userData.overlay=true;this.group.add(line);}}
  }
 }
 const speaker=(key)=>{const p=s[key],g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(s.ear.x-p.x,s.ear.z-p.z);this.group.add(g);this.dynamicGroups[key]=g;const isSub=key==='sub',mg=speakerGeometry(s,key),tower=mg.tower;let boxW=mg.w,boxH=mg.h,depth=mg.d;const cy=mg.cy;
 const row=isSub?null:getSpeaker(s.speakerCatalogId),look=speakerLook(row);
 const fallbackCabinet=this.mat('#6b4732',texture('wood','#6b4732'),.45),m=row?this.mat(look.cabinet,look.wood?texture('wood',look.cabinet):null,look.roughness):(s.type==='cinema'?dark:isSub||tower?fallbackCabinet:dark);
 const round=Math.min(boxW,boxH,depth)*look.bevel;
 this.roundedBox(boxW,boxH,depth,0,cy,0,m,g,0,round);
 const inset=Math.max(.002,round*.45),bw=boxW-inset*2,bh=boxH-inset*2;
 // Keep the decorative face within the actual cabinet, with the wider bevel
 // of cast/curved speakers visible. Their collision envelope never changes.
 const baffle=this.roundedBox(bw,bh,.006,0,cy,depth/2+.001,this.mat(row?look.face:'#15191b',null,look.roughness),g,0,.001);baffle.userData.depthBias=.08;
 const visualGeometry={...mg,w:bw,h:bh},drivers=speakerFaceDrivers(s,key,visualGeometry,row);
 const face=this.detailPlane(bw,bh,0,cy,depth/2+.0045,speakerFace(isSub?'sub':tower?'tower':'monitor',bw,bh,drivers,look),g);face.userData.depthBias=.10;
 if(tower){this.box(mg.standW,.035,mg.standD,0,.025,0,stand,0,g);for(const x of [-boxW*.38,boxW*.38])for(const z of [-depth*.40,depth*.40])this.mesh(new THREE.CylinderGeometry(.013,.006,.035,8),stand,[x,.020,z],0,g);}
 else if(isSub){for(const x of [-boxW*.34,boxW*.34])for(const z of [-depth*.34,depth*.34])this.mesh(new THREE.CylinderGeometry(.025,.025,.03,8),stand,[x,.015,z],0,g);}
 else{this.box(.037,Math.max(.05,cy-boxH/2),.037,0,Math.max(.05,cy-boxH/2)/2,0,stand,0,g);this.box(mg.standW,.035,mg.standD,0,.022,0,stand,0,g);}
 g.traverse(o=>{if(o.isMesh)o.userData.dragKey=key});this.pick.push(g);};
 const showSurround=s.type!=='office'&&s.visualMode==='surround'&&s.view==='room'&&buildSurround(this,s);if(!showSurround&&s.type!=='office'){speaker('Ls');speaker('Rs'),s.system==='2.1'&&speaker('sub');

 const cushionMat=this.mat(s.type==='studio'?'#555e58':'#765139',upholsteryTexture(texture(s.type==='studio'?'cloth':'leather',s.type==='studio'?'#555e58':'#765139')),s.type==='studio'?.92:.55);const p=s.ear,g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=orientationFrame(s).rot;this.group.add(g);this.dynamicGroups.ear=g;const envelope=orientedFurniture(s,'seat'),w=envelope.w;if(!buildListeningSofa(this,s,g,texture,envelope)){this.roundedBox(w,.16,.62,0,.39,0,seat,g);const cushionCount=s.seatType==='sofa'?2:1;for(let i=0;i<cushionCount;i++){const cw=w/cushionCount-.025,xx=-w/2+(i+.5)*w/cushionCount;this.roundedBox(cw,.105,.52,xx,.49,-.025,cushionMat,g);const back=this.roundedBox(cw,.47,.14,xx,.77,.24,cushionMat,g);back.rotation.x=.10;const stitch=this.mat(s.type==='studio'?'#7b827b':'#b18b67');this.box(cw*.86,.004,.004,xx,.544,.199,stitch,0,g);this.box(cw*.82,.004,.004,xx,.96,.175,stitch,0,g);}const outerBack=this.roundedBox(w,.53,.18,0,.71,.34,seat,g);outerBack.rotation.x=.10;for(const x of [-w/2+.055,w/2-.055])this.roundedBox(.115,.20,.64,x,.58,0,seat,g);for(const x of [-w*.38,w*.38])for(const z of [-.23,.23])this.box(.055,.28,.055,x,.14,z,stand,0,g);}g.traverse(o=>{if(o.isMesh)o.userData.dragKey='ear'});this.pick.push(g);
 }
 buildFurniture(this,s,texture);
 if(s.view==='rays'){for(const key of raySources(s))for(const r of reflections(s,s[key]))if(r.valid&&(s.rayZone==='all'||r.zones?.includes(s.rayZone)||s.rayZone===r.zone)){const colors={side:'#61d9e8',front:'#ffb169',rear:'#dc94f8',vertical:'#9ee97a'};const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([vec(s[key]),vec(r.point),vec(s.ear)]),key==='sub'?new THREE.LineDashedMaterial({color:colors[r.zone],dashSize:.13,gapSize:.10,transparent:true,opacity:.70,depthTest:false}):new THREE.LineBasicMaterial({color:colors[r.zone],transparent:true,opacity:.9,depthTest:false}));if(key==='sub')line.computeLineDistances();line.userData.overlay=true;this.group.add(line);const marker=this.mesh(new THREE.SphereGeometry(.041,12,8),new THREE.MeshBasicMaterial({color:colors[r.zone],depthTest:false}),[r.point.x,r.point.y,r.point.z]);marker.userData.overlay=true;}}
 if(s.view==='bass'){this.updateStereoGuide(s);this.requestMap(s);}else{this.latestMapId=++this.mapSeq;this.mapPending=null;this.mapResolver?.(false);this.mapResolver=null;}
 this.applyLighting(s);}
 addHeadphoneStands(group,width,top,count){if(!count)return;const mat=this.mat('#353b3a',null,.86);for(let i=0;i<Math.min(2,count);i++){const x=(i===0?-1:1)*width*.42;this.roundedBox(.16,.018,.13,x,top+.009,-.15,mat,group,0,.006);this.roundedBox(.038,.23,.036,x,top+.127,-.15,mat,group,0,.008);this.roundedBox(.14,.035,.075,x,top+.246,-.15,mat,group,0,.010);}}
 setCam(mode,reset=true){if(!this.ready)return;const s=this.visualBounds||this.s,prior=this.camMode;this.camMode=mode;this._orbitFit=1;this.camera=mode==='top'?this.orthographic:this.perspective;this.ctrl.object=this.camera;this.ctrl.enableRotate=mode==='orbit';this.camera.zoom=1;this.ctrl.enabled=mode!=='seat';this.seatDrag=null;this.renderer.quick=false;this.renderer.domElement.style.cursor=mode==='seat'?'grab':'';
 if(mode==='seat'){if(reset||prior!=='seat'||!this.seatLook){const eye=listeningEye(this.s,this.visualBounds);this.seatLook=anglesTo(eye,listeningTarget(this.s,eye,this.visualBounds));}this.applySeatLook();this.resize();return;}
 if(mode!=='top')this.camera.fov=42;this.camera.updateProjectionMatrix();const target=new THREE.Vector3(s.W/2,s.H*.35,s.L/2);this.ctrl.target.copy(target);if(mode==='top'){this.camera.position.set(s.W/2,Math.max(s.W,s.L)*1.6,s.L/2+.001);this.camera.up.set(0,0,-1);}else{this.camera.position.set(s.W*1.72,s.H*1.95,s.L*1.72);this.camera.up.set(0,1,0);}this.camera.lookAt(this.ctrl.target);this.ctrl.update();this.resize();}
 applySeatLook(){if(this.camMode!=='seat'||!this.s||!this.seatLook)return;const eye=listeningEye(this.s,this.visualBounds),d=lookVector(this.seatLook);this.camera.position.set(eye.x,eye.y,eye.z);this.camera.up.set(0,1,0);this.camera.fov=this.seatLook.fov;this.camera.zoom=1;this.ctrl.target.set(eye.x+d.x,eye.y+d.y,eye.z+d.z);this.camera.lookAt(this.ctrl.target);this.camera.updateProjectionMatrix();}
 turnSeat(dx,dy){if(this.camMode!=='seat'||!this.seatLook)return;this.seatLook=rotateSeat(this.seatLook,dx,dy);this.applySeatLook();this.requestDraw();}

 draw(){if(!this.ready||!this.s)return;this.syncRenderResolution();const s=this.s,p=this.camera.position;if(s.view!=='bass'){const probe=document.getElementById('mapProbe');if(probe)probe.hidden=true;}for(const w of this.walls){w.group.visible=s.camera==='seat'?true:s.camera==='top'?false:w.side==='custom'?((p.x-w.point.x)*w.outward.x+(p.z-w.point.z)*w.outward.z)<=0:!(w.side==='front'&&p.z<0||w.side==='rear'&&p.z>s.L||w.side==='left'&&p.x<0||w.side==='right'&&p.x>s.W);}if(this.ceilingGroup)this.ceilingGroup.visible=s.camera==='seat';for(const o of this.group?.children||[])if(o.userData.overhead)o.visible=s.camera!=='top'||!!this.editTreatment;else if(o.userData.wallSide)o.visible=s.camera!=='orbit'||this.walls.find(w=>w.side===o.userData.wallSide)?.group.visible!==false;if(this.webgl){const key=[s.camera,...this.walls.map(w=>+w.group.visible)].join('|');if(key!==this.shadowVisibility){this.shadowVisibility=key;this.shadowDirty=true;}if(this.shadowDirty&&(!this.renderer.quick||!this.hasShadow)){this.renderer.shadowMap.needsUpdate=true;this.shadowDirty=false;this.hasShadow=true;}}
 this.renderer.render(this.scene,this.camera);this.updateMapLabels();this.updateTreatmentOutline();}
 adjust(f){if(this.ready){if(this.camMode==='seat'){this.seatLook=zoomSeat(this.seatLook,f);this.applySeatLook();this.requestDraw();return;}if(this.camera.isOrthographicCamera){this.camera.zoom=clamp(this.camera.zoom/f,.4,4);this.camera.updateProjectionMatrix();}else{const target=this.ctrl.target;this.camera.position.sub(target).multiplyScalar(f).add(target);}this.ctrl.update();this.draw()}else{this.zoom=clamp(this.zoom/f,.6,1.6);this.draw2d()}}
 setTreatmentEditor(active,selected=null,removeMode=false,picked=null){
 const changed=this.editTreatment!==!!active||this.pickedTreatment!==picked;this.editTreatment=!!active;this.selectedTreatment=selected;this.pickedTreatment=active?picked:null;this.removeTreatmentMode=!!active&&!!removeMode;
 if(!this.dragTreatment&&!this.dragFurniture&&!this.stagePlacementDrag)this.renderer.domElement.style.cursor=this.selectedTreatment||this.pendingStagePlacement||this.pendingFurniturePlacement?'crosshair':'grab';
 if(changed)this.requestDraw();
 }
 setFurnitureEditor(active,picked=null){
 const changed=this.editFurniture!==!!active||this.pickedFurniture!==picked;
 this.editFurniture=!!active;this.pickedFurniture=active?picked:null;
 if(changed)this.requestDraw();
 }
 updateTreatmentOutline(){
 const el=document.getElementById('treatmentOutline');if(!el)return;
 const furnitureId=this.editFurniture?this.pickedFurniture:null,id=furnitureId||this.pickedTreatment;
 if((!furnitureId&&!this.editTreatment)||!id||this.dragTreatment?.moved||this.dragFurniture?.moved){el.hidden=true;return;}
 const roots=furnitureId?(this.group?.children||[]).filter(o=>o.visible&&o.userData.furnitureId===id):(this.treatmentPick||[]).filter(o=>o.visible&&o.userData.treatmentId===id);
 if(!roots.length){el.hidden=true;return;}
 this.camera.updateMatrixWorld();const bounds=new THREE.Box3();for(const o of roots)bounds.union(new THREE.Box3().setFromObject(o));
 const pts=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])pts.push(new THREE.Vector3(x,y,z).project(this.camera));
 if(pts.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)||v.z<-1||v.z>1)){el.hidden=true;return;}
 const w=stage.clientWidth,h=stage.clientHeight,x0=(Math.min(...pts.map(v=>v.x))+1)*w/2,y0=(1-Math.max(...pts.map(v=>v.y)))*h/2,x1=(Math.max(...pts.map(v=>v.x))+1)*w/2,y1=(1-Math.min(...pts.map(v=>v.y)))*h/2;
 if(x1<0||y1<0||x0>w||y0>h){el.hidden=true;return;}
 el.hidden=false;el.style.left=Math.max(0,x0-4)+'px';el.style.top=Math.max(0,y0-4)+'px';el.style.width=Math.max(8,Math.min(w,x1+4)-Math.max(0,x0-4))+'px';el.style.height=Math.max(8,Math.min(h,y1+4)-Math.max(0,y0-4))+'px';
 }
 pointerRay(x,y){const b=this.renderer.domElement.getBoundingClientRect();this.raycaster.setFromCamera(new THREE.Vector2((x-b.left)/b.width*2-1,-((y-b.top)/b.height)*2+1),this.camera);}
 hitEditable(x,y){
 this.pointerRay(x,y);const candidates=(this.group?.children||[]).filter(o=>o.visible&&!o.userData.overlay);
 return this.raycaster.intersectObjects(candidates,true).find(h=>h.object.isMesh&&h.object.visible)||null;
 }
 treatmentDropPoint(kind,clientX,clientY,old=null,grab=null){
 if(!this.s||this.s.visualMode==='custom')return null;this.pointerRay(clientX,clientY);const ray=this.raycaster.ray,s=this.s,hits=[];
 const planes=[['floor','y',0],['ceiling','y',s.H],['left','x',0],['right','x',s.W],['front','z',0],['rear','z',s.L]];
 for(const [zone,axis,val] of planes){if(zone==='ceiling'&&(!['ceiling','diffuser','skylineCeiling'].includes(kind)||kind==='diffuser'&&this.camMode==='orbit'&&!old?.ceiling))continue;if(zone==='ceiling'&&this.camMode==='top'){}else if(['left','right','front','rear'].includes(zone)&&this.walls.find(w=>w.side===zone)?.group.visible===false)continue;const dir=ray.direction[axis];if(Math.abs(dir)<1e-6)continue;const t=(val-ray.origin[axis])/dir;if(t<0)continue;const p=ray.at(t,new THREE.Vector3());if(p.x<-.001||p.x>s.W+.001||p.y<-.001||p.y>s.H+.001||p.z<-.001||p.z>s.L+.001)continue;hits.push({zone,t,point:{x:p.x,y:p.y,z:p.z}});}
 hits.sort((a,b)=>a.t-b.t);
 if(kind==='ceiling'||kind==='skylineCeiling')return hits.find(x=>x.zone==='ceiling')||null;
 if(isMobilePanel(kind)||kind==='screen'){const h=hits.find(x=>x.zone==='floor');if(h){h.point.rot=old?.rot??Math.PI/2;if(old?.zone==='floor'&&grab){h.point.x-=grab.x-old.x;h.point.z-=grab.z-old.z;}}return h||null;}
 if(isTube(kind)){const floor=hits.find(x=>x.zone==='floor'),d=dim(s,kind,old?.id),near=p=>Math.min(p.x,s.W-p.x)<=Math.max(.5,d.w*1.3)&&Math.min(p.z,s.L-p.z)<=Math.max(.5,d.w*1.3);const h=hits[0];if(h&&h.zone!=='floor'&&near(h.point)){h.zone='corner';return h;}if(!floor)return null;if(near(floor.point))floor.zone='corner';return floor;}if(kind==='trap'){const h=hits.find(x=>x.zone!=='ceiling');if(!h)return null;h.zone='corner';return h;}
 // Plan view uses the nearest wall at its visible edge; preserve mounting height.
 if(this.camMode==='top'){const floor=hits.find(x=>x.zone==='floor');if(!floor)return null;const p=floor.point,zones=[['left',p.x],['right',s.W-p.x],['front',p.z],['rear',s.L-p.z]].sort((a,b)=>a[1]-b[1]);
 const z=zones.find(z=>productForSurface(kind,z[0],s));if((!z||z[1]>.8)&&kind==='diffuser')return {zone:'ceiling',point:{...p,y:s.H}};if(!z||z[1]>.8)return null;return {zone:z[0],point:{...p,y:old?.y??s.ear.y}};}
 const h=hits[0];if(!h||!productForSurface(kind,h.zone,s))return null;
 if(old&&grab&&old.zone===h.zone){h.point.y-=grab.y-old.y;if(h.zone==='left'||h.zone==='right')h.point.z-=grab.z-old.z;else h.point.x-=grab.x-old.x;}
 return h;
 }
 performTreatmentDrop(kind,id,x,y,old=null,grab=null){const hit=this.treatmentDropPoint(kind,x,y,old,grab);if(!hit){this.onTreatmentError?.('Выберите свободную подходящую поверхность. Для потолка и углов удобен план.');return;}this.onTreatmentPlace?.({kind,id,zone:hit.zone,point:hit.point});}
 clearTreatmentGhost(){if(this.treatmentGhost){this.scene.remove(this.treatmentGhost);this.treatmentGhost.geometry?.dispose();this.treatmentGhost.material?.dispose();this.treatmentGhost=null;}this.dragPreviewKey=null;}
 drawTreatmentGhost(p,ok=true,dimensions=null){
 if(!p){this.clearTreatmentGhost();this.requestDraw();return;}
 let d=dimensions||dim(this.s,p.k,p.id);if(canRotatePanel(p.k)&&(p.panelTurn??this.s.itemOverrides?.[p.id]?.panelTurn)===90)d={...d,w:d.h,h:d.w};const key=[p.k,d.w,d.h,d.d,p.sx,p.sz,!!p.ceiling,this.s.screenSections].join('|');let g=this.treatmentGhost;
 if(!g||g.userData.ghostKey!==key){this.clearTreatmentGhost();let geo;
 if(p.k==='trap'){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(d.w*p.sx,0);sh.lineTo(0,-d.d*p.sz);sh.closePath();geo=new THREE.ExtrudeGeometry(sh,{depth:d.h-.008,bevelEnabled:false});geo.rotateX(-Math.PI/2);}
 else if(isTube(p.k))geo=new THREE.CylinderGeometry(d.w/2,d.w/2,d.h,24);
 else if(p.k==='screen'){const cfg=screenGeometry(d,this.s.screenSections);geo=new THREE.BoxGeometry(cfg.width,d.h,cfg.depth);}else if(isMobilePanel(p.k))geo=new THREE.BoxGeometry(d.w+.15,d.h+.1,Math.max(d.d,.25));else geo=new THREE.BoxGeometry(d.w,p.ceiling?d.d:d.h,p.ceiling?d.h:d.d);
 const mat=new THREE.MeshBasicMaterial({color:'#b9f46a',transparent:true,opacity:.46,depthWrite:false,side:THREE.DoubleSide});
 g=new THREE.Mesh(geo,mat);g.castShadow=false;g.receiveShadow=false;g.userData.ghostKey=key;g.userData.layer=4;g.renderOrder=10;this.scene.add(g);this.treatmentGhost=g;}
 g.material.color.set(ok?'#b9f46a':'#eb7467');g.material.userData.baseColor=ok?'#b9f46a':'#eb7467';
 if(p.k==='trap')g.position.set(p.x,p.y-d.h/2+.004,p.z);else if(isTube(p.k))g.position.set(p.x+p.sx*d.w/2,p.y,p.z+p.sz*d.w/2);else g.position.set(p.x,p.y,p.z);
 g.rotation.y=p.rot||0;this.requestDraw();
 }
 trashHit(x,y){const el=document.getElementById('treatmentTrash');if(!el||el.hidden||document.fullscreenElement&&!document.fullscreenElement.contains(el)||stage.classList.contains('mobile-expanded')&&!stage.contains(el))return false;const b=el.getBoundingClientRect();return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;}
 updateTreatmentDrag(d,x,y){
 if(!d.moved&&Math.hypot(x-d.x,y-d.y)<5)return;
 if(!d.moved){d.moved=true;this.renderer.quick=true;this.onTreatmentDrag?.(true,!!d.id);}
 const trash=document.getElementById('treatmentTrash'),over=!!d.id&&this.trashHit(x,y);trash?.classList.toggle('hot',over);
 if(over){this.clearTreatmentGhost();this.onTreatmentHover?.(null,'Отпустите, чтобы удалить изделие.');this.requestDraw();return;}
 const hit=this.treatmentDropPoint(d.kind,x,y,d.old,d.grab);
 if(!hit){this.clearTreatmentGhost();this.onTreatmentHover?.(null,'Переместите на подходящую поверхность или в корзину.');this.requestDraw();return;}
 const key=JSON.stringify([hit.zone,Math.round(hit.point.x*40),Math.round(hit.point.y*40),Math.round(hit.point.z*40)]);
 if(key===this.dragPreviewKey)return;
 const result=placeTreatment(this.s,{kind:d.kind,id:d.id,zone:hit.zone,point:hit.point});
 const p=result.placement||snapPlacement(this.s,productForSurface(d.kind,hit.zone,this.s),hit.zone,hit.point,d.id||'');
 this.drawTreatmentGhost(p,!!result.ok);this.dragPreviewKey=key;this.onTreatmentHover?.(hit.zone,result.ok?'Отпустите, чтобы установить.':result.reason);
 }
 endTreatmentDrag(e){
 const d=this.dragTreatment;if(!d||d.pointer!==e.pointerId)return false;
 const c=this.renderer.domElement,trash=document.getElementById('treatmentTrash');
 const moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>5,remove=d.id&&moved&&this.trashHit(e.clientX,e.clientY);
 this.dragTreatment=null;this.ctrl.enabled=this.camMode!=='seat';this.renderer.quick=false;this.clearTreatmentGhost();this.onTreatmentDrag?.(false,false);trash?.classList.remove('hot');
 try{c.releasePointerCapture(e.pointerId)}catch{}
 if(e.type==='pointerup'){
  if(remove||d.remove&&d.id&&!moved)this.onTreatmentRemove?.(d.id);
  else if(d.id&&!moved)this.onTreatmentSelect?.(d.id,d.kind);
  else if(!d.remove)this.performTreatmentDrop(d.kind,d.id,e.clientX,e.clientY,d.old,d.grab);
 }
 this.onTreatmentHover?.(null);c.style.cursor=this.selectedTreatment?'crosshair':'grab';this.requestDraw();e.stopImmediatePropagation();return true;
 }
 furnitureFloorPoint(x,y,offset={x:0,z:0}){
 if(!this.s||!this.camera)return null;this.pointerRay(x,y);
 const p=new THREE.Vector3(),grounded=this.raycaster.ray.intersectPlane(this.plane,p),wallHit=this.hitEditable(x,y);
 const rootWall=this.walls.find(w=>w.group.visible&&wallHit?.object?.parent===w.group);
 if(!grounded&&!rootWall)return null;if(!grounded&&rootWall)p.copy(wallHit.point);
 const q={x:p.x+(offset.x||0),z:p.z+(offset.z||0)};
 // Use the pointer target (not the object's footprint) for deliberate wall snapping.
 const nearest=[['left',Math.abs(p.x)],['right',Math.abs(this.s.W-p.x)],['front',Math.abs(p.z)],['rear',Math.abs(this.s.L-p.z)]].sort((a,b)=>a[1]-b[1])[0];
 if(rootWall)q.wall=rootWall.side;else if(nearest[1]<.14&&p.x>=-.04&&p.x<=this.s.W+.04&&p.z>=-.04&&p.z<=this.s.L+.04)q.wall=nearest[0];
 if(q.wall){const edge=q.wall==='left'||q.wall==='right'?'z':'x';const pt=wallHit?.point;if(rootWall&&pt)q[edge]=pt[edge]+(offset[edge]||0);if(q.wall==='left')q.x=0;else if(q.wall==='right')q.x=this.s.W;else if(q.wall==='front')q.z=0;else q.z=this.s.L;}
 // A slight margin permits snapping to the edge, but dropping far outside
 // the room is invalid unless the dedicated delete zone is targeted.
 if(q.x<-.6||q.x>this.s.W+.6||q.z<-.6||q.z>this.s.L+.6)return null;
 return q;
 }
 beginFurnitureDrag(e,hit){
 const id=hit?.object.userData.furnitureId;if(!id)return false;
 const old=furnitureLayout(this.s).placed.find(p=>p.id===id);if(!old)return false;
 const c=this.renderer.domElement,ground=new THREE.Vector3(),offset=this.raycaster.ray.intersectPlane(this.plane,ground)?{x:old.x-ground.x,z:old.z-ground.z}:{x:0,z:0};
 this.dragFurniture={id,kind:old.kind,old,offset,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false,last:0};
 this.ctrl.enabled=false;c.style.cursor='grabbing';c.focus({preventScroll:true});this.onFurnitureSelect?.(id,old.kind,true);
 try{c.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation();return true;
 }
 drawFurnitureGhost(p,ok){
 if(!p){this.clearTreatmentGhost();this.requestDraw();return;}
 const key=['furniture',p.w,p.d,p.h].join('|');let g=this.treatmentGhost;
 if(!g||g.userData.ghostKey!==key){this.clearTreatmentGhost();const geo=new THREE.BoxGeometry(p.w,p.h,p.d),mat=new THREE.MeshBasicMaterial({color:'#b9f46a',transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide});
 g=new THREE.Mesh(geo,mat);g.castShadow=false;g.receiveShadow=false;g.userData.ghostKey=key;g.userData.layer=4;g.renderOrder=10;this.scene.add(g);this.treatmentGhost=g;}
 g.material.color.set(ok?'#b9f46a':'#eb7467');g.material.userData.baseColor=ok?'#b9f46a':'#eb7467';g.position.set(p.x,p.h/2,p.z);g.rotation.y=(p.rotation||0)*Math.PI/180;this.requestDraw();
 }
 updateFurnitureDrag(d,x,y){
 if(!d.moved&&Math.hypot(x-d.x,y-d.y)<5)return;
 if(!d.moved){d.moved=true;this.renderer.quick=true;this.onFurnitureDrag?.(true,true);}
 const trash=document.getElementById('treatmentTrash'),over=this.trashHit(x,y);trash?.classList.toggle('hot',over);
 if(over){this.clearTreatmentGhost();this.onFurnitureHover?.('Отпустите, чтобы удалить предмет мебели.');this.requestDraw();return;}
 const point=this.furnitureFloorPoint(x,y,d.offset);
 if(!point){this.clearTreatmentGhost();this.onFurnitureHover?.('Перетащите на свободный участок пола или в корзину.');this.requestDraw();return;}
 const key='furn:'+Math.round(point.x*40)+'|'+Math.round(point.z*40)+'|'+(point.wall||'');
 if(key===this.dragPreviewKey||performance.now()-d.last<35)return;d.last=performance.now();
 const r=moveFurniture(this.s,d.id,point,{preview:true});
 this.drawFurnitureGhost(r.placement||{...d.old,...point},r.ok);this.dragPreviewKey=key;
 this.onFurnitureHover?.(r.ok?'Отпустите, чтобы установить.':r.reason);
 }
 endFurnitureDrag(e){
 const d=this.dragFurniture;if(!d||d.pointer!==e.pointerId)return false;
 const c=this.renderer.domElement,trash=document.getElementById('treatmentTrash'),moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>5;
 const remove=moved&&this.trashHit(e.clientX,e.clientY),point=moved&&!remove&&e.type==='pointerup'?this.furnitureFloorPoint(e.clientX,e.clientY,d.offset):null;
 this.dragFurniture=null;this.ctrl.enabled=this.camMode!=='seat';this.renderer.quick=false;this.clearTreatmentGhost();this.onFurnitureDrag?.(false,false);trash?.classList.remove('hot');
 try{c.releasePointerCapture(e.pointerId)}catch{}
 if(e.type==='pointerup'){
  if(remove)this.onFurnitureRemove?.(d.id);
  else if(!moved)this.onFurnitureSelect?.(d.id,d.kind);
  else if(point)this.onFurniturePlace?.(d.id,point);
  else this.onFurnitureError?.('Выберите свободный участок пола.');
 }
 this.onFurnitureHover?.(null);c.style.cursor=this.selectedTreatment?'crosshair':'grab';this.requestDraw();e.stopImmediatePropagation();return true;
 }

 visualPoint(req,x,y){
  if(!this.s||!this.camera)return null;this.pointerRay(x,y);
  const visible=this.walls.filter(w=>w.group.visible).map(w=>w.wallIndex).filter(Number.isInteger);
  const ray=this.raycaster.ray;
  return rayStagePoint(this.s,ray,{kind:req.category,camera:this.camMode,visible:this.camMode==='top'?null:visible});
 }
 drawStageGhost(p,ok){
  if(!p){this.clearTreatmentGhost();this.requestDraw();return;}
  const key=['stage-object',p.w,p.h,p.d].join('|');let g=this.treatmentGhost;
  if(!g||g.userData.ghostKey!==key){this.clearTreatmentGhost();const geo=new THREE.BoxGeometry(p.w,p.h,Math.max(.035,p.d)),mat=new THREE.MeshBasicMaterial({color:'#69e0a1',transparent:true,opacity:.56,depthWrite:false,depthTest:false,side:THREE.DoubleSide});
   g=new THREE.Mesh(geo,mat);g.castShadow=false;g.receiveShadow=false;g.userData.ghostKey=key;g.userData.overlay=true;g.userData.layer=5;g.renderOrder=20;this.scene.add(g);this.treatmentGhost=g;}
  const color=ok?'#69e0a1':'#f46b62';g.material.color.set(color);g.material.userData.baseColor=color;g.position.set(p.x,p.y,p.z);g.rotation.y=p.angle||0;this.requestDraw();
 }
 beginStagePlacement(req){this.pendingStagePlacement=req;this.stagePlacementDrag=null;this.renderer.domElement.style.cursor='crosshair';this.renderer.domElement.focus({preventScroll:true});}
 cancelStagePlacement(){this.pendingStagePlacement=null;this.stagePlacementDrag=null;this.clearTreatmentGhost();this.ctrl.enabled=this.camMode!=='seat';this.renderer.domElement.style.cursor='grab';this.onStagePlacementEnd?.();this.requestDraw();}
 previewStagePlacement(req,x,y,drag=null){
  let pt=this.visualPoint(req,x,y);if(pt&&drag?.grab&&pt.wall===drag.grab.wall){pt={...pt,x:pt.x+drag.grab.dx,z:pt.z+drag.grab.dz,y:pt.y===null?null:pt.y+drag.grab.dy};}
  const result=this.onStagePlacementPreview?.(req,pt)||{ok:false,reason:'Выберите место.'};
  this.drawStageGhost(result.pose,result.ok);this.onStagePlacementStatus?.(result.ok?(result.label?result.label+' · ':'')+'Можно установить':result.reason,false);return result;
 }
 startStageDrag(e,req,existingHit=null){
  const c=this.renderer.domElement,point=this.visualPoint(req,e.clientX,e.clientY);let grab=null;
  if(existingHit&&point){const previous=this.onStagePlacementOriginal?.(req);if(previous)grab={wall:point.wall,dx:previous.x-point.x,dz:previous.z-point.z,dy:point.y===null?0:previous.y-point.y};}
  this.stagePlacementDrag={pointer:e.pointerId,x:e.clientX,y:e.clientY,req,existing:!!existingHit,grab,moved:false};this.ctrl.enabled=false;c.style.cursor='grabbing';try{c.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation();
 }
 finishStageDrag(e){
  const d=this.stagePlacementDrag;if(!d||d.pointer!==e.pointerId)return false;const c=this.renderer.domElement;this.stagePlacementDrag=null;this.ctrl.enabled=this.camMode!=='seat';try{c.releasePointerCapture(e.pointerId)}catch{}
  const moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>5;
  if(e.type==='pointerup'){
   if(d.existing&&!moved){this.clearTreatmentGhost();this.onStageObjectSelect?.(d.req);this.onStagePlacementEnd?.();}
   else {const r=this.previewStagePlacement(d.req,e.clientX,e.clientY,d);if(r.ok){this.pendingStagePlacement=null;this.clearTreatmentGhost();this.onStagePlacementCommit?.(r);this.onStagePlacementEnd?.();}else if(d.existing){this.clearTreatmentGhost();this.onStagePlacementStatus?.(r.reason,true);this.onStagePlacementEnd?.();}else this.onStagePlacementStatus?.(r.reason,true);}
  }else if(d.existing){this.clearTreatmentGhost();this.onStagePlacementEnd?.();}
  c.style.cursor=this.pendingStagePlacement?'crosshair':'grab';this.requestDraw();e.stopImmediatePropagation();return true;
 }
 bind3d(){
 const c=this.renderer.domElement;c.tabIndex=0;c.setAttribute('aria-label','Интерактивная 3D-комната. Нажмите изделие или мебель, чтобы выбрать; перетащите для перемещения. По свободной поверхности вращайте комнату.');
 c.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&!e.isPrimary&&(this.dragTreatment||this.dragFurniture||this.drag||this.seatDrag)){e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.dragTreatment||this.dragFurniture||this.seatDrag||this.drag||this.stagePlacementDrag)return;
  const primary=e.button===0||e.pointerType==='touch';
  if(primary&&this.pendingStagePlacement){this.startStageDrag(e,this.pendingStagePlacement);return;}
  if(primary&&!this.pendingFurniturePlacement&&!this.selectedTreatment&&!this.removeTreatmentMode&&this.s?.view==='room'){
   const hit=this.hitEditable(e.clientX,e.clientY),id=hit?.object?.userData?.stageObjectId,category=hit?.object?.userData?.stageObjectCategory;
   if(id&&category){const req=this.onStageObjectRequest?.(id,category);if(req){this.onStagePlacementStatus?.('Перетащите объект на новое место.',false);this.startStageDrag(e,req,hit);return;}}
  }
  if(primary&&this.pendingFurniturePlacement){this.onSpeakerSelect?.(null);const point=this.furnitureFloorPoint(e.clientX,e.clientY);if(point)this.onFurnitureCatalogPoint?.(point);else this.onFurnitureError?.('Выберите свободный участок пола или стену.');e.preventDefault();e.stopImmediatePropagation();return;}
  let editableHit=null;
  if(primary&&this.projectorGroup&&!this.selectedTreatment&&!this.removeTreatmentMode&&this.s?.view==='room'){
   this.pointerRay(e.clientX,e.clientY);const hit=this.raycaster.intersectObject(this.projectorGroup,true)[0],other=this.hitEditable(e.clientX,e.clientY);
   if(hit&&(!other||hit.distance<=other.distance+.01)){this.onProjectorSelect?.();e.preventDefault();e.stopImmediatePropagation();return;}
  }
  if(primary&&(this.editFurniture||this.editTreatment))editableHit=this.hitEditable(e.clientX,e.clientY);
  if(primary&&!['Ls','Rs','sub'].includes((editableHit||this.hitEditable(e.clientX,e.clientY))?.object?.userData?.dragKey))this.onSpeakerSelect?.(null);
  if(primary&&this.editFurniture&&!this.selectedTreatment&&!this.removeTreatmentMode){
   if(editableHit?.object.userData.furnitureId&&this.beginFurnitureDrag(e,editableHit))return;
   if(this.pickedFurniture)this.onFurnitureSelect?.(null,null);
  }
  if(primary&&this.editTreatment){
   const hit=editableHit,id=hit?.object.userData.treatmentId;
   const kind=id?id.split(':')[0]:this.selectedTreatment;
   if(kind&&(id||!this.removeTreatmentMode&&!hit?.object?.userData?.dragKey)){
    const old=id?acousticLayout(this.s).placed.find(p=>p.id===id):null;
    let grab=hit?.point?.clone()||null;
    if(old?.zone==='floor'&&['gobo','siteWoodFrame','screen'].includes(kind)){const q=new THREE.Vector3();if(this.raycaster.ray.intersectPlane(this.plane,q))grab=q;}
    this.dragTreatment={id:id||null,kind,remove:this.removeTreatmentMode,pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false,old,grab};
    this.ctrl.enabled=false;c.style.cursor='grabbing';c.focus({preventScroll:true});if(id)this.onTreatmentSelect?.(id,kind,true);
    try{c.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation();return;
   }
   this.onTreatmentSelect?.(null,null);
  }
  if(this.camMode==='seat'&&primary){
   const hit=editableHit||this.hitEditable(e.clientX,e.clientY),key=hit?.object?.userData?.dragKey;
   if(key&&key!=='ear'&&!key.startsWith('surround:')&&this.s[key]){
    const pos=this.s[key],eye=listeningEye(this.s,this.visualBounds),look=lookVector(this.seatLook),len=Math.hypot(look.x,look.z)||1,forward={x:look.x/len,z:look.z/len},right={x:-forward.z,z:forward.x};
    const scale=2*Math.max(.7,Math.hypot(pos.x-eye.x,pos.z-eye.z))*Math.tan(this.camera.fov*Math.PI/360)/Math.max(1,c.clientHeight);
    this.drag=key;this.dragPointer=e.pointerId;if(['Ls','Rs','sub'].includes(key)){this.onSpeakerSelect?.(key);this.onSpeakerDrag?.(true);}this.seatObjectDrag={x:e.clientX,y:e.clientY,origin:{x:pos.x,z:pos.z},forward,right,scale};
    this.renderer.quick=true;this.ctrl.enabled=false;try{c.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation();return;
   }
  }
  if(this.camMode==='seat'){if(!primary)return;this.seatDrag={id:e.pointerId,x:e.clientX,y:e.clientY};this.renderer.quick=true;c.style.cursor='grabbing';c.focus({preventScroll:true});try{c.setPointerCapture(e.pointerId)}catch{}e.preventDefault();e.stopImmediatePropagation();return;}
  if(primary){this.pointerRay(e.clientX,e.clientY);const hit=this.raycaster.intersectObjects(this.pick,true)[0];if(hit?.object.userData.dragKey){this.drag=hit.object.userData.dragKey;this.dragPointer=e.pointerId;if(['Ls','Rs','sub'].includes(this.drag)){this.onSpeakerSelect?.(this.drag);this.onSpeakerDrag?.(true);}const planeHit=new THREE.Vector3();const multi=this.drag.startsWith('surround:'),raw=this.s.surroundPro;const pos=multi?[...raw.channels,...raw.subs,...raw.listeners].find(p=>p.id===this.drag.slice(9)):this.s[this.drag];this.activeDragPlane=multi?new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y):this.plane;this.dragOffset=this.raycaster.ray.intersectPlane(this.activeDragPlane,planeHit)?{x:pos.x-planeHit.x,z:pos.z-planeHit.z}:{x:0,z:0};this.renderer.quick=true;this.ctrl.enabled=false;if(multi)this.onMove(this.drag,pos.x,pos.z);e.preventDefault();e.stopImmediatePropagation();try{c.setPointerCapture(e.pointerId)}catch{}return;}}
  this.backgroundDrag=true;c.style.cursor='grabbing';
 },true);
 c.addEventListener('pointermove',e=>{
  this.probeMap(e);
  if(this.stagePlacementDrag?.pointer===e.pointerId){const d=this.stagePlacementDrag;d.moved=d.moved||Math.hypot(e.clientX-d.x,e.clientY-d.y)>5;if(d.moved||!d.existing)this.previewStagePlacement(d.req,e.clientX,e.clientY,d);e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.pendingStagePlacement&&!this.stagePlacementDrag){this.previewStagePlacement(this.pendingStagePlacement,e.clientX,e.clientY);return;}
  if(this.pendingFurniturePlacement&&!this.backgroundDrag){const pt=this.furnitureFloorPoint(e.clientX,e.clientY);this.onFurnitureCatalogPreview?.(pt);return;}
  if(this.seatDrag?.id===e.pointerId&&this.camMode==='seat'){const dx=e.clientX-this.seatDrag.x,dy=e.clientY-this.seatDrag.y;this.seatDrag.x=e.clientX;this.seatDrag.y=e.clientY;this.turnSeat(dx,dy);e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.dragFurniture?.pointer===e.pointerId){this.updateFurnitureDrag(this.dragFurniture,e.clientX,e.clientY);e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.dragTreatment?.pointer===e.pointerId){const d=this.dragTreatment;if(!d.remove)this.updateTreatmentDrag(d,e.clientX,e.clientY);e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.drag&&this.dragPointer!==e.pointerId)return;
  if(this.drag&&this.seatObjectDrag){const d=this.seatObjectDrag,dx=(e.clientX-d.x)*d.scale,dz=-(e.clientY-d.y)*d.scale;this.onMove(this.drag,clamp(d.origin.x+dx*d.right.x+dz*d.forward.x,.2,this.s.W-.2),clamp(d.origin.z+dx*d.right.z+dz*d.forward.z,.2,this.s.L-.2));e.preventDefault();e.stopImmediatePropagation();return;}
  if(this.drag){this.pointerRay(e.clientX,e.clientY);const p=new THREE.Vector3();const margin=this.drag.startsWith('surround:')?.05:.2;if(this.raycaster.ray.intersectPlane(this.activeDragPlane||this.plane,p))this.onMove(this.drag,clamp(p.x+(this.dragOffset?.x||0),margin,this.s.W-margin),clamp(p.z+(this.dragOffset?.z||0),margin,this.s.L-margin));e.stopImmediatePropagation();return;}
  if((this.editTreatment||this.editFurniture)&&!this.backgroundDrag&&performance.now()-(this.lastTreatmentHover||0)>45){this.lastTreatmentHover=performance.now();const h=this.hitEditable(e.clientX,e.clientY);c.style.cursor=h?.object.userData.treatmentId||h?.object.userData.furnitureId||h?.object.userData.dragKey?'move':this.selectedTreatment?'crosshair':'grab';}
 },true);
 const end=e=>{this.backgroundDrag=false;if(this.finishStageDrag(e))return;
  if(this.seatDrag?.id===e.pointerId){this.seatDrag=null;this.renderer.quick=false;c.style.cursor='grab';try{c.releasePointerCapture(e.pointerId)}catch{}this.requestDraw();e.stopImmediatePropagation();return;}
  if(this.endFurnitureDrag(e)||this.endTreatmentDrag(e))return;
  if(this.drag&&this.dragPointer===e.pointerId){this.drag=null;this.dragPointer=null;this.seatObjectDrag=null;this.activeDragPlane=null;this.renderer.quick=false;this.ctrl.enabled=this.camMode!=='seat';try{c.releasePointerCapture(e.pointerId)}catch{}this.onSpeakerDrag?.(false);this.onDragEnd();e.stopImmediatePropagation();}
  c.style.cursor=this.selectedTreatment?'crosshair':'grab';
 };
 c.addEventListener('pointerup',end,true);c.addEventListener('pointercancel',end,true);c.addEventListener('lostpointercapture',end,true);
 c.addEventListener('pointerleave',()=>{const el=document.getElementById('mapProbe');if(el)el.hidden=true;});
 c.addEventListener('wheel',e=>{if(this.camMode!=='seat')return;e.preventDefault();e.stopImmediatePropagation();this.adjust(e.deltaY>0?1.09:.92);},{capture:true,passive:false});
 c.addEventListener('keydown',e=>{const key=e.key;
 if(this.editFurniture&&this.pickedFurniture&&['Delete','Backspace'].includes(key)){this.onFurnitureRemove?.(this.pickedFurniture);e.preventDefault();e.stopPropagation();return;}
 if(this.editTreatment&&this.pickedTreatment&&['r','R','к','К'].includes(key)){this.onTreatmentRotate?.(this.pickedTreatment,e.shiftKey?-Math.PI/12:Math.PI/12);e.preventDefault();e.stopPropagation();return;}
 if(this.editTreatment&&this.pickedTreatment&&['Delete','Backspace'].includes(key)){this.onTreatmentRemove?.(this.pickedTreatment);e.preventDefault();e.stopPropagation();return;}
 if(key==='Escape'&&(this.pendingStagePlacement||this.stagePlacementDrag)){this.cancelStagePlacement();e.preventDefault();return;}
 if(key==='Escape'&&this.pendingFurniturePlacement){this.onFurnitureCatalogCancel?.();e.preventDefault();return;}
 if(key==='Escape'&&(this.pickedFurniture||this.pickedTreatment||this.selectedTreatment)){this.onFurnitureSelect?.(null,null);this.onTreatmentSelect?.(null,null);e.preventDefault();return;}
 if(this.camMode!=='seat')return;const delta={ArrowLeft:[-45,0],ArrowRight:[45,0],ArrowUp:[0,-45],ArrowDown:[0,45]}[key];if(delta)this.turnSeat(...delta);else if(key==='Home')this.setCam('seat',true);else if(key==='+'||key==='=')this.adjust(.87);else if(key==='-')this.adjust(1.15);else return;e.preventDefault();e.stopPropagation();});
 }

 bind2d(){const get=e=>{const b=cvs.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};cvs.addEventListener('pointerdown',e=>{if(!this.s||!this.project)return;const [x,y]=get(e);let best=35;for(const k of (this.s.type==='office'?[]:['Ls','Rs','ear',...(this.s.system==='2.1'?['sub']:[])])){const p=this.project(this.s[k].x,.2,this.s[k].z),d=Math.hypot(x-p[0],y-p[1]);if(d<best){best=d;this.drag=k}}if(this.drag){if(['Ls','Rs'].includes(this.drag))this.onSpeakerSelect?.(this.drag);cvs.setPointerCapture(e.pointerId);}else this.onSpeakerSelect?.(null);});cvs.addEventListener('pointermove',e=>{if(!this.drag||!this.unproject)return;const [x,y]=get(e),[xx,z]=this.unproject(x,y);this.onMove(this.drag,clamp(xx,.2,this.s.W-.2),clamp(z,.2,this.s.L-.2))});for(const ev of ['pointerup','pointercancel'])cvs.addEventListener(ev,()=>{if(this.drag){this.drag=null;this.onDragEnd();}});cvs.addEventListener('wheel',e=>{e.preventDefault();this.adjust(e.deltaY>0?1.10:.9)},{passive:false});}
 draw2d(){const s=this.s;if(!s)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const dpi=Math.min(devicePixelRatio||1,2);cvs.width=w*dpi;cvs.height=h*dpi;const c=cvs.getContext('2d');c.scale(dpi,dpi);c.clearRect(0,0,w,h);const top=s.camera==='top'||s.view==='bass';const seat=s.camera==='seat'&&!top;let k=top?Math.min((w-100)/s.W,(h-105)/s.L)*this.zoom:Math.min((w-95)/(s.W+s.L*.48),(h-95)/(s.H*.82+s.L*.50+s.W*.22))*this.zoom;const bx=top?w/2-s.W*k/2:w/2-(s.W-s.L*.48)*k/2,by=top?h/2-s.L*k/2:h/2+(s.H*.82-s.W*.22-s.L*.50)*k/2;
 const project=(x,y,z)=>top?[bx+x*k,by+z*k]:[bx+(x-.48*z)*k,by+(.22*x+.50*z-.82*y)*k];this.project=project;this.unproject=(X,Y)=>{const a=(X-bx)/k,b=(Y-by)/k+.82*.2;return top?[a,(Y-by)/k]:[(.5*a+.48*b)/.6056,(-.22*a+b)/.6056];};
 const poly=(ps,fill,stroke='#00000020')=>{c.beginPath();ps.forEach((p,i)=>{const v=project(...p);i?c.lineTo(...v):c.moveTo(...v)});c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}};
 const shade=(color,amt)=>{try{return new THREE.Color(color).multiplyScalar(amt).getStyle()}catch{return color}};const cube=(x,y,z,W,H,D,color)=>{if(top){poly([[x-W/2,y,z-D/2],[x+W/2,y,z-D/2],[x+W/2,y,z+D/2],[x-W/2,y,z+D/2]],color,'#0e181b88');return}const a=x-W/2,b=x+W/2,u=z-D/2,v=z+D/2,t=y+H/2,bot=y-H/2;poly([[a,bot,v],[b,bot,v],[b,t,v],[a,t,v]],shade(color,.76));poly([[b,bot,u],[b,bot,v],[b,t,v],[b,t,u]],shade(color,.55));poly([[a,t,u],[b,t,u],[b,t,v],[a,t,v]],shade(color,1.14));};
 const floor=palette[s.floor];poly([[0,0,0],[s.W,0,0],[s.W,0,s.L],[0,0,s.L]],floor,'#d7c19a');if(!top){poly([[0,0,0],[s.W,0,0],[s.W,s.H,0],[0,s.H,0]],palette[s.finish]);poly([[0,0,0],[0,0,s.L],[0,s.H,s.L],[0,s.H,0]],'#9ba5a2');}
 for(let i=0;i<s.L/.20;i++){const z=i*.20;c.beginPath();c.moveTo(...project(0,.01,z));c.lineTo(...project(s.W,.01,z));c.strokeStyle='#5e503444';c.stroke();for(let x=((i%3)*.43);x<s.W;x+=1.2){c.beginPath();c.moveTo(...project(x,.01,z));c.lineTo(...project(x,.01,Math.min(z+.2,s.L)));c.strokeStyle='#5e503435';c.stroke();}}
 if(s.view==='bass'){const n=25,p={ms:modes(s,300),rt:rt60(s)};for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=(a+.5)*s.W/n,z=(b+.5)*s.L/n,col=colorBass(level(s,s.frequency,{x,z,y:s.ear.y},false,p)).getStyle();poly([[a*s.W/n,.03,b*s.L/n],[(a+1)*s.W/n,.03,b*s.L/n],[(a+1)*s.W/n,.03,(b+1)*s.L/n],[a*s.W/n,.03,(b+1)*s.L/n]],col,null)}}
 const list=[...itemTransforms(s)].sort((a,b)=>a.z-b.z);for(const p of list){const d=mountedDim(s,p.k,p.id),col=p.color||s.itemOverrides?.[p.id]?.color||(isDiffuser(p.k)||slottedSiteKeys.includes(p.k)?s.colors.diffuser:p.k==='trap'||isTube(p.k)?s.colors.trap:s.colors.panel);
 if(p.k==='trap'){const y=p.y+d.h/2,y0=p.y-d.h/2,ps=[[p.x,y,p.z],[p.x+d.w*p.sx,y,p.z],[p.x,y,p.z+d.d*p.sz]];if(!top){poly([ps[1],ps[2],[ps[2][0],y0,ps[2][2]],[ps[1][0],y0,ps[1][2]]],shade(col,.73))}poly(ps,shade(col,1.15),'#192325');}else if(isTube(p.k)){const pt=project(p.x+p.sx*d.w/2,p.y,p.z+p.sz*d.w/2);c.fillStyle=col;c.beginPath();c.ellipse(pt[0],pt[1],d.w*k/2,d.w*k/2*(top?1:.5),0,0,Math.PI*2);c.fill();}else if(p.k==='screen'){const cfg=screenGeometry(d,s.screenSections),co=Math.cos(p.rot),si=Math.sin(p.rot);for(const leaf of cfg.leaves)cube(p.x+co*leaf.x+si*leaf.z,p.y,p.z-si*leaf.x+co*leaf.z,d.w,d.h,d.d,col);}else if(p.ceiling){if(!top)cube(p.x,p.y,p.z,d.w,d.d,d.h,col)}else cube(p.x,p.y,p.z,Math.abs(p.rot)===Math.PI/2?d.d:d.w,d.h,Math.abs(p.rot)===Math.PI/2?d.w:d.d,col)}
 if(s.type==='cinema'&&s.projector?.enabled){const p=s.projector,fit=projectorFit(s,p);cube(p.x,p.y,p.z,.36,.14,.30,'#e2dfd8');if(p.showBeam&&fit.corners.length&&s.view==='room'){c.strokeStyle=fit.ok?'#68dab4':'#ffc06a';for(const corner of fit.corners){c.beginPath();c.moveTo(...project(p.x,p.y,p.z));c.lineTo(...project(corner.x,corner.y,corner.z));c.stroke();}}}
 if(s.soft&&s.floor!=='carpet'&&s.view!=='bass')poly([[s.W*.2,.016,s.L*.25],[s.W*.8,.016,s.L*.25],[s.W*.8,.016,s.L*.8],[s.W*.2,.016,s.L*.8]],'#647e7777');
 for(const item of furnitureLayout(s).placed){const b=furnitureBounds(item);cube(b.x,b.h/2,b.z,b.w,b.h,b.d,item.color||(['wardrobe','bookshelf','desk'].includes(item.kind)?'#9b7958':'#8a938c'));}
 for(const key of (s.type==='office'?[]:['Ls','Rs','sub','ear'])){if(key==='sub'&&s.system!=='2.1')continue;const p=s[key],isSeat=key==='ear';if(isSeat){cube(p.x,.40,p.z,s.seatType==='sofa'?1.5:.65,.20,.62,s.seatColor||'#5e716b');cube(p.x,.72,p.z+.22,s.seatType==='sofa'?1.5:.65,.55,.18,s.seatColor||'#71867e')}else{if(key!=='sub')cube(p.x,p.y/2,p.z,.06,p.y,.06,'#252e32');cube(p.x,key==='sub'?.23:p.y,p.z,key==='sub'?.4:.23,key==='sub'?.4:.35,.26,'#242a2d')}const pt=project(p.x,top?.1:(isSeat?.90:p.y+.22),p.z);c.fillStyle=isSeat?'#c2ff76':'#eaf4ed';c.font='bold 11px system-ui';c.fillText(isSeat?'Кресло':key==='sub'?'SUB':key==='Ls'?'L':'R',pt[0]+5,pt[1]-3)}
 if(s.view==='rays'){for(const key of raySources(s))for(const r of reflections(s,s[key]))if(r.valid&&(s.rayZone==='all'||r.zone===s.rayZone)){c.beginPath();c.moveTo(...project(s[key].x,s[key].y,s[key].z));c.lineTo(...project(r.point.x,r.point.y,r.point.z));c.lineTo(...project(s.ear.x,s.ear.y,s.ear.z));c.strokeStyle={side:'#4bddfb',front:'#ffb56a',rear:'#d69aff',vertical:'#b6f470'}[r.zone];c.lineWidth=2;c.setLineDash(key==='sub'?[6,4]:[]);c.stroke();c.setLineDash([]);}}
 if(seat){c.fillStyle='#c9d6d4';c.font='12px system-ui';c.fillText('Ракурс из кресла доступен при WebGL',15,h-42)}
 }

 viewAngles(){if(this.camMode==='seat'&&this.seatLook)return {yaw:Math.round(this.seatLook.yaw),pitch:Math.round(this.seatLook.pitch),distance:0,fov:this.seatLook.fov};const target=this.ctrl.target,delta=this.camera.position.clone().sub(target),r=delta.length();return {yaw:Math.round(Math.atan2(delta.x,delta.z)*180/Math.PI),pitch:Math.round(Math.asin(clamp(delta.y/Math.max(.001,r),-1,1))*180/Math.PI),distance:r};}
 setViewAngles({yaw=45,pitch=32,distance=null}={}){if(this.camMode!=='orbit')this.setCam('orbit');const r=distance||this.camera.position.distanceTo(this.ctrl.target),a=clamp(Number(yaw)||0,-180,180)*Math.PI/180,b=clamp(Number(pitch)||30,5,85)*Math.PI/180;this.camera.position.set(this.ctrl.target.x+r*Math.cos(b)*Math.sin(a),this.ctrl.target.y+r*Math.sin(b),this.ctrl.target.z+r*Math.cos(b)*Math.cos(a));this.camera.lookAt(this.ctrl.target);this.ctrl.update();this.draw();}
 async capture(width=1920,height=1080,format='png'){await this.waitForMap();const r=this.renderer,oldW=this.lastWidth||r.domElement.clientWidth||900,oldH=this.lastHeight||r.domElement.clientHeight||550,px=this.webgl?r.getPixelRatio():r.dpi,cam=this.camera,old={aspect:cam.aspect,left:cam.left,right:cam.right,top:cam.top,bottom:cam.bottom};width=clamp(+width||1920,480,2400);height=clamp(+height||1080,320,1600);try{this.capturing=true;this.renderer.quick=false;if(this.webgl)r.setPixelRatio(1);else r.dpi=1;r.setSize(width,height,false);if(cam.isPerspectiveCamera)cam.aspect=width/height;else{const bs=this.visualBounds||this.s,ar=width/height,scale=Math.max(bs.L*1.14,bs.W*1.14/ar);cam.left=-scale*ar/2;cam.right=scale*ar/2;cam.top=scale/2;cam.bottom=-scale/2;}cam.updateProjectionMatrix();this.draw();const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d');const grad=x.createLinearGradient(0,0,width,height);grad.addColorStop(0,'#1b2b30');grad.addColorStop(1,'#10181b');x.fillStyle=grad;x.fillRect(0,0,width,height);x.drawImage(r.domElement,0,0,width,height);return c.toDataURL(format==='jpeg'?'image/jpeg':'image/png',.84);}finally{this.capturing=false;Object.assign(cam,old);cam.updateProjectionMatrix();if(this.webgl)r.setPixelRatio(px);else r.dpi=px;r.setSize(oldW,oldH,false);this.lastWidth=oldW;this.lastHeight=oldH;this.draw();}}
 async waitForMap(){if(this.s?.view==='bass'&&this.currentMapKey!==mapKey(this.s)){this.requestMap(this.s);if(this.mapPendingPromise)await this.mapPendingPromise;}}
 image(){this.renderer.quick=false;this.draw();return this.renderer.domElement.toDataURL('image/png')}
}
