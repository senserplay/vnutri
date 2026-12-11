import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {getCellFate,metabolicProducts,metabolismSources} from '../src/metabolism.js';
import {quiz} from '../src/content.js';
import {scoreQuiz} from '../src/engine.js';

test('every playable ending resolves to a sourced cell fate, unsupported endings do not guess',()=>{
  const productIds=new Set(metabolicProducts.map(p=>p.id));
  for(const c of campaigns){
    for(const choice of c.scenes.at(-1).choices.filter(x=>x.correct)){
      const fate=getCellFate(c.id,choice.ending.id);
      assert.ok(fate,`${c.id}/${choice.ending.id}`);
      assert.ok(fate.cell&&fate.title&&fate.note);
      assert.ok(['sequence','parallel'].includes(fate.flow));
      assert.ok(fate.steps.length>=2);
      for(const id of fate.products)assert.ok(productIds.has(id),id);
      for(const step of fate.steps)assert.ok(step.title&&step.text);
    }
  }
  for(const product of metabolicProducts){
    assert.ok(product.formed&&product.use&&product.destination);
    for(const id of product.sourceIds)assert.equal(new URL(metabolismSources[id].url).protocol,'https:');
  }
  assert.equal(getCellFate('fat','muscle'),null);
  assert.equal(getCellFate('unknown','energy'),null);
});

test('energy finales separate carbon disposal from nitrogen disposal and local ATP use',()=>{
  for(const c of campaigns){
    const fate=getCellFate(c.id,'energy');
    assert.equal(fate.flow,'parallel','product directions must not look like ATP becoming CO2');
    assert.ok(fate.steps.some(s=>s.destination==='lungs'));
    assert.equal(fate.steps.some(s=>s.destination==='kidneys'),c.id==='protein');
    assert.ok(fate.products.includes('atp'));
  }
  for(const c of campaigns){
    const final=c.scenes.at(-1).choices.find(x=>x.correct&&x.ending.id!=='energy');
    const fate=getCellFate(c.id,final.ending.id);
    assert.ok(!fate.steps.some(s=>s.destination==='lungs'||s.destination==='kidneys'),'storage and synthesis must not force immediate disposal');
  }
});

test('rendering one fate cannot mutate another campaign or later reads',()=>{
  const original=getCellFate('starch','energy');
  const editable=getCellFate('starch','energy');
  editable.steps[0].title='changed';
  editable.products.push('urea');
  assert.deepEqual(getCellFate('starch','energy'),original);
  assert.equal(getCellFate('lactose','energy').steps[0].title,original.steps[0].title);
});

test('new cell-fate questions count toward complete results and explain incorrect attempts',()=>{
  const answers=Object.fromEntries(quiz.map(q=>[q.id,q.answer]));
  assert.equal(scoreQuiz(quiz,answers).percent,100);
  for(const id of ['q13','q14']){
    const question=quiz.find(q=>q.id===id);
    assert.ok(question);
    const incomplete={...answers};delete incomplete[id];
    assert.equal(scoreQuiz(quiz,incomplete).answered,quiz.length-1);
    const wrong={...answers,[id]:(question.answer+1)%question.options.length};
    const score=scoreQuiz(quiz,wrong);
    assert.equal(score.correct,quiz.length-1);
  }
});
