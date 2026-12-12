import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {cellSteps,cellSceneIds} from '../src/cell-journey.js';
import {createQuest,chooseAction,advanceQuest,reviewQuest,loadQuest,saveQuest,
  questCampaign,questLength,isClassicFinish,continueClassic,questSummary} from '../src/quest-engine.js';

const restore=q=>loadQuest({getItem:()=>JSON.stringify(q)});
for(const c of campaigns)for(const choice of c.scenes.at(-1).choices.filter(x=>x.correct)){
 test(c.id+' / '+choice.ending.id+': save migration, mistakes, history and completion',()=>{
  let q=createQuest(c.id);
  for(const s of c.scenes.slice(0,-1)){
   q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
  }
  q=chooseAction(q,c,choice.id);
  assert.deepEqual(restore(q),q);
  const old=restore({...q,status:'complete',score:999999,form:'old result'});
  assert.ok(isClassicFinish(old));
  assert.equal(questSummary(old).percent,100);
  assert.equal(old.score,c.scenes.length*100);
  assert.equal(old.ending.id,choice.ending.id);
  const steps=cellSteps(c.id,old.ending.id);
  assert.equal(steps.length,3);
  assert.equal(questLength(c,q),c.scenes.length+3);
  q=advanceQuest(q,c);
  assert.deepEqual(continueClassic(old),q);
  assert.equal(old.status,'complete');
  const projected=questCampaign(c,q);
  assert.equal(questCampaign(projected,q).scenes.length,c.scenes.length+3);
  for(const [i,s] of steps.entries()){
   assert.equal(s.cellStep,i+1);
   assert.equal(s.id,projected.scenes[q.index].id);
   assert.equal(s.choices.length,3);
   assert.equal(s.choices.filter(x=>x.correct).length,1);
   assert.deepEqual(q,restore(q));
   const wrong=s.choices.find(x=>!x.correct);
   q=chooseAction(q,c,wrong.id);
   assert.equal(q.status,'playing');
   assert.deepEqual(restore(q),q);
   assert.equal(saveQuest({setItem:()=>{}},{...q,attempts:[...q.attempts,{sceneId:'cell-forged',choiceId:'bad'}]}),false);
   q=chooseAction(q,c,s.choices.find(x=>x.correct).id);
   assert.deepEqual(restore(q),q);
   assert.equal(q.ending.id,old.ending.id);
   assert.equal(q.status,'resolved');
   const snapshot=q;
   q=advanceQuest(q,c);
   assert.deepEqual(reviewQuest(q,c,snapshot.index),snapshot);
  }
  assert.equal(q.status,'complete');
  assert.equal(isClassicFinish(q),false);
  assert.equal(continueClassic(q),q);
  assert.deepEqual(restore(q),q);
  assert.equal(questSummary(q).percent,100);
  assert.equal(q.score,old.score+240);
  assert.equal(q.mistakes,3);
  assert.equal(questSummary(q).errors.length,3);
 });
}

test('Glucose is shared; routes to elimination trace separate products',()=>{
 assert.deepEqual(cellSteps('sucrose','energy'),cellSteps('starch','energy'));
 assert.deepEqual(cellSteps('lactose','muscle'),cellSteps('starch','muscle'));
 assert.deepEqual(cellSteps('starch','store'),[]);
 assert.deepEqual(cellSteps('fat','muscle'),[]);
 assert.equal(cellSceneIds.length,16);
 for(const [id,dest] of [['starch','lungs'],['fat','lungs'],['protein','kidneys']]){
  const s=cellSteps(id,'energy').at(-1);
  assert.ok(s.route);
  const x=s.choices.find(x=>x.correct);
  assert.equal(x.id,dest);
  assert.equal(s.specs[x.id].destination,dest);
 }
});
