import {navigation} from '../navigation.js';
import {campaigns} from '../quest-data.js';
import {finishedCampaigns,loadQuest} from '../quest-engine.js';
import {routeTree} from './segments.js';
import {registerAtlas} from './atlas.js';

const params=new URLSearchParams(location.search);
const demo=params.get('demo')==='1';
let storage;
if(!demo)try{storage=localStorage}catch{}
const unlocked=demo?campaigns.map(c=>c.id):finishedCampaigns(storage);
const count=unlocked.length;
const demoLink='<a class="atlas-demo" href="?mode=atlas&amp;demo=1">Открыть демо</a>';
const homeLink='<a href="?mode=atlas">Выйти из демо</a>';
const root=document.querySelector('#app');
document.body.classList.add('atlas-page');
document.title=(demo?'Демонстрация карты':'Итоговая карта')+' · ВНУТРИ';
const link=document.createElement('link');
link.rel='stylesheet';link.href='src/atlas/page.css';
const ready=new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=reject});
document.head.append(link);
await ready;

const nav=navigation('atlas');
if(!count){
 const current=loadQuest(storage);
 const started=current.attempts.length>0;
 const name=campaigns.find(c=>c.id===current.campaignId).name;
 root.innerHTML=nav+`<main id="main" class="atlas-welcome">
  <div class="atlas-intro"><h1>Итоговая карта</h1>
   <p>Завершите экспедицию, чтобы открыть путь вещества на карте. После пяти экспедиций можно сравнить все маршруты.</p>
   <div class="atlas-links"><a class="q-start" href="${started?'./?resume=1':'./'}">${started?'Продолжить · '+name:'Выбрать экспедицию'}</a>
   ${demoLink}</div>
   <p class="atlas-note">В демо доступны все пять веществ. Результаты не сохраняются.</p>
  </div>
  <img src="assets/game-world-v2.webp" alt="">
 </main>`;
}else{
 const status=demo?'Демо · все маршруты доступны':`Открыто ${count} из ${campaigns.length}`;
 const hint=demo?'Без сохранения':count<campaigns.length?'Завершите другие экспедиции, чтобы открыть их пути.':'Все экспедиции пройдены';
 const cssUrl=new URL('./atlas.css',import.meta.url);
 const res=await fetch(cssUrl);
 if(!res.ok)throw new Error('Не удалось загрузить оформление карты');
 const css=(await res.text()).replaceAll('@normal','assets/manrope-500.ttf').replaceAll('@bold','assets/manrope-700.ttf');
 const assets={body:'assets/game-world-v2.webp',wall:'assets/enterocyte-world.webp',cell:'assets/cell-world.webp',out:'assets/circulation-atlas.svg'};
 registerAtlas({assets,routes:campaigns.map(routeTree),css,unlocked,storage,initialId:params.get('route')});
 root.innerHTML=nav+`<main id="main">
  <div class="atlas-status ${demo?'is-demo':''}"><strong>${status}</strong><span>${hint}</span>${demo?homeLink:demoLink}</div>
  <nutrient-atlas></nutrient-atlas>
 </main>`;
}
// Restore the correct set of unlocked substances when returning via browser history.
if(!demo)window.addEventListener('pageshow',e=>{
 if(e.persisted&&finishedCampaigns(storage).join()!==unlocked.join())location.reload()
});
