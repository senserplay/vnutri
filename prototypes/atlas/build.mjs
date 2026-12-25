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
const css=(await read('../../src/atlas/atlas.css')).replaceAll('@normal',assets.normal).replaceAll('@bold',assets.bold);
const drawing=(await read('../../src/atlas/anatomy.js')).replace('export function anatomy','function anatomy');
const component=(await read('../../src/atlas/atlas.js')).replace("import {anatomy} from './anatomy.js';",()=>drawing).replace('export function registerAtlas','function registerAtlas');
const startOverview=process.argv.includes('--overview');
const js=component+'\nregisterAtlas('+JSON.stringify({assets,routes,css,startOverview})+');';
await writeFile(new URL(startOverview?'../../../Итоговая карта — силуэт.html':'../../../Маршрут на силуэте.html',import.meta.url),
 `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Карта маршрутов · Внутри</title><style>body{margin:0;background:#0a2026;color:#fff4df}</style></head><body><nutrient-atlas></nutrient-atlas><script>${js}</script></body></html>`);
