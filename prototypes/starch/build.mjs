import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {scenes} from './scenes.mjs';
import {anatomy} from '../../src/atlas/anatomy.js';
const read=(name,encoding='utf8')=>readFile(new URL(name,import.meta.url),encoding);
const assets={};
for(const [key,file] of Object.entries({silhouette:'atlas-silhouette',micro:'atlas-micro',organs:'atlas-organs',details:'atlas-detail',enter:'enterocyte-world',cell:'cell-world'}))
 assets[key]='data:image/webp;base64,'+await read('../../assets/'+file+'.webp','base64');
const css=(await read('style.css')).replace('@normal',await read('../../assets/manrope-500.ttf','base64')).replace('@bold',await read('../../assets/manrope-700.ttf','base64'));
const out=new URL('../../output/starch/',import.meta.url);
await mkdir(out,{recursive:true});
await writeFile(new URL('index.html',out),`<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#08252b">
<title>Крахмал · Экспедиция</title><style>${css}</style></head>
<body><main>
<header><div class="brand"><svg viewBox="0 0 42 32" width="38" height="32" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 22L15 12 26 21 37 10M15 12V5"/><g fill="#09272c"><circle cx="5" cy="22" r="4"/><circle cx="15" cy="12" r="4"/><circle cx="26" cy="21" r="4"/><circle cx="37" cy="10" r="4"/></g></svg>Крахмал</div>
<button id="back" aria-label="Предыдущий шаг">← <span>Назад</span></button>
<button id="jump">К этапу <svg viewBox="0 0 14 9" width="12" height="8" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 1L7 7 13 1"/></svg></button>
<button id="theory"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21"/></svg>Теория</button>
</header>
<section class="prompt"><p id="place"></p><h1 tabindex="-1"></h1></section>
<div id="board"><svg id="map" role="img" viewBox="0 0 1200 560" xmlns="http://www.w3.org/2000/svg">
<defs><image id="enter" width="750" height="500" href="${assets.enter}"/><image id="cell" width="750" height="500" href="${assets.cell}"/>
<linearGradient id="light"><stop stop-color="#ffce76" stop-opacity=".26"/><stop offset="1" stop-color="#ffce76" stop-opacity=".03"/></linearGradient>
<radialGradient id="water"><stop stop-color="#195461"/><stop offset="1" stop-color="#082b31"/></radialGradient>
<clipPath id="window"><circle cx="565" cy="280" r="228"/></clipPath></defs>
<g id="scene"></g><g id="lines"></g><g id="chip"></g></svg>
<div id="answers"></div>
<div id="error" role="alert" hidden><span></span><button aria-label="Закрыть">×</button></div>
</div>
<footer><div id="status" aria-live="polite"></div><button id="next" hidden>Дальше →</button></footer>
</main>
<dialog id="dialog"><div id="content"></div></dialog>
<template id="atlas">${anatomy(assets).html}</template>
<script>const scenes=${JSON.stringify(scenes)};\n${await read('expedition.js')}</script></body></html>`);
