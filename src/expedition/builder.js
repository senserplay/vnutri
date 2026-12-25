import {campaigns} from '../quest-data.js';
import {cellSteps} from '../cell-journey.js';
import {lessons} from '../quest-theory.js';
import {routeTree} from '../atlas/segments.js';

export function buildScenes(campaignId){
const campaign=campaigns.find(c=>c.id===campaignId);
const finals=campaign.scenes.at(-1).choices.filter(c=>c.ending);
const original=[...campaign.scenes,...finals.flatMap(c=>cellSteps(campaignId,c.ending.id))];
const stages={};
function collect(path){
 for(const step of path.steps){
  stages[step.id]=step;
  for(const branch of Object.values(step.choices||{}))collect(branch);
 }
}
collect(routeTree(campaign));
const scenes={};
function add(id,site,art,cargo,product,next,labels,question,key=id){
 const s=original.find(s=>s.id===id);
 const lesson=s.lesson||lessons[id];
 scenes[key]={site,art,cargo:cargo||s.form,product:product||s.resultForm,question:question||s.challenge,lesson:[...lesson.paragraphs],choices:s.choices.map((c,i)=>({
  id:c.id,label:labels?.[i]||c.label,ok:c.correct,info:c.feedback,next:next&&typeof next==='object'?next[c.id]:next
 }))};
}
function explanation(id,value){
 const text=stages[value]?.info??value;
 if(typeof text!=='string'||!/[а-яё]/iu.test(text)){
  throw new Error('Нет объяснения для сцены '+id+' ('+value+')');
 }
 return text
}
function custom(id,site,art,cargo,product,question,lesson,answers){
 scenes[id]={site,art,cargo,product,question,lesson:lesson.map(k=>explanation(id,k)),
 choices:answers.map(([label,info,next])=>({label,info:explanation(id,info),ok:next!==undefined,next}))}
}
return {scenes,add,custom,stages};
}
