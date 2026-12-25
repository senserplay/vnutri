// Run node prototypes/atlas/build.mjs to export a portable preview with no local server.
import {readFile, writeFile} from 'node:fs/promises';
import {campaigns} from '../../src/quest-data.js';
import {routeTree} from '../../src/atlas/segments.js';
const read=(path,enc='utf8')=>readFile(new URL(path,import.meta.url),enc);
const assets={};
for(const [id,file] of Object.entries({silhouette:'atlas-silhouette.webp',organs:'atlas-organs.webp',micro:'atlas-micro.webp',details:'atlas-detail.webp',normal:'manrope-500.ttf',bold:'manrope-700.ttf'})){
 const mime=file.endsWith('svg')?'image/svg+xml':file.endsWith('ttf')?'font/ttf':'image/webp';
 assets[id]='data:'+mime+';base64,'+await read('../../assets/'+file,'base64');
}
const routes=campaigns.map(routeTree);
const compare=process.argv.includes('--compare');
const css=(await read('../../src/atlas/atlas.css')+(compare?await read('../../src/atlas/compare.css'):'')).replaceAll('@normal',assets.normal).replaceAll('@bold',assets.bold);
const drawing=(await read('../../src/atlas/anatomy.js')).replace('export function anatomy','function anatomy');
const component=(await read('../../src/atlas/atlas.js')).replace("import {anatomy} from './anatomy.js';",()=>drawing).replace('export function registerAtlas','function registerAtlas');
const startOverview=compare||process.argv.includes('--overview');
const extra=compare?(await read('../../src/atlas/comparisons.js')).replaceAll('export const ','const ')+'\n'
 +(await read('../../src/atlas/compare.js')).replace(/^import .*?;\n/,'').replace('export function compareSites','function compareSites'):'';
const options=JSON.stringify({assets,routes,css,startOverview});
const js=component+'\n'+extra+'\nregisterAtlas('+(compare?'Object.assign('+options+',{renderDetail:compareSites})':options)+');';
await writeFile(new URL(compare?'../../../Сравнение веществ — 19 участков.html':startOverview?'../../../Итоговая карта — силуэт.html':'../../../Маршрут на силуэте.html',import.meta.url),
 `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Карта маршрутов · Внутри</title><style>body{margin:0;background:#0a2026;color:#fff4df}</style></head><body><nutrient-atlas></nutrient-atlas><script>${js}</script></body></html>`);
