/*
 * Visual references only, never acoustical input. Original schematic artwork
 * uses recognisable design cues from maker's catalogue/product pages. Chosen
 * finish represents one available-looking example, not a SKU colour promise.
 * No photos, brand logos or textures fetched at runtime.
 */
const base={id:'generic',cabinet:'#303538',top:'#50595d',side:'#25292c',face:'#22272a',cone:'#606b70',coneDark:'#30383b',rim:'#777e80',dust:'#22292b',tweeter:'dome',conePattern:'smooth',port:'none',bevel:.025,roughness:.72,wood:false,accent:'#a8b1b1'};
const families={
 Genelec:{cabinet:'#4d5153',top:'#686d70',side:'#383d40',face:'#4d5153',cone:'#444a4d',coneDark:'#272c2e',rim:'#232728',tweeter:'deep-waveguide',conePattern:'smooth',bevel:.11,roughness:.82,accent:'#9aba75',source:'https://www.genelec.com/8030c'},
 Yamaha:{cabinet:'#202224',side:'#17191b',top:'#393c3e',face:'#202224',cone:'#f0f0e9',coneDark:'#c4c9c7',dust:'#e6e8e4',rim:'#35393b',tweeter:'dome',conePattern:'paper',bevel:.008,roughness:.87,accent:'#d7d9d4',source:'https://usa.yamaha.com/audio/music-audio-production/explore/hs-series-story/'},
 'ADAM Audio':{cabinet:'#242528',top:'#494b4e',side:'#1d1f20',face:'#272a2d',cone:'#4d5154',coneDark:'#303438',dust:'#1b1f21',rim:'#111517',tweeter:'ribbon',conePattern:'fiber',bevel:.035,roughness:.7,accent:'#d9ba59',source:'https://www.adam-audio.com/en/t-series/'},
 KRK:{cabinet:'#202426',top:'#484c4e',side:'#171a1c',face:'#292d2f',cone:'#e8bf42',coneDark:'#a77e20',dust:'#d9a931',rim:'#16191a',tweeter:'waveguide',conePattern:'fiber',port:'slot',bevel:.070,roughness:.58,accent:'#ddb83f',source:'https://www.krkmusic.com/products/rokit-5-generation-five-powered-studio-monitor'},
 JBL:{cabinet:'#1f2224',side:'#242628',top:'#4a4b4c',face:'#1a1c1e',cone:'#4b4a49',coneDark:'#232527',dust:'#27292a',rim:'#36393c',tweeter:'flare',conePattern:'paper',bevel:.018,roughness:.44,accent:'#b4b2ae',source:'https://jblpro.com/en-US/site_elements/305p-mkii-sell-sheet#page=1'},
 'Kali Audio':{cabinet:'#323438',side:'#282b2e',top:'#4a4b50',face:'#2a2e31',cone:'#6d7072',coneDark:'#343a3b',rim:'#222728',tweeter:'oval-waveguide',conePattern:'paper',port:'slot',bevel:.032,accent:'#989ea0'},
 Focal:{cabinet:'#34383b',side:'#282b2c',top:'#505457',face:'#272b2e',cone:'#5a6364',coneDark:'#343e41',rim:'#33393a',tweeter:'inverted',conePattern:'fiber',port:'slot',bevel:.045,accent:'#b2b9b9',source:'https://www.focal.com/products/alpha-twin-evo'},
 PMC:{cabinet:'#252a2d',top:'#505357',side:'#171d20',face:'#252729',cone:'#494c4d',coneDark:'#242829',rim:'#61666a',dust:'#222628',tweeter:'dome',conePattern:'paper',port:'slot',bevel:.025,roughness:.82,accent:'#b5b8bc',source:'https://pmc-speakers.com/studio/pmc-6/'},
 'Dutch & Dutch':{cabinet:'#a98a60',top:'#b69a73',side:'#91724d',face:'#24282a',cone:'#393d3f',coneDark:'#1c2022',rim:'#323638',tweeter:'deep-waveguide',conePattern:'paper',port:'none',bevel:.085,wood:true,roughness:.68,accent:'#a8a09a',source:'https://dutchdutch.com/pages/8c'},
 'Wilson Audio':{cabinet:'#712529',top:'#ad4c4e',side:'#542124',face:'#26292b',cone:'#514d4d',coneDark:'#232329',rim:'#8b8b91',tweeter:'dome',conePattern:'paper',port:'none',bevel:.045,roughness:.26,accent:'#b8b0ad',source:'https://www.wilsonaudio.com/products/sabrina/sabrinax'},
 Dynaudio:{cabinet:'#e0e0de',side:'#a5a9a7',top:'#f2f1e9',face:'#282c2e',cone:'#454b4d',coneDark:'#2e3133',rim:'#222728',tweeter:'dome',conePattern:'smooth',bevel:.013,accent:'#a7a9a3'},
 Neumann:{cabinet:'#4c4f50',side:'#393c3d',top:'#606465',face:'#45494a',cone:'#333b3d',coneDark:'#232a2c',dust:'#292f30',rim:'#1d2425',tweeter:'oval-waveguide',conePattern:'smooth',port:'double',bevel:.037,accent:'#939c9e'},
 Mackie:{cabinet:'#252729',top:'#434648',side:'#1d2022',face:'#303436',cone:'#5a5d5e',coneDark:'#303537',dust:'#2d3334',rim:'#272d2e',tweeter:'oval-waveguide',conePattern:'smooth',bevel:.025,roughness:.80,accent:'#8ebd54',source:'https://mackie.com/en/products/studio-monitoring/mr-series/MR524.html'},
 PreSonus:{cabinet:'#262b30',side:'#202328',top:'#454c54',face:'#21262a',cone:'#38576d',coneDark:'#263d4d',dust:'#213039',rim:'#182126',tweeter:'oval-waveguide',conePattern:'fiber',port:'slot',bevel:.030,roughness:.67},
 KEF:{cabinet:'#343838',top:'#595f5e',side:'#292f30',face:'#343838',cone:'#969b97',coneDark:'#4c5654',dust:'#b2b7ae',rim:'#222727',tweeter:'coax',conePattern:'radial',bevel:.014,roughness:.66,accent:'#a7b5af',source:'https://uk.kef.com/products/ls50-meta'},
 'Bowers & Wilkins':{cabinet:'#454648',side:'#333537',top:'#6c7173',face:'#262a2b',cone:'#c2c6c5',coneDark:'#7c888a',dust:'#454c4e',rim:'#5c6264',tweeter:'metal-dome',conePattern:'fiber',bevel:.012,roughness:.55,accent:'#c9cecf'},
 DALI:{cabinet:'#76543b',side:'#523923',top:'#946c4c',face:'#252729',cone:'#845144',coneDark:'#4e2f26',rim:'#2c2420',tweeter:'dome',conePattern:'fiber',bevel:.011,wood:true,roughness:.61},
 'Monitor Audio':{cabinet:'#4d5051',top:'#727879',side:'#353a3c',face:'#383d3d',cone:'#b9b9b0',coneDark:'#666f6e',dust:'#858e8b',rim:'#636866',tweeter:'metal-dome',conePattern:'metal',bevel:.026,accent:'#ceb97a'},
 'Polk Audio':{cabinet:'#4e4033',side:'#3b3028',top:'#77614e',face:'#303333',cone:'#899490',coneDark:'#4c5956',dust:'#333c3b',rim:'#282d2c',tweeter:'metal-dome',conePattern:'smooth',bevel:.050,wood:true},
 'Q Acoustics':{cabinet:'#e3ddd1',top:'#f6f1e5',side:'#c6beae',face:'#ede6d9',cone:'#444746',coneDark:'#2c3231',rim:'#777a73',tweeter:'dome',conePattern:'paper',bevel:.11,accent:'#9faaa3'},
 ELAC:{cabinet:'#222628',top:'#454b4c',side:'#171d1f',face:'#292e30',cone:'#474c50',coneDark:'#272e30',rim:'#373c3f',tweeter:'metal-dome',conePattern:'fiber',port:'none',bevel:.008,roughness:.8,accent:'#b8bdbd'},
 Wharfedale:{cabinet:'#8a6746',top:'#a4825f',side:'#66492e',face:'#262d2c',cone:'#797e73',coneDark:'#494c44',rim:'#555b55',tweeter:'dome',conePattern:'fiber',bevel:.018,wood:true},
 Klipsch:{cabinet:'#292625',top:'#48413e',side:'#211f1d',face:'#292929',cone:'#bd8254',coneDark:'#734322',dust:'#d5a176',rim:'#393433',tweeter:'horn',conePattern:'metal',bevel:.010,roughness:.61,accent:'#be8256',source:'https://assets.klipsch.com/product-specsheets/RP-600M-II_Spec-Sheet_v02.pdf#page=1'}
};
export function speakerLook(row=null){
 if(!row)return base;
 const id=String(row.id||''),brand=row.brand||'',p={...base,...(families[brand]||{}),id:brand||'generic',source:families[brand]?.source||row.source||null};
 if(id.startsWith('adam-a'))Object.assign(p,{id:'ADAM A series',face:'#262a2d',bevel:.055,tweeter:'ribbon'});
 if(id==='focal-solo6'||id==='focal-trio6')Object.assign(p,{id:'Focal ST6',cabinet:'#664335',top:'#8c5a45',side:'#713c33',face:'#20262a',cone:'#a7a5a0',coneDark:'#5d5c59',rim:'#4d5153',dust:'#727371',wood:true,port:'slot',bevel:.025,source:row.source});
 if(id.startsWith('focal-theva'))Object.assign(p,{id:'Focal Theva',cabinet:'#74563f',top:'#8d7059',side:'#5d4434',face:'#28292b',cone:'#767c80',coneDark:'#3b4042',rim:'#7a7b7c',wood:true,port:'none',source:row.source});
 if(id.startsWith('pmc-prodigy'))Object.assign(p,{id:'PMC prodigy',cabinet:'#222528',top:'#393d3f',side:'#202326',face:'#272a2c',cone:'#494c4f',rim:'#484e53',source:row.source});
 if(id==='pmc6-2')Object.assign(p,{port:'none',source:row.source});
 if(id.startsWith('focal-shape'))Object.assign(p,{id:'Focal Shape',cabinet:'#705038',top:'#906848',side:'#313536',face:'#71553e',cone:'#b6a180',coneDark:'#736044',dust:'#5c5044',wood:true,port:'none',bevel:.080,source:'https://www.focal.com/products/shape-50'});
 if(id.startsWith('dynaudio-bm'))Object.assign(p,{id:'Dynaudio BM',cabinet:'#2d3336',side:'#252a2d',top:'#4b5255',face:'#2c3032',bevel:.025});
 if(id.startsWith('kef-ls50'))Object.assign(p,{id:'KEF LS50',cabinet:'#3c4447',side:'#273237',top:'#617073',face:'#3c4447',cone:'#bc8a60',coneDark:'#705138',dust:'#b5a18a',bevel:.11});
 if(id.startsWith('kef-r'))Object.assign(p,{id:'KEF R',cabinet:'#333639',side:'#202628',top:'#585a5c',face:'#303436',cone:'#a2a3a0',coneDark:'#636a6a',roughness:.40});
 if(id.startsWith('dali-spektor'))Object.assign(p,{id:'DALI Spektor',cabinet:'#493a2e',side:'#34291f',top:'#645441',face:'#2c2d2c',cone:'#7e4c40'});
 if(id.startsWith('bw-70'))Object.assign(p,{id:'B&W 700',cabinet:'#3f4142',top:'#4f5152',face:'#2c2f31',rim:'#a4a9aa'});
 if(id==='bw-705-s3'||id==='bw-702-s3')Object.assign(p,{id:'B&W 700 top tweeter',topTweeter:true});
 // These profiles inform illustration, not acoustic behaviour.
 return p;
}
