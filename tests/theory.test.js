import {cellSteps} from '../src/cell-journey.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';

// Import after taking the snapshot: adding educational material must not rewrite
// the playable routes, their feedback, their choices or their alternative endings.
const originalCampaigns=structuredClone(campaigns);
const {introductions,lessons}=await import('../src/quest-theory.js');
const nonempty=(value,context)=>assert.ok(typeof value==='string'&&value.trim().length>0,context);

function checkLesson(data,id,{introduction=false}={}){
 assert.ok(data,`${id}: missing lesson`);
 nonempty(data.title,`${id}: title`);
 assert.equal(data.paragraphs.length,2,`${id}: context and explanation required`);
 for(const p of data.paragraphs){nonempty(p,`${id}: paragraph`);assert.ok(p.trim().split(/\s+/u).length>=12,`${id}: paragraph too short to explain a mechanism`);}
 assert.notEqual(data.paragraphs[0],data.paragraphs[1],`${id}: duplicated explanation`);
 assert.ok(data.paragraphs.join(' ').split(/\s+/u).length<=100,`${id}: lesson too long for the brief learning step`);
 assert.ok(data.chain.length>=(introduction?4:3)&&data.chain.length<=4,`${id}: missing causal sequence`);
 for(const step of data.chain)nonempty(step,`${id}: empty chain step`);
 assert.equal(new Set(data.chain).size,data.chain.length,`${id}: repeated chain steps`);
 assert.ok(data.terms.length>=1&&data.terms.length<=3,`${id}: glossary required`);
 for(const t of data.terms){nonempty(t.term,`${id}: glossary label`);nonempty(t.definition,`${id}: glossary explanation`);assert.notEqual(t.term,t.definition,`${id}: term without definition`);}
 assert.equal(new Set(data.terms.map(t=>t.term)).size,data.terms.length,`${id}: duplicate glossary entries`);
}

test('theory covers every campaign and every unique scene, without orphan lessons',()=>{
 const ids=campaigns.flatMap(c=>c.scenes.map(s=>s.id));
 assert.equal(new Set(ids).size,ids.length,'scene IDs must be globally unique for persistent reading progress');
 assert.deepEqual(Object.keys(introductions).sort(),campaigns.map(c=>c.id).sort());
 assert.deepEqual(Object.keys(lessons).sort(),[...ids].sort());
});

test('each introduction explains all four phases and each scene has a short complete lesson',()=>{
 for(const c of campaigns){
  const introduction=introductions[c.id];checkLesson(introduction,c.id,{introduction:true});
  for(const [i,phase] of ['Пищеварение','Всасывание','Транспорт','Клеточное использование'].entries())assert.ok(introduction.chain[i].includes(phase),`${c.id}: missing ${phase}`);
  for(const s of c.scenes){const data=lessons[s.id];checkLesson(data,s.id);
   const answerText=s.choices.filter(x=>x.correct).flatMap(x=>[x.label,x.feedback]);
   for(const p of data.paragraphs)assert.ok(!answerText.includes(p),`${s.id}: lesson only repeats an answer verbatim`);
  }
 }
});

test('loading theory preserves all scene and choice data, feedback and alternative endings',()=>{
 assert.deepEqual(campaigns,originalCampaigns);
 for(const c of campaigns){
  for(const ending of c.scenes.at(-1).choices.filter(x=>x.correct)){
   let state=createQuest(c.id);
   const path=[...c.scenes,...cellSteps(c.id,ending.ending.id)];
   for(const s of path){
    assert.ok(s.lesson||lessons[s.id]);
    const choice=s===c.scenes.at(-1)?ending:s.choices.find(x=>x.correct);
    state=chooseAction(state,c,choice.id);
    assert.equal(state.status,'resolved');
    assert.equal(state.feedback.text,choice.feedback);
    assert.equal(state.form,choice.resultForm||s.resultForm);
    state=advanceQuest(state,c);
   }
   assert.equal(state.status,'complete');
   assert.equal(state.completed.length,path.length);
   assert.equal(state.score,path.length*100);
  }
 }
});
