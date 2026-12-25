import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {expeditionGraph} from '../src/expedition/routes.js';
import {createQuest,questCampaign,chooseAction,advanceQuest,reviewQuest,questSummary,saveQuest,loadQuest,finishedCampaigns} from '../src/quest-engine.js';

for(const campaign of campaigns)test('Expedition, all paths and replay: '+campaign.id,()=>{
 const {scenes}=expeditionGraph(campaign.id);
 const seen=new Set(),ends=[];
 function play(state){
  const scene=questCampaign(campaign,state).scenes[state.index];
  assert.ok(scene&&!state.completed.includes(scene.id));
  seen.add(scene.id);
  for(const text of [scene.title,scene.challenge,...scene.lesson.paragraphs,...scene.choices.flatMap(c=>[c.label,c.feedback])]){
   assert.ok(text&&!/undefined|null|firstMouth|firstStomach/.test(text),scene.id);
  }
  for(const choice of scene.choices){
   const next=chooseAction(state,campaign,choice.id);
   if(!choice.correct){
    assert.equal(next.mistakes,state.mistakes+1);
    assert.equal(next.score,state.score);
    assert.equal(next.status,'playing');
    continue;
   }
   assert.equal(next.status,'resolved');
   assert.equal(next.score,state.score+100);
   const advanced=advanceQuest(next,campaign);
   if(choice.next){assert.equal(advanced.status,'playing');play(advanced);continue}
   assert.equal(advanced.status,'complete');
   const summary=questSummary(advanced);
   assert.equal(summary.score,summary.maxScore);
   assert.equal(summary.percent,100);
   ends.push(summary.ending);
   const values=new Map();
   const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
   assert.ok(saveQuest(storage,advanced));
   assert.deepEqual(loadQuest(storage),advanced);
   assert.deepEqual(finishedCampaigns(storage),[campaign.id]);
   for(const [i,key] of advanced.completed.entries()){
    const snapshot=reviewQuest(advanced,campaign,i);
    assert.equal(snapshot.completed.at(-1),key);
    assert.equal(snapshot.status,'resolved');
   }
  }
 }
 play(createQuest(campaign.id,2));
 assert.deepEqual([...seen].sort(),Object.keys(scenes).sort());
 const expected={protein:['energy','synthesis'],fat:['energy','storage']}[campaign.id]||['adipose','brain','energy','liver','muscle'];
 assert.deepEqual(ends.sort(),expected);
});
