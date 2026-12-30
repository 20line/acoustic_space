// Build the planner's public catalog directly from the storefront source.
import fs from 'node:fs';
import ts from 'typescript';
const src=fs.readFileSync(new URL('../data/products.ts',import.meta.url),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {products}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const rows=products.map(({id,category,slug,name,price,priceUnit,thumbnail,dimensions,tagline})=>({id,category,name,price,priceUnit,thumbnail,dimensions,tagline,url:`/catalog/${category}/${slug}`}));
if(new Set(rows.map(p=>p.id)).size!==rows.length||rows.some(p=>!(p.price>0)||!p.priceUnit||!p.url))throw new Error('Invalid storefront product list');
const out='// Generated from data/products.ts by scripts/sync-3d-site-catalog.mjs. Do not edit.\nexport const siteCatalog='+JSON.stringify(rows,null,2)+';\n';
for(const release of ['31','32','33','34','35','36'])fs.writeFileSync(new URL(`../public/3d/release-${release}/site-products.js`,import.meta.url),out);
console.log(`Synced ${rows.length} storefront catalog records`);
