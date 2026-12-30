import {speakerWaysData} from './speaker-ways.js';
/*
 * Curated reference catalogue; manufacturer sources checked 2026-12-29.
 * Nominal LF (or LF/MF) driver size is the maker's designation, not an
 * inferred cone measurement. Cabinet dimensions are in metres, from official
 * specifications; absent dimensions deliberately fall back to generic geometry.
 * This catalogue does not contain measured frequency responses or photographs.
 */
const adamT='https://www.adam-audio.com/content/uploads/2020/04/adam-audio-t-series-user-manual-english.pdf#page=21';
const adamDim='https://support.adam-audio.com/hc/en-gb/articles/8927841901842-Is-the-new-A-Series-the-same-size-as-the-old-AX-Series';
const yamHS='https://usa.yamaha.com/audio/music-audio-production/products/studio-monitors/hs-series/specs.html';
const yamMini='https://usa.yamaha.com/business/audio/products/speakers/hs_3_4_inches/specs.html';
const jbl='https://jblpro.com/en-US/product_families/3-series-mkii.html';
const kaliLP='https://www.kaliaudio.com/s/LP-68-Users-Manual.pdf#page=7';
const kaliIN='https://www.kaliaudio.com/s/Kali-Audio-IN5-and-IN8-v2-Studio-Monitor-Speaker-Most-Recent-Latest-Users-Manual-Users-Guide-Novembe.pdf#page=8';
const dyna='https://dynaudio.com/hubfs/Brochures/466712E_Dynaudio_PRO_Series_Brochure_2022_update%200224_single%20pages.pdf?hsLang=en#page=10';
const kefQ='https://assets.kef.com/product-support/q-series-meta/Q_Brochure_Meta_Content_EN_AW_202409_v6_20241004173319.pdf#page=14';
const kefR='https://assets.kef.com/product-support/r-meta-series/R_Meta_Manual_EN_V06.pdf#page=9';
const daliO='https://www.dali-speakers.com/media/5320/oberon-manual.pdf#page=34';
const daliS='https://www.dali-speakers.com/media/4293/spektor-manual.pdf';
const polk='https://www.polkaudio.com/on/demandware.static/-/Library-Sites-polk_northamerica_shared/default/dw948969b6/downloads/signature-elite-es10-es15-es20-es30-es35-es50-es55-es60-owners-manual-ww.pdf#page=7';
const elac='https://www.go.elac.com/download/debut-3-0/debut-3-0-sales-sheet_2.0.0.pdf#page=3';
function make(category,id,brand,model,type,wooferInches,source,dimensionsMm=null,extra={}){
 const row={category,id,brand,model,name:brand+' '+model,type,wooferInches,source,sourceStatus:'official',...extra,...(speakerWaysData(id)||{ways:null,waysSource:null})};
 if(dimensionsMm){const [w,h,d]=dimensionsMm;row.dimensions=Object.freeze({w:w/1000,h:h/1000,d:d/1000});}
 return Object.freeze(row);
}
const mon=(...a)=>make('studio',...a),hi=(...a)=>make('hifi',...a);
export const studioSpeakerCatalog=Object.freeze([
 mon('genelec-8010a','Genelec','8010A','monitor',3,'https://www.genelec.com/8010a',[121,181,115]),
 mon('genelec-8020d','Genelec','8020D','monitor',4,'https://www.genelec.com/8020d',[148,242,142],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8030c','Genelec','8030C','monitor',5,'https://www.genelec.com/8030c',[189,299,178],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8040b','Genelec','8040B','monitor',6.5,'https://www.genelec.com/8040b',[237,365,223],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8050b','Genelec','8050B','monitor',8,'https://www.genelec.com/8050b',[286,452,278],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8330a','Genelec','8330A','monitor',5,'https://www.genelec.com/8330a/',[189,299,178],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8340a','Genelec','8340A','monitor',6.5,'https://www.genelec.com/8340a',[237,365,223],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('genelec-8350a','Genelec','8350A','monitor',8,'https://www.genelec.com/8350a',[286,452,278],{dimensionsNote:'Высота с Iso-Pod'}),
 mon('yamaha-hs3','Yamaha','HS3','monitor',3.5,yamMini,[132,223,189],{dimensionsNote:'Глубина активной колонки; пассивная 177 мм'}),
 mon('yamaha-hs4','Yamaha','HS4','monitor',4.5,yamMini,[150,240,213],{dimensionsNote:'Глубина активной колонки; пассивная 203 мм'}),
 mon('yamaha-hs5','Yamaha','HS5','monitor',5,yamHS,[170,285,222]),
 mon('yamaha-hs7','Yamaha','HS7','monitor',6.5,yamHS,[210,332,284]),
 mon('yamaha-hs8','Yamaha','HS8','monitor',8,yamHS,[250,390,334]),
 mon('adam-t5v','ADAM Audio','T5V','monitor',5,adamT,[179,298,297]),
 mon('adam-t7v','ADAM Audio','T7V','monitor',7,adamT,[210,347,293]),
 mon('adam-t8v','ADAM Audio','T8V','monitor',8,adamT,[250,400,335]),
 mon('adam-a4v','ADAM Audio','A4V','monitor',4,'https://www.adam-audio.com/en/a-series/a4v/',[158,268,220],{dimensionsSource:adamDim}),
 mon('adam-a7v','ADAM Audio','A7V','monitor',7,'https://www.adam-audio.com/en/a-series/a7v/',[200,337,280],{dimensionsSource:adamDim}),
 mon('adam-a44h','ADAM Audio','A44H','monitor',4,'https://www.adam-audio.com/en/a-series/a44h/',[432,135,350],{wooferCount:2,dimensionsSource:adamDim}),
 mon('adam-a77h','ADAM Audio','A77H','monitor',7,'https://www.adam-audio.com/en/a-series/a77h/',[531,236,350],{wooferCount:2,dimensionsSource:adamDim}),
 mon('adam-a8h','ADAM Audio','A8H','monitor',8,'https://us.adam-audio.com/products/a8h',[382,274,329],{dimensionsSource:adamDim}),
 mon('krk-rokit5-g5','KRK','ROKIT 5 G5','monitor',5,'https://www.krkmusic.com/products/rokit-5-generation-five-powered-studio-monitor',[191,288,242]),
 mon('krk-rokit7-g5','KRK','ROKIT 7 G5','monitor',7,'https://www.krkmusic.com/products/rokit-7-generation-five-powered-studio-monitor',[225,339,290]),
 mon('krk-rokit8-g5','KRK','ROKIT 8 G5','monitor',8,'https://www.krkmusic.com/products/rokit-8-generation-five-powered-studio-monitor?_pos=6&_sid=f52600545&_ss=r',[266,400,319]),
 mon('jbl-305p-mkii','JBL','305P MkII','monitor',5,jbl),
 mon('jbl-306p-mkii','JBL','306P MkII','monitor',6.5,jbl),
 mon('jbl-308p-mkii','JBL','308P MkII','monitor',8,jbl),
 mon('kali-lp6-v2','Kali Audio','LP-6 V2','monitor',6.5,'https://www.kaliaudio.com/lone-pine-studio-monitors'),
 mon('kali-lp8-v2','Kali Audio','LP-8 V2','monitor',8,'https://www.kaliaudio.com/lone-pine-studio-monitors'),
 mon('kali-in5','Kali Audio','IN-5','monitor',5,kaliIN),
 mon('kali-in8-v2','Kali Audio','IN-8 V2','monitor',8,kaliIN),
 mon('focal-alpha50-evo','Focal','Alpha 50 Evo','monitor',5,'https://www.focal.com/products/alpha-50-evo/'),
 mon('focal-alpha65-evo','Focal','Alpha 65 Evo','monitor',6.5,'https://www.focal.com/products/alpha-65-evo'),
 mon('focal-alpha80-evo','Focal','Alpha 80 Evo','monitor',8,'https://www.focal.com/products/alpha-80-evo'),
 mon('focal-alpha-twin-evo','Focal','Alpha Twin Evo','monitor',6.5,'https://www.focal.com/products/alpha-twin-evo',[550,260,290],{wooferCount:2}),
 mon('focal-shape40','Focal','Shape 40','monitor',4,'https://www.focal.com/products/shape-40'),
 mon('focal-shape50','Focal','Shape 50','monitor',5,'https://www.focal.com/products/shape-50'),
 mon('focal-shape65','Focal','Shape 65','monitor',6.5,'https://www.focal.com/products/shape-65'),
 mon('focal-shape-twin','Focal','Shape Twin','monitor',5,'https://www.focal.com/products/shape-twin',[211,478,279],{wooferCount:2}),
 mon('focal-solo6','Focal','Solo6 ST6','monitor',6.5,'https://www.focal.com/products/solo-6',[246,334,295]),
 mon('focal-trio6','Focal','Trio6 ST6','monitor',8,'https://www.focal.com/products/trio6',[292,537,369],{dimensionsNote:'Вертикальное положение'}),
 mon('pmc6','PMC','PMC6','monitor',6,'https://pmc-speakers.com/studio/pmc-6/',[215,400,372],{name:'PMC6',dimensionsNote:'Вертикальное положение'}),
 mon('pmc6-2','PMC','PMC6-2','monitor',6,'https://pmc-speakers.com/studio/pmc-6-2/',[430,400,372],{name:'PMC6-2',wooferCount:2}),
 mon('dynaudio-lyd5','Dynaudio','LYD 5','monitor',5,dyna,[170,260,211]),
 mon('dynaudio-lyd7','Dynaudio','LYD 7','monitor',7,dyna,[186,320,296]),
 mon('dynaudio-lyd8','Dynaudio','LYD 8','monitor',8,dyna,[234,369,328]),
 mon('dynaudio-bm5-mkiii','Dynaudio','BM5 MkIII','monitor',6.5,'https://dynaudio.com/professional-audio/classic-bm-range/bm5-mkiii',[186,320,296],{dimensionsSource:'https://dynaudio.com/hubfs/Brochures/466712E_Dynaudio_PRO_Series_Brochure_2022_update%200224_single%20pages.pdf?hsLang=en#page=11'}),
 mon('neumann-kh80-dsp','Neumann','KH 80 DSP','monitor',4,'https://www.neumann.com/en-us/products/monitors/kh-80-dsp-a-g?variant=506834',[154,233,194]),
 mon('neumann-kh120-ii','Neumann','KH 120 II','monitor',5.25,'https://www.neumann.com/en-gb/products/monitors/kh-120-ii',[182,287,227]),
 mon('neumann-kh150','Neumann','KH 150','monitor',6.5,'https://www.neumann.com/en-us/products/monitors/kh-150?variant=509128',[225,345,273]),
 mon('neumann-kh310-ii','Neumann','KH 310 II','monitor',8.25,'https://www.neumann.com/en-us/products/monitors/kh-310-ii/',[383,253,292]),
 mon('neumann-kh420','Neumann','KH 420','monitor',10,'https://www.neumann.com/en-us/products/monitors/kh-420',[330,645,444]),
 mon('presonus-eris-studio5','PreSonus','Eris Studio 5','monitor',5.25,'https://www.presonus.com/products/eris-studio-5-single'),
 mon('presonus-eris-studio8','PreSonus','Eris Studio 8','monitor',8,'https://www.presonus.com/products/eris-studio-8-single?rdl=true'),
 mon('mackie-mr524','Mackie','MR524','monitor',5.25,'https://mackie.com/en/products/studio-monitoring/mr-series/MR524.html',[180,281,221],{dimensionsSource:'https://mackie.com/img/file_resources/MR_Studio_Monitors_OM.pdf#page=12',dimensionsNote:'Номинальный 5″; паспорт НЧ-динамика 5,25″'}),
 mon('mackie-mr624','Mackie','MR624','monitor',6.5,'https://mackie.com/en/products/studio-monitoring/mr-series/MR624.html',[210,328,284],{dimensionsSource:'https://mackie.com/img/file_resources/MR_Studio_Monitors_OM.pdf#page=12'}),
 mon('mackie-mr824','Mackie','MR824','monitor',8,'https://mackie.com/en/products/studio-monitoring/mr-series/MR824.html',[256,400,320],{dimensionsSource:'https://mackie.com/img/file_resources/MR_Studio_Monitors_OM.pdf#page=12'})
]);
export const hifiSpeakerCatalog=Object.freeze([
 hi('focal-theva-n1','Focal','Theva N°1','bookshelf',6.5,'https://www.focal.com/products/theva-n1',[212,392,260]),
 hi('focal-theva-n3','Focal','Theva N°3','tower',6.5,'https://www.focal.com/products/theva-n3',[212,989,388],{wooferCount:2}),
 hi('pmc-prodigy1','PMC','prodigy1','bookshelf',5.25,'https://pmc-speakers.com/home-audio/prodigy/prodigy1/',[165,320,237],{dimensionsNote:'Корпус без гриля'}),
 hi('pmc-prodigy5','PMC','prodigy5','tower',5.25,'https://pmc-speakers.com/home-audio/prodigy/prodigy5/',[165,905,237],{dimensionsNote:'Корпус без цоколя, шипов и гриля'}),
 hi('dutch-dutch-8c','Dutch & Dutch','8c','bookshelf',8,'https://dutchdutch.com/pages/8c',[270,485,380],{wooferCount:2,dimensionsNote:'Два НЧ-динамика сзади; ориентировочная акустическая модель не учитывает кардиоиду и DSP'}),
 hi('wilson-tunetot','Wilson Audio','TuneTot','bookshelf',5.75,'https://www.wilsonaudio.com/products/tunetot/tunetot/specs',[218.7,376.7,258.8],{dimensionsNote:'Корпус без шипов'}),
 hi('wilson-sabrinax','Wilson Audio','SabrinaX','tower',8,'https://www.wilsonaudio.com/products/sabrina/sabrinax',[304.8,964.6,389.6],{dimensionsSource:'https://www.wilsonaudio.com/pdf/press-releases/sabrinax-press-release.pdf#page=6',dimensionsNote:'Корпус без шипов'}),
 hi('kef-q1-meta','KEF','Q1 Meta','bookshelf',5.25,kefQ,[180,302,277]),
 hi('kef-q3-meta','KEF','Q3 Meta','bookshelf',6.5,kefQ,[210,357,305]),
 hi('kef-q-concerto-meta','KEF','Q Concerto Meta','bookshelf',6.5,kefQ,[210,415,315]),
 hi('kef-q7-meta','KEF','Q7 Meta','tower',6.5,kefQ,[210,950,315],{wooferCount:2,dimensionsNote:'Корпус без цоколя'}),
 hi('kef-q11-meta','KEF','Q11 Meta','tower',6.5,kefQ,[210,1061,380],{wooferCount:3,dimensionsNote:'Корпус без цоколя'}),
 hi('kef-ls50-meta','KEF','LS50 Meta','bookshelf',5.25,'https://assets.kef.com/product-support/ls50-meta/ls50-meta-product-manual.pdf#page=9',[200,302,280.5]),
 hi('kef-r3-meta','KEF','R3 Meta','bookshelf',6.5,kefR,[200,422,336]),
 hi('kef-r5-meta','KEF','R5 Meta','tower',5.25,kefR,[175,1025,344],{wooferCount:2,dimensionsNote:'Корпус без цоколя'}),
 hi('kef-r7-meta','KEF','R7 Meta','tower',6.5,kefR,[200,1062,384],{wooferCount:2,dimensionsNote:'Корпус без цоколя'}),
 hi('kef-r11-meta','KEF','R11 Meta','tower',6.5,kefR,[200,1249,384],{wooferCount:4,dimensionsNote:'Корпус без цоколя'}),
 hi('bw-607-s3','Bowers & Wilkins','607 S3','bookshelf',5,'https://www.bowerswilkins.com/product/loudspeakers/607-s3/300661.html',[165,300,207]),
 hi('bw-606-s3','Bowers & Wilkins','606 S3','bookshelf',6.5,'https://www.bowerswilkins.com/product/loudspeakers/606-s3/300660.html',[189,344,300]),
 hi('bw-603-s3','Bowers & Wilkins','603 S3','tower',6.5,'https://www.bowerswilkins.com/en-us/product/loudspeakers/603-s3/300659.html/',null,{wooferCount:2}),
 hi('bw-707-s3','Bowers & Wilkins','707 S3','bookshelf',5,'https://www.bowerswilkins.com/product/loudspeakers/707-s3/300525.html'),
 hi('bw-706-s3','Bowers & Wilkins','706 S3','bookshelf',6.5,'https://www.bowerswilkins.com/product/loudspeakers/706-s3/300524-03-00-005.html',[192,345,297]),
 hi('bw-705-s3','Bowers & Wilkins','705 S3','bookshelf',6.5,'https://www.bowerswilkins.com/product/loudspeakers/705-s3/300522-19-00-005.html',[192,345,297],{dimensionsNote:'Габариты корпуса без выступающего ВЧ блока'}),
 hi('bw-704-s3','Bowers & Wilkins','704 S3','tower',5,'https://www.bowerswilkins.com/en/product/loudspeakers/704-s3/FP43273.html',null,{wooferCount:2}),
 hi('bw-703-s3','Bowers & Wilkins','703 S3','tower',6.5,'https://www.bowerswilkins.com/en-US/product/loudspeakers/703-s3/300520.html',null,{wooferCount:2}),
 hi('bw-702-s3','Bowers & Wilkins','702 S3','tower',6.5,'https://www.bowerswilkins.com/en/product/loudspeakers/702-s3/FP43052.html',[192,1010,354],{wooferCount:3,dimensionsNote:'Габариты корпуса без выступающего ВЧ блока'}),
 hi('dali-oberon1','DALI','OBERON 1','bookshelf',5.25,daliO,[162,274,234]),
 hi('dali-oberon3','DALI','OBERON 3','bookshelf',7,'https://www.dali-speakers.com/en/products/discontinued/oberon/oberon-3/'),
 hi('dali-oberon5','DALI','OBERON 5','tower',5.25,daliO,null,{wooferCount:2}),
 hi('dali-oberon7','DALI','OBERON 7','tower',7,daliO,null,{wooferCount:2}),
 hi('dali-oberon9','DALI','OBERON 9','tower',9,'https://www.dali-speakers.com/en-ap/products/discontinued/oberon/oberon-9/',null,{wooferCount:2}),
 hi('dali-spektor1','DALI','SPEKTOR 1','bookshelf',4.5,daliS,[140,237,195]),
 hi('dali-spektor2','DALI','SPEKTOR 2','bookshelf',5.25,daliS,[170,292,238]),
 hi('dali-spektor6','DALI','SPEKTOR 6','tower',6.5,daliS,[195,972,313],{wooferCount:2}),
 hi('ma-bronze50-7g','Monitor Audio','Bronze 50 7G','bookshelf',6,'https://www.monitoraudio.com/en/eu/product-ranges/bronze-series-7g/bronze-50-7g/',[185,335,328]),
 hi('ma-bronze300-7g','Monitor Audio','Bronze 300 7G','tower',6,'https://www.monitoraudio.com/en/eu/product-ranges/bronze-series-7g/bronze-300-7g/',null,{wooferCount:2}),
 hi('polk-es10','Polk Audio','Signature Elite ES10 (bookshelf)','bookshelf',4,'https://www.polkaudio.com/en/product/home-speakers/satellite-surround/signature-elite-es10/300362.html'),
 hi('polk-es15','Polk Audio','Signature Elite ES15','bookshelf',5.25,'https://www.polkaudio.com/en/product/home-speakers/bookshelf/signature-elite-es15/300363.html'),
 hi('polk-es20','Polk Audio','Signature Elite ES20','bookshelf',6.5,'https://www.polkaudio.com/en-us/product/home-speakers/bookshelf/signature-elite-es20/300364.html'),
 hi('polk-es50','Polk Audio','Signature Elite ES50','tower',5.25,polk,null,{wooferCount:2}),
 hi('polk-es55','Polk Audio','Signature Elite ES55','tower',6.5,polk,null,{wooferCount:2}),
 hi('polk-es60','Polk Audio','Signature Elite ES60','tower',6.5,polk,null,{wooferCount:3}),
 hi('qa-3010c','Q Acoustics','3010c','bookshelf',4,'https://www.qacoustics.com/products/3010c-bookshelf-speaker',[155,254,251]),
 hi('elac-db53','ELAC','Debut 3.0 DB53','bookshelf',5.25,elac,[172,311,267]),
 hi('elac-db63','ELAC','Debut 3.0 DB63','bookshelf',6.5,elac,[195,339,298]),
 hi('elac-df53','ELAC','Debut 3.0 DF53','tower',5.25,elac,[172,1030,246]),
 hi('elac-df63','ELAC','Debut 3.0 DF63','tower',6.5,elac,[195,1094,268]),
 hi('wharfedale-diamond120','Wharfedale','Diamond 12.0','bookshelf',4,'https://www.wharfedale.co.uk/collections/bookshelf-speakers/products/diamond-12-0'),
 hi('wharfedale-diamond121','Wharfedale','Diamond 12.1','bookshelf',5,'https://www.wharfedale.co.uk/collections/discontinued/products/diamond-12-1'),
 hi('wharfedale-diamond122','Wharfedale','Diamond 12.2','bookshelf',6.5,'https://www.wharfedale.co.uk/products/diamond-12-2'),
 hi('wharfedale-diamond123','Wharfedale','Diamond 12.3','tower',5,'https://www.wharfedale.co.uk/products/diamond-12-3',null,{wooferCount:2}),
 hi('wharfedale-diamond124','Wharfedale','Diamond 12.4','tower',6.5,'https://www.wharfedale.co.uk/products/diamond-12-4',[200,1100,350],{wooferCount:2,dimensionsNote:'Корпус без цоколя и клемм'}),
 hi('klipsch-rp500m-ii','Klipsch','RP-500M II','bookshelf',5.25,'https://www.klipsch.com/products/rp-500m-ii-bookshelf-speakers'),
 hi('klipsch-rp600m-ii','Klipsch','RP-600M II','bookshelf',6.5,'https://www.klipsch.com/products/rp-600m-ii-bookshelf-speakers/'),
 hi('klipsch-rp5000f-ii','Klipsch','RP-5000F II','tower',5.25,'https://www.klipsch.com/products/rp-5000f-ii-floorstanding-speaker',null,{wooferCount:2}),
 hi('klipsch-rp6000f-ii','Klipsch','RP-6000F II','tower',6.5,'https://www.klipsch.com/products/rp-6000f-ii-floorstanding-speaker/',null,{wooferCount:2}),
 hi('klipsch-rp8000f-ii','Klipsch','RP-8000F II','tower',8,'https://www.klipsch.com/products/rp-8000f-ii-floorstanding-speaker/',null,{wooferCount:2})
]);
export const speakerCatalog=Object.freeze([...studioSpeakerCatalog,...hifiSpeakerCatalog]);
const byId=new Map(speakerCatalog.map(r=>[r.id,r]));
export const getSpeaker=id=>byId.get(id)||null;
export function speakerSelection(id){
 const row=getSpeaker(id);if(!row)return null;
 return {speakerCatalogId:row.id,speakerType:row.type,speakerModel:row.name,monitorInches:row.wooferInches,speakerDiameterOverride:null,
  speakerDimensions:row.dimensions?{...row.dimensions}:{}};
}
