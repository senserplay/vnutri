import {navigation} from '../navigation.js';
import {campaigns} from '../quest-data.js';
import {finishedCampaigns,loadQuest} from '../quest-engine.js';
import {routeTree} from './segments.js';
import {registerAtlas} from './atlas.js';
import {compareSites} from './compare.js';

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
   <p>Каждая пройденная экспедиция открывает один путь на карте. Например, завершите «Крахмал», чтобы увидеть его маршрут.</p>
   <div class="atlas-links"><a class="q-start" href="${started?'./?resume=1':'./'}">${started?'Продолжить · '+name:'Выбрать экспедицию'}</a>
   ${demoLink}</div>
   <p class="atlas-note">В демо доступны все пять веществ. Результаты не сохраняются.</p>
  </div>
  <img src="assets/atlas-silhouette.webp" alt="Силуэт человека">
 </main>`;
}else{
 const status=demo?'Демо · все маршруты доступны':`Открыто ${count} из ${campaigns.length}`;
 const hasLocks=count<campaigns.length;
 const hint=demo?'Без сохранения':hasLocks?'Чтобы открыть вещество, пройдите его экспедицию.':'Все экспедиции пройдены';
 const styles=await Promise.all(['atlas.css','compare.css'].map(async file=>{
  const res=await fetch(new URL(file,import.meta.url));
  if(!res.ok)throw new Error('Не удалось загрузить оформление карты');
  return res.text()
 }));
 const css=styles.join('\n').replaceAll('@normal','assets/manrope-500.ttf').replaceAll('@bold','assets/manrope-700.ttf');
 const assets={silhouette:'assets/atlas-silhouette.webp',organs:'assets/atlas-organs.webp',micro:'assets/atlas-micro.webp',details:'assets/atlas-detail.webp'};
 // Navigation opens the comparison. Expedition links resume their own route.
 const initialId=params.get('route');
 const startOverview=params.has('overview')?params.get('overview')==='1':!unlocked.includes(initialId);
 registerAtlas({assets,routes:campaigns.map(routeTree),css,unlocked,storage,initialId,startOverview,renderDetail:compareSites});
 root.innerHTML=nav+`<main id="main">
  <div class="atlas-status ${demo?'is-demo':hasLocks?'has-locks':''}"><strong>${status}</strong><span class="atlas-hint">${hint}</span>${demo?homeLink:demoLink}</div>
  <nutrient-atlas></nutrient-atlas>
 </main>`;
}
// Restore the correct set of unlocked substances when returning via browser history.
if(!demo)window.addEventListener('pageshow',e=>{
 if(e.persisted&&finishedCampaigns(storage).join()!==unlocked.join())location.reload()
});
