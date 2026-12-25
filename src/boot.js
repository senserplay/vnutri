import {installTermHelp} from './terms.js';
installTermHelp();
// Load the complete visual layer before rendering any route.
const params=new URLSearchParams(location.search);
const mode=params.get('mode');
document.body.classList.add(mode==='lab'?'guide-mode':'quest-mode');
function stylesheet(file){return new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=`src/${file}`;link.onload=resolve;link.onerror=()=>reject(new Error(`Не удалось загрузить ${file}`));document.head.append(link)})}
const files=mode==='lab'?['styles.css','app.css']:['checks','starch-check'].includes(mode)?['starch-assessment.css']:[];
if(!['lab','checks','starch-check','atlas'].includes(mode))files.push('expedition/style.css');
await Promise.all([...files,'service-theme.css'].map(stylesheet));
if(mode==='atlas')await import('./atlas/page.js');
else if(mode==='checks')await import('./checks.js');
else if(mode==='starch-check')await import('./starch-assessment.js');
else if(mode==='lab')await import('./app.js');
else await import('./game.js');
