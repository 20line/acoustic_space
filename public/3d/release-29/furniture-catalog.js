// Original procedural design catalogue: archetypes, not photographs or branded products.
// All model dimensions are nominal metres and remain editable in the room.
const sofa=(id,name,w,d,h,color,seats,arm,back,base,material='fabric',extras={})=>({id,name,w,d,h,color,seats,arm,back,base,material,...extras});
const cabinet=(id,name,w,d,h,color,doors,front,base='plinth',material='wood',extras={})=>({id,name,w,d,h,color,doors,front,base,material,...extras});
const sofas=[
 sofa('classic','Классический трёхместный',2,.87,.85,'#8a938c',3,'block','split','short'),
 sofa('nordic','Скандинавский',2.08,.88,.85,'#c1b09b',3,'thin','split','taper'),
 sofa('tuxedo','Тукседо',2.21,.96,.78,'#53676c',3,'high','bench','plinth'),
 sofa('chester','Честерфилд',2.18,.95,.79,'#745044',2,'roll','tuft','short','leather'),
 sofa('loveseat','Компактный двухместный',1.45,.78,.82,'#8797a0',2,'block','split','short'),
 sofa('cloud','Облачный модульный',2.68,1.08,.78,'#c8bda9',3,'pillow','pillow','plinth'),
 sofa('midcentury','Мид-сенчури',2.1,.84,.83,'#75845d',3,'thin','tuft','taper'),
 sofa('lowline','Низкий лаунж',2.45,1.05,.68,'#b4a393',2,'wide','bench','plinth'),
 sofa('woodframe','Деревянный каркас',1.92,.76,.82,'#a8b0af',3,'wood','split','woodframe'),
 sofa('armless','Без подлокотников',1.8,.82,.77,'#ad8b7b',3,'none','split','metal'),
 sofa('daybed','Диван-кушетка',1.9,.8,.67,'#8d8278',2,'single','low','taper'),
 sofa('sleeper','Диван-кровать',2.02,.92,.89,'#a2a3a0',2,'block','pillow','skirt'),
 sofa('cinema','Диван-реклайнер',2.14,.99,1.06,'#484448',3,'pillow','recline','plinth','leather'),
 sofa('industrial','Лофт',2.00,.87,.84,'#735d51',2,'wood','bench','metal','leather'),
 sofa('retro','Ретро с высокими ножками',1.9,.78,.84,'#ac875b',2,'roll','tuft','taper'),
 sofa('rounded','Мягкие округлые формы',2.24,1.04,.78,'#ded1bb',2,'round','round','plinth','boucle'),
 sofa('sherpa','Букле',1.86,.92,.76,'#d7c8b5',2,'round','pillow','short','boucle'),
 sofa('lounge','Глубокая посадка',2.32,1.16,.85,'#6a7771',3,'wide','pillow','plinth'),
 sofa('formal','Английский силуэт',2.05,.91,.96,'#b2a399',3,'roll','high','skirt'),
 sofa('bench','Лаконичная скамья',1.74,.64,.70,'#687b80',1,'none','low','woodframe'),
 sofa('hotel','Гостиничный',2.00,.84,.86,'#958b82',2,'high','split','metal','velvet'),
 sofa('city','Городской компакт',1.63,.76,.78,'#41494b',2,'thin','bench','metal'),
 sofa('section','Четырёхместный',2.85,.99,.90,'#a68c71',4,'block','split','short'),
 sofa('softcube','Мягкие модули',2.55,1.03,.82,'#84768a',3,'pillow','tuft','plinth','velvet')
];
const cornerSofas=[
 sofa('corner-classic','Угловой классический',2.55,1.65,.92,'#8a938c',3,'block','split','short','fabric',{chaise:'right'}),
 sofa('corner-left','Левый угол',2.6,1.7,.87,'#b4a393',3,'thin','split','taper','fabric',{chaise:'left'}),
 sofa('corner-cloud','Угловые мягкие модули',3,1.9,.78,'#c8bda9',4,'pillow','pillow','plinth','fabric',{chaise:'right'}),
 sofa('corner-low','Угловой лаунж',2.8,1.9,.68,'#727f79',3,'wide','bench','plinth','fabric',{chaise:'left'}),
 sofa('corner-leather','Кожаный угловой',2.7,1.8,.86,'#745044',3,'block','tuft','short','leather',{chaise:'right'}),
 sofa('corner-nordic','Скандинавский угол',2.45,1.63,.86,'#b8b2a5',3,'thin','split','taper','fabric',{chaise:'left'}),
 sofa('corner-recline','Угол с высокой спинкой',3.08,1.92,1.08,'#484448',4,'pillow','recline','plinth','leather',{chaise:'right'}),
 sofa('corner-compact','Компактный угол',2.1,1.46,.82,'#8797a0',2,'thin','bench','metal','fabric',{chaise:'left'})
];
const wardrobes=[
 cabinet('basic','Двустворчатый классический',1.55,.60,2.08,'#9b7958',2,'plain'),
 cabinet('single','Пенал одностворчатый',.63,.53,2.03,'#a5a397',1,'plain'),
 cabinet('triple','Трёхстворчатый',1.78,.61,2.1,'#a18c73',3,'plain'),
 cabinet('four','Четырёхстворчатый',2.4,.62,2.18,'#b2a393',4,'plain'),
 cabinet('slide2','Шкаф-купе на две двери',1.82,.67,2.25,'#b7b8b0',2,'slide'),
 cabinet('slide3','Шкаф-купе на три двери',2.56,.69,2.30,'#706c67',3,'slide'),
 cabinet('mirror','Зеркальный купе',2.05,.67,2.28,'#b9b4a7',2,'mirror','plinth','wood',{mirror:1}),
 cabinet('mirrorTall','С зеркалом во весь рост',1.7,.60,2.22,'#847766',3,'mirror','plinth','wood',{mirror:1}),
 cabinet('shaker','Филенчатые фасады',1.64,.58,2.06,'#d0c7b5',2,'shaker','feet'),
 cabinet('classicCrown','Классика с карнизом',1.85,.63,2.30,'#9a7351',3,'shaker','crown'),
 cabinet('drawers','Шкаф с двумя ящиками',1.45,.58,2.05,'#ad9270',2,'drawers','feet','wood',{drawers:2}),
 cabinet('drawerBank','Комбинация с комодом',2.02,.58,2.15,'#8d9b8b',3,'drawers','plinth','matte',{drawers:3}),
 cabinet('openSide','Шкаф с открытыми полками',1.91,.56,2.13,'#9b836b',3,'open','plinth','wood',{open:2}),
 cabinet('niche','Шкаф с центральной нишей',2.28,.6,2.20,'#b2a494',3,'open','feet','wood',{open:1}),
 cabinet('louver','Жалюзийные двери',1.48,.55,2.02,'#c2af93',2,'louver','feet'),
 cabinet('slat','Реечный фасад',1.9,.62,2.22,'#725845',3,'slat'),
 cabinet('rattan','Ротанговые вставки',1.62,.55,2.1,'#aa8d69',2,'rattan','feet'),
 cabinet('minimal','Белый минималистичный',1.8,.59,2.2,'#d5d4cb',3,'handleless','plinth','matte'),
 cabinet('graphite','Графит без ручек',2.15,.62,2.24,'#434a48',3,'handleless','plinth','matte'),
 cabinet('loft','Лофт на металлических ножках',1.55,.57,1.99,'#75614d',2,'plain','metal'),
 cabinet('low','Низкий гардероб',1.35,.54,1.55,'#8a938c',2,'shaker','feet','matte'),
 cabinet('high','Высокий гардероб',1.48,.62,2.55,'#c2b9a5',2,'upper'),
 cabinet('upper3','С антресолью',2.15,.62,2.48,'#a68e75',3,'upper','plinth'),
 cabinet('twoTone','Двухцветные фасады',1.96,.61,2.15,'#596762',4,'twoTone','feet','matte')
];
// Compact chair, gaming/office chair and small table options share the same
// editable geometry as their categorical absorption profiles.
const chairs=[
 {id:'dining',name:'Обеденный стул',w:.48,d:.54,h:.88,color:'#8a938c',material:'fabric',style:'legs'},
 {id:'molded',name:'Литой стул',w:.49,d:.52,h:.82,color:'#d0c7b5',material:'matte',style:'molded'},
 {id:'office',name:'Офисное кресло',w:.64,d:.66,h:1.04,color:'#41494b',material:'fabric',style:'office'},
 {id:'gaming',name:'Игровое кресло',w:.69,d:.70,h:1.27,color:'#433f44',material:'leather',style:'gaming'},
 {id:'mesh',name:'Эргономичное кресло',w:.63,d:.64,h:1.17,color:'#53676c',material:'fabric',style:'mesh'},
 {id:'lounge-chair',name:'Мягкое кресло',w:.80,d:.82,h:.95,color:'#ad7056',material:'fabric',style:'lounge'},
 {id:'stool',name:'Табурет',w:.41,d:.41,h:.49,color:'#ad9270',material:'wood',style:'stool'}
];
const desks=[
 {id:'writing',name:'Письменный стол',w:1.25,d:.65,h:.75,color:'#9b7958',material:'wood',style:'table'},
 {id:'metal-desk',name:'Стол с металлическими опорами',w:1.4,d:.70,h:.75,color:'#a5a397',material:'wood',style:'metal'},
 {id:'side',name:'Приставной столик',w:.48,d:.45,h:.50,color:'#ad9270',material:'wood',style:'table'},
 {id:'bedside',name:'Прикроватная тумба',w:.48,d:.43,h:.57,color:'#c9bea6',material:'wood',style:'drawer'},
 {id:'floating',name:'Компактная тумбочка',w:.55,d:.43,h:.48,color:'#a5a397',material:'matte',style:'drawer'},
 {id:'coffee',name:'Журнальный столик',w:.85,d:.48,h:.44,color:'#8b684b',material:'wood',style:'metal'},
 {id:'cabinet-low',name:'Низкая тумба',w:1.0,d:.46,h:.69,color:'#434a48',material:'wood',style:'drawer'}
];
export const FURNITURE_MODELS=Object.freeze({sofa:Object.freeze(sofas),cornerSofa:Object.freeze(cornerSofas),wardrobe:Object.freeze(wardrobes),chair:Object.freeze(chairs),desk:Object.freeze(desks)});
const color=(name,value)=>Object.freeze({name,value});
const fabricColors=[color('Молочный','#e5ddcb'),color('Бежевый','#c1b09b'),color('Тауп','#ac9b8c'),color('Серый','#939a96'),color('Графит','#41494b'),color('Оливковый','#75845d'),color('Изумрудный','#37695d'),color('Морской','#53676c'),color('Терракота','#ad7056'),color('Бордовый','#844956'),color('Пыльно-розовый','#c19897'),color('Шоколад','#745044')];
const woodColors=[color('Белый','#dedbd0'),color('Светлый дуб','#b99b78'),color('Ясень','#c9bea6'),color('Бук','#ad9270'),color('Орех','#8b684b'),color('Венге','#483c33'),color('Серо-бежевый','#a5a397'),color('Графит','#434a48'),color('Зелёный','#62746b'),color('Синий','#4e6370'),color('Терракота','#a16b59'),color('Чёрный','#292e2d')];
export const FURNITURE_COLORS=Object.freeze({sofa:fabricColors,cornerSofa:fabricColors,chair:fabricColors,wardrobe:woodColors,bookshelf:woodColors,desk:woodColors,bed:fabricColors});
export const FURNITURE_PLACEMENTS=Object.freeze([{id:'auto',name:'Автоматически'},{id:'left',name:'У левой стены'},{id:'right',name:'У правой стены'},{id:'front',name:'У передней стены'},{id:'rear',name:'У задней стены'},{id:'free',name:'Свободное положение'}]);
export const furnitureVariants=kind=>FURNITURE_MODELS[kind]||[];
export const furnitureVariant=(kind,id)=>furnitureVariants(kind).find(p=>p.id===id)||furnitureVariants(kind)[0]||null;
const defaults={bookshelf:'#9b7958',bed:'#81928e',chair:'#8a938c',desk:'#9b7958'};
export const validFurnitureColor=v=>typeof v==='string'&&/^#[a-fA-F0-9]{6}$/.test(v);
export const furnitureColor=(kind,id,value)=>validFurnitureColor(value)?value.toLowerCase():furnitureVariant(kind,id)?.color||defaults[kind]||'#8a938c';
const cl=(x,a,b)=>Math.max(a,Math.min(b,x));
export function tone(hex,mul=1,add=0){const n=parseInt(validFurnitureColor(hex)?hex.slice(1):'8a938c',16);return '#'+[n>>16&255,n>>8&255,n&255].map(v=>Math.round(cl(v*mul+add,0,255)).toString(16).padStart(2,'0')).join('');}
// Parts shared by the SVG thumbnails and the lightweight 3D renderer.
export function furnitureParts(item){
 const model=furnitureVariant(item.kind,item.variant);if(!model)return [];
 const {w,d,h,kind}=item,base=furnitureColor(kind,model.id,item.color),parts=[];
 const add=(W,H,D,x,y,z,color=base,material=model.material,radius=0)=>{if(W>.001&&H>.001&&D>.001)parts.push({w:W,h:H,d:D,x,y,z,color,material,radius});};
 if(kind==='chair'){
  const st=model.style,pad=tone(base,1.08,7),dark='#414847',seat=h*(st==='stool'?.82:st==='gaming'?.40:.48),sw=w*.79,sd=d*.76;
  add(sw,h*.095,sd,0,seat,0,base,model.material,.015);
  if(st!=='stool'){
   const bh=h-seat-.05;
   add(w*(st==='gaming'?.64:.80),bh*.97,d*(st==='mesh'?.065:.125),0,seat+bh/2,-d*.34,base,model.material,.018);
   if(st==='gaming'){for(const q of [-1,1])add(w*.14,bh*.65,d*.16,q*w*.34,seat+bh*.47,-d*.31,pad,model.material,.018);add(w*.36,bh*.14,d*.17,0,h*.84,-d*.27,pad,model.material,.025);}
  }
  if(['office','gaming','mesh'].includes(st)){
   add(w*.075,seat*.8,d*.075,0,seat*.41,0,dark,'metal');
   add(w*.91,.035,d*.08,0,.065,0,dark,'metal');add(w*.08,.035,d*.86,0,.065,0,dark,'metal');
   for(const [x,z] of [[-.43,0],[.43,0],[0,-.39],[0,.39]])add(.06,.055,.05,w*x,.027,d*z,'#242927','metal',.008);
   for(const q of [-1,1]){add(.045,h*.20,.05,q*w*.425,seat+h*.12,0,dark,'metal');add(w*.15,.045,d*.40,q*w*.425,seat+h*.22,0,dark,'matte',.008);}
  }else if(st==='lounge'){
   for(const q of [-1,1])add(w*.14,h*.27,d*.77,q*w*.43,seat+h*.13,0,base,model.material,.02);
   for(const x of [-1,1])for(const z of [-1,1])add(w*.06,seat*.8,d*.07,x*w*.35,seat*.4,z*d*.30,'#8e7254','wood');
  }else for(const x of [-1,1])for(const z of [-1,1])add(w*.07,seat*.9,d*.07,x*w*.34,seat*.45,z*d*.30,tone(base,.70),'wood');
  return parts;
 }
 if(kind==='desk'){
  const st=model.style,t=h*.075,m=st==='metal'?'metal':'wood',frame=st==='metal'?'#454b48':tone(base,.70);
  add(w,t,d,0,h-t/2,0,base,model.material,.005);
  if(st==='drawer'){
   add(w*.91,h*.80,d*.90,0,h*.48,-d*.015,base,model.material,.006);
   const count=w>.75?3:2;
   for(let i=0;i<count;i++){const dh=h*.67/count,yy=h*.14+(i+.5)*dh;add(w*.86,dh*.93,d*.085,0,yy,d*.455,tone(base,1.06,5),model.material,.004);add(w*.22,.012,.02,0,yy,d*.49,'#555b55','metal',.002);}
   add(w*.83,h*.08,d*.83,0,h*.04,0,frame,'wood');
  }else{for(const x of [-1,1])for(const z of [-1,1])add(w*.045,h-t,d*.065,x*w*.44,(h-t)/2,z*d*.40,frame,m,.003);}
  return parts;
 }
 if(kind==='wardrobe'){
  const t=Math.min(.028,w*.023,h*.026,d*.055),leg=model.base==='feet'?h*.065:model.base==='metal'?h*.095:model.base==='crown'?h*.025:h*.035;
  const top=model.base==='crown'?h*.055:t,cabH=h-leg-top;
  const inner=tone(base,.7),face=base,metal='#606461';
  if(model.front==='open'){
   add(w,cabH,t,0,leg+cabH/2,-d/2+t/2,inner,model.material);
   for(const q of [-1,1])add(t,cabH,d,q*(w/2-t/2),leg+cabH/2,0,face,model.material);
   for(let j=1;j<model.doors;j++)add(t,cabH,d-t,-w/2+w*j/model.doors,leg+cabH/2,-t/2,face,model.material);
  }else add(w,cabH,d-t,0,leg+cabH/2,-t/2,inner,model.material);
  add(w,top,d,0,h-top/2,0,face,model.material);
  if(model.base==='feet'||model.base==='metal'){for(const sx of [-1,1])for(const sz of [-1,1])add(w*.043,leg,d*.12,sx*w*.415,leg/2,sz*d*.36,model.base==='metal'?'#464d4c':inner,model.base==='metal'?'metal':'wood');}
  else add(w*.93,leg,d*.93,0,leg/2,0,inner,model.material);
  const N=model.doors,bay=w/N,gap=Math.max(.006,t*.25),fD=t*.78,frontZ=d/2-fD/2,faceH=cabH-gap*2,faceY=leg+cabH/2;
  for(let i=0;i<N;i++){const xx=-w/2+(i+.5)*bay,isOpen=model.front==='open'&&i===model.open;
   if(isOpen){for(let j=0;j<4;j++){const y=leg+cabH*(j+.22)/4;add(bay-t,t,d-t*2,xx,y,-t/2,face,model.material);if(j<3)add(bay*.44,cabH*.10,d*.44,xx-bay*.14,y+t/2+cabH*.05,d*.06,tone(base,1.14,18),'matte');}continue;}
   const drawH=model.front==='drawers'?cabH*.27:0,upperH=model.front==='upper'?cabH*.22:0;
   const fh=faceH-drawH-upperH,fy=faceY+(drawH-upperH)/2;
   let c=model.front==='twoTone'&&i%2?tone(base,1.14,50):face;
   const isMirror=model.front==='mirror'&&i===model.mirror;
   add(bay-gap,fh,fD,xx,fy,frontZ,c,model.material,.003);
   if(isMirror)add(bay*.81,fh*.92,t*.32,xx,fy,d/2+.002,'#a8c0c5','mirror');
   if(['shaker','rattan'].includes(model.front)){const rail=Math.min(bay*.13,fh*.09),inC=model.front==='rattan'?tone(base,1.13,18):tone(base,.85);
    add(bay-gap-2*rail,fh-2*rail,t*.36,xx,fy,d/2+.0015,inC,model.front==='rattan'?'fabric':model.material);
    if(model.front==='rattan')for(let j=1;j<=7;j++)add(bay*.65,.004,t*.2,xx,fy+(j-4)*fh*.09,d/2+.009,tone(inC,.73),'matte');
   }
   if(model.front==='louver'||model.front==='slat'){const n=model.front==='louver'?10:6;for(let j=0;j<n;j++){if(model.front==='louver')add(bay*.85,fh*.032,t*.35,xx,fy-fh*.38+(j+.5)*fh*.76/n,d/2+.0015,tone(c,.73),model.material);else add(bay*.027,fh*.95,t*.35,xx-bay*.43+(j+.5)*bay*.86/n,fy,d/2+.0015,tone(c,.68),model.material);}}
   if(model.front!=='handleless'){const sliding=['slide','mirror'].includes(model.front),hx=xx+(sliding?bay*.37:(i%2===0?bay*.39:-bay*.39)),hy=fy-.07*fh;
    add(Math.min(.024,bay*.036),fh*(sliding?.22:.105),.014,hx,hy,d/2+.006,metal,'metal',.003);
   }
   if(drawH){const dn=model.drawers||2;for(let j=0;j<dn;j++){const dh=drawH/dn,yy=leg+(j+.5)*dh;add(bay-gap,dh-gap,fD,xx,yy,frontZ,c,model.material);add(bay*.21,.014,.014,xx,yy,d/2+.006,metal,'metal');}}
   if(upperH){add(bay-gap,upperH-gap,fD,xx,h-top-upperH/2,frontZ,c,model.material);add(bay*.18,.014,.014,xx,h-top-upperH*.72,d/2+.006,metal,'metal');}
  }
  if(['slide','mirror'].includes(model.front)){for(const y of [leg+t/2,h-top-t/2])add(w,t,t*.6,0,y,d/2-t*.3,metal,'metal');}
  return parts;
 }
 // Sofa front +Z, back -Z; dimensions are real footprint, color changes do not
 // change acoustics. Corner model uses the corresponding chaise on either end.
 const corner=kind==='cornerSofa',run=corner?d*.54:d,backZ=-d/2,midZ=backZ+run/2;
 const fabric=model.material,cloth=base,cush=tone(base,1.045,6),edge=tone(base,.89),wood='#9b7958',metal='#48504f';
 const legFrac={short:.085,taper:.18,metal:.14,plinth:.03,skirt:.015,woodframe:.16}[model.base]??.08;
 const legH=h*legFrac,baseH=h*(model.base==='skirt'?.40:.29),seatH=h*(model.back==='low'?.19:.14),seatY=legH+baseH+seatH/2;
 const armW=w*({none:0,thin:.062,wood:.050,block:.085,wide:.115,high:.093,roll:.115,pillow:.117,round:.102,single:.09}[model.arm]??.08);
 const aCount=model.arm==='none'?0:model.arm==='single'?1:2,usable=w-armW*aCount;
 const roundness=model.arm==='round'||model.back==='round'?.075:model.arm==='roll'||model.arm==='pillow'?.05:.018;
 const r=Math.min(roundness,w/12,h/9,run/9);
 add(w*.986,baseH,run*.96,0,legH+baseH/2,midZ,cloth,fabric,r);
 if(model.base==='woodframe')add(w,legH*.29,run*.99,0,legH*.87,midZ,wood,'wood',.007);
 if(legH>.055){for(const sx of [-1,1])for(const sz of [-1,1])add(w*(model.base==='metal'?.017:.035),legH,run*.065,sx*w*.42,legH/2,midZ+sz*run*.40,model.base==='metal'?metal:wood,model.base==='metal'?'metal':'wood',.004);}
 else if(model.base==='plinth')add(w*.87,Math.max(.009,legH),run*.87,0,legH/2,midZ,edge,'matte');
 const bH=h-(legH+baseH)*.93,bD=run*(model.back==='pillow'?.24:model.back==='recline'?.28:.17),seats=Math.min(model.seats,4);
 const leftBound=-w/2+(aCount===2?armW:0),xxCenter=leftBound+usable/2;
 add(w*.97,bH,bD,0,h-bH/2,backZ+bD/2,cloth,fabric,r);
 for(let i=0;i<seats;i++){const cw=usable/seats*.97,xx=leftBound+(i+.5)*usable/seats;
  add(cw,seatH,run*.69,xx,seatY,midZ+run*.08,cush,fabric,r);
  if(model.back!=='bench'&&model.back!=='low'){
   const ph=bH*(model.back==='recline'?.75:model.back==='high'?.82:.70);
   add(cw,ph,bD*.72,xx,h-ph/2-.025,backZ+bD*.95,cush,fabric,r);
   if(model.back==='recline')add(cw*.94,ph*.25,bD*.53,xx,h-ph*.15,backZ+bD*1.10,edge,fabric,r);
  }
 }
 if(model.back==='bench'||model.back==='low')add(usable*.97,bH*.64,bD*.66,xxCenter,h-bH*.38,backZ+bD*.94,cush,fabric,r);
 if(model.back==='tuft'){for(let i=0;i<Math.min(7,seats*2+1);i++){const xx=leftBound+(i+.5)*usable/Math.min(7,seats*2+1);for(let j=0;j<2;j++)add(.012,.012,.008,xx,h-bH*(.25+j*.28),backZ+bD*1.33,edge,fabric,.003);}}
 if(aCount){for(const side of (aCount===1?[1]:[-1,1])){const ax=side*(w/2-armW/2),high=model.arm==='high'?.97:model.arm==='round'?.80:model.arm==='pillow'?.73:model.arm==='wood'?.73:.69;
   if(model.arm==='wood'){add(armW,h*.36,.035,ax,seatY,midZ+run*.36,wood,'wood');add(armW,.06,run*.86,ax,h*high,midZ,wood,'wood',.012);}
   else{const armH=h*high-legH;add(armW*.98,Math.max(.03,armH),run*.95,ax,legH+armH/2,midZ,cloth,fabric,model.arm==='roll'?Math.min(armW*.42,h*.13):r);}
  }}
 if(corner){const side=model.chaise==='left'?-1:1,exW=w*.35,exD=d-run,xx=side*(w/2-exW/2);
  add(exW,baseH,exD,xx,legH+baseH/2,backZ+run+exD/2,cloth,fabric,r);
  add(exW*.94,seatH,exD*.98,xx,seatY,backZ+run+exD/2,cush,fabric,r);
  if(legH>.055)add(exW*.08,legH,exD*.10,xx,legH/2,d/2-exD*.12,wood,'wood',.004);
 }
 return parts;
}
// Isometric product illustration from the actual catalogue geometry. SVG markup
// is generated exclusively from validated numbers and hex colors; cache by SKU/color.
const thumbCache=new Map(),genericDefaults={bookshelf:{w:1.15,d:.32,h:1.82},bed:{w:1.60,d:2.05,h:.78},chair:{w:.48,d:.54,h:.88},desk:{w:1.25,d:.65,h:.75}};
function genericParts(kind,m,color){
 const{w,d,h}=m,a=[],add=(W,H,D,x,y,z,c=color)=>a.push({w:W,h:H,d:D,x,y,z,color:c,radius:0}),wood=tone(color,.72);
 if(kind==='bookshelf'){
  add(w,h,d*.08,0,h/2,-d*.46,wood);for(const q of [-1,1])add(w*.04,h,d,q*w*.48,h/2,0);
  for(let j=0;j<=4;j++){const y=h*.018+(h*.964)*j/4;add(w,h*.026,d,0,y,0);if(j<4)for(let i=0;i<4;i++){const bh=h*(.13+((i*3+j)%4)*.012);add(w*.20,bh,d*.72,-w*.31+i*w*.205,y+h*.016+bh/2,d*.04,['#88785e','#75696b','#53666c','#a6a18b'][(i+j)%4]);}}
 }else if(kind==='bed'){
  add(w*.98,h*.26,d*.98,0,h*.15,0,wood);add(w*.96,h*.24,d*.91,0,h*.40,d*.015,'#e4dfd1');add(w*.96,h*.07,d*.64,0,h*.55,d*.15,color);add(w,h*.93,d*.023,0,h*.47,-d*.48,wood);for(const q of [-1,1])add(w*.39,h*.13,d*.19,q*w*.225,h*.59,-d*.29,'#e4dfd1');
 }else if(kind==='chair'){
  add(w*.93,h*.09,d*.86,0,h*.51,0);add(w*.9,h*.36,d*.06,0,h*.8,-d*.40,wood);for(const x of [-1,1])for(const z of [-1,1])add(w*.07,h*.48,d*.07,x*w*.4,h*.24,z*d*.37,wood);
 }else{
  add(w,h*.075,d,0,h*.9625,0);for(const x of [-1,1])for(const z of [-1,1])add(w*.04,h*.925,d*.065,x*w*.44,h*.4625,z*d*.4,wood);add(w*.85,h*.12,d*.04,0,h*.81,-d*.4,wood);
 }
 return a;
}
export function furnitureThumbnail(kind,id,value){
 const m=furnitureVariant(kind,id)||(genericDefaults[kind]?{id:'generic',...genericDefaults[kind]}:null);if(!m)return '';
 const color=furnitureColor(kind,m.id,value),key=kind+'|'+m.id+'|'+color;
 if(thumbCache.has(key))return thumbCache.get(key);
 const parts=m.id==='generic'?genericParts(kind,m,color):furnitureParts({...m,kind,variant:m.id,color});
 const project=(x,y,z)=>[x*.87-z*.49,x*.25+z*.43-y*.91];
 const faces=[],pts=[];
 for(const p of parts){
  const a=p.x-p.w/2,b=p.x+p.w/2,t=p.y+p.h/2,l=p.y-p.h/2,u=p.z-p.d/2,v=p.z+p.d/2;
  const sides=[{q:[[a,l,v],[b,l,v],[b,t,v],[a,t,v]],tone:.87},{q:[[b,l,u],[b,l,v],[b,t,v],[b,t,u]],tone:.69},{q:[[a,t,u],[b,t,u],[b,t,v],[a,t,v]],tone:1.04}];
  for(const f of sides){const q=f.q.map(p=>project(...p));pts.push(...q);const depth=f.q.reduce((s,[x,y,z])=>s+x*.49+y*.42+z*.87,0)/4;faces.push({q,depth,c:tone(p.color,f.tone,4),radius:p.radius});}
 }
 if(!pts.length)return '';
 const lo=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1]))],hi=[Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))],scale=Math.min(210/(hi[0]-lo[0]),127/(hi[1]-lo[1]));
 const px=x=>((x-(lo[0]+hi[0])/2)*scale+120).toFixed(1),py=y=>((y-hi[1])*scale+145).toFixed(1);
 faces.sort((a,b)=>a.depth-b.depth);
 const polygons=faces.map(f=>'<polygon points="'+f.q.map(([x,y])=>px(x)+','+py(y)).join(' ')+'" fill="'+f.c+'" stroke="'+tone(f.c,.87)+'" stroke-width="'+(f.radius>.03?.7:.35)+'" stroke-linejoin="round"/>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="240" height="164" viewBox="0 0 240 164"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#f8f6f1"/><stop offset="1" stop-color="#dfdcd4"/></linearGradient><radialGradient id="sh"><stop stop-color="#50463b" stop-opacity=".24"/><stop offset="1" stop-color="#50463b" stop-opacity="0"/></radialGradient></defs><rect width="240" height="164" rx="8" fill="url(#bg)"/><ellipse cx="120" cy="145" rx="106" ry="15" fill="url(#sh)"/>'+polygons+'</svg>';
 const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);thumbCache.set(key,uri);if(thumbCache.size>180)thumbCache.delete(thumbCache.keys().next().value);return uri;
}
