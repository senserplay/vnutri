import {expeditionCampaign,stepBounds} from './expedition/routes.js';
import { campaigns } from './quest-data.js';
import {cellSteps,cellStepCount} from './cell-journey.js';

// The selected ending ID belongs to the branch, not the "store" button.
// Existing completed v1 journeys stay completed until the learner opts in.
export function isClassicFinish(state){
 return state?.version!==2&&state?.status==='complete'&&state.index===findCampaign(state.campaignId)?.scenes.length-1;
}
export function questCampaign(campaign,state){
 if(state?.version===2&&campaign?.id===state.campaignId)return expeditionCampaign(state);
 if(!campaign||campaign.scenes.at(-1)?.cellStep||!state?.ending||isClassicFinish(state))return campaign;
 const extra=cellSteps(campaign.id,state.ending.id);
 return extra.length?{...campaign,scenes:[...campaign.scenes,...extra]}:campaign;
}
export function questLength(campaign,state){
 if(state?.version===2)return stepBounds(campaign.id,state).max;
 return campaign.scenes.length+(campaign.scenes.at(-1)?.cellStep||isClassicFinish(state)?0:cellStepCount);
}
export function continueClassic(state){
 if(!isClassicFinish(state))return state;
 return advanceQuest({...state,status:'resolved'},findCampaign(state.campaignId));
}

export const QUEST_STORAGE_KEY = 'nutrient-quest-v1';
const findCampaign = id => campaigns.find(c => c.id === id);
const clone = state => ({...state,attempts:state.attempts.map(x=>({...x})),completed:[...state.completed],feedback:state.feedback?{...state.feedback}:null,ending:state.ending?{...state.ending}:null});

export function createQuest(campaignId='starch',version=1) {
  const campaign=findCampaign(campaignId)||campaigns[0];
  return {version,campaignId:campaign.id,index:0,status:'playing',score:0,mistakes:0,attempts:[],completed:[],form:campaign.startForm,feedback:null,ending:null};
}
export const resetQuest = createQuest;

// Решение сначала изменяет форму груза, затем отдельное действие продолжает путь.
// Очки — игровая обратная связь, а не физиологическая величина или школьная отметка.
export function chooseAction(state,campaign,choiceId) {
  if(!state || !campaign || state.campaignId!==campaign.id || state.status!=='playing')return state;
  const current=questCampaign(campaign,state).scenes[state.index];
  const choice=current?.choices.find(c=>c.id===choiceId);
  if(!choice)return state;
  const next=clone(state);
  const previousWrong=next.attempts.filter(a=>a.sceneId===current.id&&!a.correct).length;
  const points=choice.correct?Math.max(40,100-previousWrong*20):0;
  next.attempts.push({sceneId:current.id,choiceId:choice.id,correct:choice.correct});
  next.feedback={correct:choice.correct,text:choice.feedback,choiceId:choice.id,points};
  if(choice.correct){
    next.status='resolved';
    next.completed.push(current.id);
    next.score+=points;
    next.form=choice.resultForm||current.resultForm;
    if(choice.ending)next.ending={...choice.ending};
  }else next.mistakes++;
  return next;
}
export function advanceQuest(state,campaign) {
  if(!state || !campaign || state.campaignId!==campaign.id || state.status!=='resolved')return state;
  const next=clone(state);
  campaign=questCampaign(campaign,state);
  if(next.index===campaign.scenes.length-1){next.status='complete';return next;}
  next.index++;
  next.status='playing';
  next.form=campaign.scenes[next.index].form;
  next.feedback=null;
  return next;
}
export function questSummary(state,campaign=findCampaign(state?.campaignId)) {
  if(!state||!campaign)return null;
  campaign=questCampaign(campaign,state);
  const total=questLength(campaign,state);
  const ending=state.ending||campaign.finale;
  return {
    score:state.score,maxScore:total*100,mistakes:state.mistakes,
    completed:state.completed.length,total,
    percent:Math.round(state.completed.length/total*100),
    title:ending.title,text:ending.text,ending:state.ending?.id||null,
    errors:state.attempts.filter(a=>!a.correct).map(a=>{
      const scene=campaign.scenes.find(s=>s.id===a.sceneId);
      const choice=scene?.choices.find(c=>c.id===a.choiceId);
      return {sceneId:a.sceneId,scene:scene?.title||'',choice:choice?.label||'',explanation:choice?.feedback||''};
    })
  };
}

// Восстанавливаем очки и прогресс по проверенным действиям, не доверяя счётчикам JSON.
function restore(raw) {
  if(!raw || ![1,2].includes(raw.version) || !findCampaign(raw.campaignId) || !Array.isArray(raw.attempts) || raw.attempts.length>10000)return null;
  const campaign=findCampaign(raw.campaignId);
  let restored=createQuest(campaign.id,raw.version);
  for(const action of raw.attempts){
    if(!action||typeof action.sceneId!=='string'||typeof action.choiceId!=='string')return null;
    if(action.sceneId!==questCampaign(campaign,restored).scenes[restored.index]?.id){
      if(restored.status!=='resolved')return null;
      restored=advanceQuest(restored,campaign);
      if(action.sceneId!==questCampaign(campaign,restored).scenes[restored.index]?.id)return null;
    }
    if(restored.status!=='playing')return null;
    const chosen=chooseAction(restored,campaign,action.choiceId);
    if(chosen===restored)return null;
    restored=chosen;
  }
  if(raw.status==='complete') {
    if(restored.status!=='resolved')return null;
    if(raw.version===1&&restored.index===campaign.scenes.length-1&&raw.index===restored.index){
      // A completed save from the previous release has no cell attempts.
      restored.status='complete';
    }else restored=advanceQuest(restored,campaign);
  }else if(raw.index===restored.index+1&&restored.status==='resolved')restored=advanceQuest(restored,campaign);
  if(raw.index!==restored.index||raw.status!==restored.status)return null;
  return restored;
}
// A new quest replaces the active save, but completed expeditions remain available.
const completionKey=id=>'nutrient-finished-v1:'+id;
function rememberFinish(storage,quest){
  if(quest?.status==='complete'){
    try{storage?.setItem(completionKey(quest.campaignId),'1')}catch{}
  }
}
export function finishedCampaigns(storage) {
  const active=loadQuest(storage);
  return campaigns.filter(c=>{
    if(active.status==='complete'&&active.campaignId===c.id)return true;
    try{return storage?.getItem(completionKey(c.id))==='1'}catch{return false}
  }).map(c=>c.id);
}
export function loadQuest(storage) {
  try {
    const text=storage?.getItem(QUEST_STORAGE_KEY);
    const saved=text?restore(JSON.parse(text)):null;
    rememberFinish(storage,saved);
    return saved||createQuest();
  }
  catch{return createQuest();}
}
export function saveQuest(storage,state) {
  try {const safe=restore(state);if(!safe||!storage?.setItem)return false;storage.setItem(QUEST_STORAGE_KEY,JSON.stringify(safe));rememberFinish(storage,safe);return true;}
  catch{return false;}
}

// Read-only historical view, replayed from the recorded choices. The live quest
// is never rewound: score, mistakes and the current decision remain untouched.
export function reviewQuest(state, campaign, index) {
  campaign=questCampaign(campaign,state);
  if (!state || !campaign || state.campaignId !== campaign.id || !Number.isInteger(index) || index < 0 || index >= campaign.scenes.length || !state.completed.includes(campaign.scenes[index].id)) return null;
  let snapshot = createQuest(campaign.id,state.version);
  for (const attempt of state.attempts) {
    if (snapshot.status === 'resolved') snapshot = advanceQuest(snapshot, campaign);
    if (attempt.sceneId !== campaign.scenes[snapshot.index]?.id) return null;
    snapshot = chooseAction(snapshot, campaign, attempt.choiceId);
    if (snapshot.index === index && snapshot.status === 'resolved') return snapshot;
  }
  return null;
}
