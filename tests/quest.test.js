import {cellSteps} from '../src/cell-journey.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {QUEST_STORAGE_KEY,createQuest,chooseAction,advanceQuest,resetQuest,questSummary,loadQuest,saveQuest} from '../src/quest-engine.js';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)}};
const fullPath=(c,ending=c.scenes.at(-1).choices.find(x=>x.correct).ending.id)=>[...c.scenes,...cellSteps(c.id,ending)];
const solve=(campaign,ending)=>{let state=createQuest(campaign.id);for(const scene of fullPath(campaign,ending)){let choice=scene.choices.find(c=>c.ending?.id===ending)||scene.choices.find(c=>c.correct);state=chooseAction(state,campaign,choice.id);state=advanceQuest(state,campaign);}return state;};

test('five campaigns have six to nine base scenes before their three branch steps',()=>{
 assert.deepEqual(campaigns.map(c=>c.id),['starch','lactose','sucrose','protein','fat']);
 for(const c of campaigns){assert.ok(c.scenes.length>=6&&c.scenes.length<=9);assert.equal(new Set(c.scenes.map(s=>s.id)).size,c.scenes.length);
  for(const s of c.scenes){assert.equal(s.choices.length,3);assert.equal(new Set(s.choices.map(x=>x.id)).size,3);assert.ok(s.choices.some(x=>x.correct));assert.ok(s.choices.some(x=>!x.correct));for(const field of ['id','location','title','narrative','form','challenge','resultForm','success'])assert.ok(s[field]);for(const choice of s.choices)assert.ok(choice.feedback.length>30);}
 }
});
for(const campaign of campaigns){
 test(`${campaign.id}: every scene can be completed and never rewards a repeated success`,()=>{
  let state=createQuest(campaign.id);
  for(const scene of fullPath(campaign)){const input=JSON.stringify(state);const correct=scene.choices.find(c=>c.correct);const next=chooseAction(state,campaign,correct.id);assert.equal(JSON.stringify(state),input);assert.equal(next.status,'resolved');assert.equal(next.form,correct.resultForm||scene.resultForm);assert.strictEqual(chooseAction(next,campaign,correct.id),next);state=advanceQuest(next,campaign);}
  assert.equal(state.status,'complete');assert.equal(state.score,fullPath(campaign).length*100);assert.equal(state.completed.length,fullPath(campaign).length);assert.equal(questSummary(state,campaign).percent,100);assert.strictEqual(advanceQuest(state,campaign),state);
 });
 test(`${campaign.id}: all final alternatives remain biologically valid and produce distinct endings`,()=>{
  const endings=campaign.scenes.at(-1).choices.filter(c=>c.correct);assert.equal(endings.length,2);
  const states=endings.map(c=>solve(campaign,c.ending.id));assert.notEqual(states[0].form,states[1].form);assert.notEqual(questSummary(states[0],campaign).title,questSummary(states[1],campaign).title);
 });
 test(`${campaign.id}: saves restore between decisions, after success, and at completion`,()=>{
  const store=memory();let state=createQuest(campaign.id);assert.ok(saveQuest(store,state));assert.deepEqual(loadQuest(store),state);
  for(const scene of fullPath(campaign)){const wrong=scene.choices.find(c=>!c.correct);state=chooseAction(state,campaign,wrong.id);assert.ok(saveQuest(store,state));assert.deepEqual(loadQuest(store),state);state=chooseAction(state,campaign,scene.choices.find(c=>c.correct).id);assert.ok(saveQuest(store,state));assert.deepEqual(loadQuest(store),state);state=advanceQuest(state,campaign);assert.ok(saveQuest(store,state));assert.deepEqual(loadQuest(store),state);}
 });
}
test('wrong choice explains and keeps player at obstacle, with recoverable score',()=>{
 const c=campaigns[0];let state=createQuest();const originalForm=state.form;const wrong=c.scenes[0].choices.find(x=>!x.correct);const good=c.scenes[0].choices.find(x=>x.correct);
 for(let i=0;i<7;i++)state=chooseAction(state,c,wrong.id);
 assert.equal(state.index,0);assert.equal(state.status,'playing');assert.equal(state.form,originalForm);assert.equal(state.mistakes,7);assert.equal(state.score,0);assert.equal(state.feedback.correct,false);assert.strictEqual(advanceQuest(state,c),state);
 state=chooseAction(state,c,good.id);assert.equal(state.score,40);assert.equal(state.feedback.points,40);assert.equal(questSummary(state,c).errors.length,7);
});
test('one mistake costs twenty points only at the current scene',()=>{
 const c=campaigns[0];let s=createQuest();s=chooseAction(s,c,c.scenes[0].choices.find(x=>!x.correct).id);s=chooseAction(s,c,c.scenes[0].choices.find(x=>x.correct).id);assert.equal(s.score,80);s=advanceQuest(s,c);s=chooseAction(s,c,c.scenes[1].choices.find(x=>x.correct).id);assert.equal(s.score,180);
});
test('unknown choices, mismatched campaigns and early advance cannot change state',()=>{
 const s=createQuest();assert.strictEqual(chooseAction(s,campaigns[0],'unknown'),s);assert.strictEqual(chooseAction(s,campaigns[1],'brush'),s);assert.strictEqual(advanceQuest(s,campaigns[0]),s);assert.equal(createQuest('absent').campaignId,'starch');
});
test('reset creates independent clean state',()=>{
 const a=resetQuest('fat'),b=resetQuest('fat');a.attempts.push({});assert.equal(b.attempts.length,0);assert.equal(b.form,campaigns[4].startForm);assert.equal(b.score,0);
});
test('corrupt, absent, future and inconsistent saves recover safely',()=>{
 const store=memory();for(const text of ['{',JSON.stringify({version:2,campaignId:'starch',attempts:[]}),JSON.stringify({...createQuest(),index:8,status:'complete'}),JSON.stringify({...createQuest(),attempts:[{sceneId:'st-cell',choiceId:'energy'}]})]){store.setItem(QUEST_STORAGE_KEY,text);assert.deepEqual(loadQuest(store),createQuest());}
 assert.deepEqual(loadQuest(null),createQuest());assert.equal(saveQuest(null,createQuest()),false);assert.deepEqual(loadQuest({getItem(){throw Error('denied')}}),createQuest());assert.equal(saveQuest({setItem(){throw Error('quota')}},createQuest()),false);
});
test('stored score and labels cannot override replayed gameplay',()=>{
 const c=campaigns[0],store=memory();const s=chooseAction(createQuest(),c,c.scenes[0].choices.find(x=>x.correct).id);store.setItem(QUEST_STORAGE_KEY,JSON.stringify({...s,score:999999,form:'wrong',feedback:{text:'wrong'},mistakes:99}));const restored=loadQuest(store);assert.equal(restored.score,100);assert.equal(restored.mistakes,0);assert.equal(restored.form,c.scenes[0].resultForm);assert.notEqual(restored.feedback.text,'wrong');
});
test('sugar and fat narrative preserve critical transport distinctions',()=>{
 const starch=campaigns.find(c=>c.id==='starch'),sucrose=campaigns.find(c=>c.id==='sucrose'),fat=campaigns.find(c=>c.id==='fat'),protein=campaigns.find(c=>c.id==='protein');
 assert.ok(starch.scenes.some(s=>s.choices.some(c=>c.correct&&c.label.includes('SGLT1'))));
 assert.ok(sucrose.scenes.some(s=>s.choices.some(c=>c.correct&&c.label.includes('GLUT5'))));
 assert.ok(fat.scenes.some(s=>s.location==='lymph'));
 assert.ok(protein.scenes.some(s=>s.choices.some(c=>c.correct&&c.label.includes('PepT1'))));
 assert.ok(fat.scenes.find(s=>s.id==='fa-micelle').choices.find(c=>c.id==='whole').correct===false);
});

test('history replays completed choices without changing progress, scores or errors', async()=>{
 const {reviewQuest}=await import('../src/quest-engine.js');
 for(const c of campaigns){
  let live=createQuest(c.id);
  live=chooseAction(live,c,c.scenes[0].choices.find(x=>!x.correct).id);
  live=chooseAction(live,c,c.scenes[0].choices.find(x=>x.correct).id);
  live=advanceQuest(live,c);
  const original=JSON.stringify(live),old=reviewQuest(live,c,0);
  assert.equal(old.status,'resolved');assert.equal(old.score,80);assert.equal(old.mistakes,1);
  assert.equal(reviewQuest(live,c,1),null);assert.equal(reviewQuest(live,c,-1),null);assert.equal(reviewQuest(live,c,0.5),null);
  assert.strictEqual(chooseAction(old,c,c.scenes[0].choices.find(x=>x.correct).id),old);
  old.attempts[0].choiceId='mutated';assert.equal(JSON.stringify(live),original);
  const done=solve(c,c.scenes.at(-1).choices.filter(x=>x.correct).at(-1).ending.id);
  const last=reviewQuest(done,c,done.index);
  assert.equal(last.ending.id,done.ending.id);assert.equal(last.score,done.score);assert.equal(done.status,'complete');
 }
});
