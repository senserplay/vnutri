import {cellSteps} from '../src/cell-journey.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {campaigns} from '../src/quest-data.js';
import {createQuest,chooseAction,advanceQuest} from '../src/quest-engine.js';
import {renderQuestMap,getTokenPosition,choicePath,mapActions,tokenCompartment,mapContext} from '../src/quest-map.js';
import {actionSpecs} from '../src/quest-actions.js';
const landmarks=Object.fromEntries(['mouth','stomach','intestine','enterocyte','blood','liver','lymph','cell'].map((id,i)=>[id,{x:10+i*10,y:10+i*8,name:id}]));
const render=(campaign,quest,learning=false)=>renderQuestMap({campaign,quest,learning,landmarks,symbol:k=>`<i>${k}</i>`,escape:x=>String(x)});
function reach(c,id){let q=createQuest(c.id);while(c.scenes[q.index].id!==id)q=advanceQuest(chooseAction(q,c,c.scenes[q.index].choices.find(x=>x.correct).id),c);return q}
test('map conceals future stops and removes choices while reading',()=>{const c=campaigns[0],q=createQuest(c.id),html=render(c,q,true);assert.ok(html.includes('data-node="mouth"'));assert.ok(!html.includes('data-node="liver"'));assert.ok(!html.includes('data-choice='));assert.equal((render(c,q).match(/data-choice=/g)||[]).length,3)});
test('all 120 actions have explicit semantics and only displacement has a dotted route',()=>{let count=0;for(const c of campaigns)for(const s of c.scenes){assert.deepEqual(Object.keys(actionSpecs[s.id]).sort(),s.choices.map(x=>x.id).sort());const q=reach(c,s.id),html=render(c,q);assert.equal((html.match(/data-choice=/g)||[]).length,3);for(const n of mapActions(s,landmarks)){count++;assert.ok(['travel','membrane','transform'].includes(n.kind));assert.equal(!!choicePath(s,n.choice,landmarks,n.point),n.kind!=='transform')}}assert.equal(count,120)});
test('every correct moving action arrives at its selected endpoint; wrong actions never move',()=>{for(const c of campaigns)for(const s of c.scenes){const q=reach(c,s.id),before=getTokenPosition(c,q,landmarks);for(const n of mapActions(s,landmarks)){const next=chooseAction(q,c,n.choice.id),after=getTokenPosition(c,next,landmarks);if(!n.choice.correct||n.kind==='transform')assert.deepEqual(after,before,s.id+'/'+n.choice.id);else {assert.equal(after.x,n.point.x);assert.equal(after.y,n.point.y)}if(n.choice.correct&&n.kind==='membrane')assert.notEqual(tokenCompartment(c,next),tokenCompartment(c,q))}}});
test('absorption and intracellular scenes use enlarged compartment diagrams',()=>{for(const c of campaigns)for(const s of c.scenes){if(s.location==='enterocyte'||s.id==='fa-micelle')assert.equal(mapContext(s).kind,'absorption');if(s.location==='cell')assert.equal(mapContext(s).kind,'cell')}const c=campaigns.find(x=>x.id==='fat'),q=reach(c,'fa-micelle'),next=chooseAction(q,c,'components');assert.equal(tokenCompartment(c,q),'intestinal-lumen');assert.equal(tokenCompartment(c,next),'enterocyte-cytosol')});
test('lipid unloading distinguishes delivered fatty acids from particle remnants',()=>{const c=campaigns.find(x=>x.id==='fat'),q=chooseAction(reach(c,'fa-lpl'),c,'lpl'),html=render(c,q);assert.ok(html.includes('Жирные кислоты'));assert.ok(html.includes('Остаток хиломикрона'));assert.ok(html.includes(`--ex:${landmarks.cell.x}%`));assert.ok(html.includes(`--ex:${landmarks.liver.x}%`))});

test('all moving paths end at the selected point, including non-default landmarks',()=>{
 for(const c of campaigns)for(const s of c.scenes)for(const n of mapActions(s,landmarks)){
  if(n.kind==='transform')continue;
  const coordinates=choicePath(s,n.choice,landmarks,n.point).match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.deepEqual(coordinates.slice(-2),[n.point.x*10,n.point.y*6],`${s.id}/${n.choice.id}`);
 }
});
test('history is read-only and shows the previous choice instead of advancing',()=>{
 const c=campaigns[0],q=chooseAction(createQuest(c.id),c,'amylase');
 const html=renderQuestMap({campaign:c,quest:q,review:true,landmarks,symbol:()=>'',escape:String});
 assert.ok(html.includes('Ранее выбранное действие'));
 assert.ok(!html.includes('data-action="next"'));
 assert.ok(!html.includes('data-choice='));
 assert.ok(html.includes('draggable="false"'));
});
test('anatomical structures and local secretions are explicitly named',()=>{
 const c=campaigns[0],html=render(c,reach(c,'st-amylase'));
 for(const name of ['Поджелудочная железа','Двенадцатиперстная','Тощая кишка','Подвздошная кишка','Толстая кишка'])assert.ok(html.includes(name),name);
 assert.ok(html.includes('data-secretion="pancreatic"'));
 const fat=campaigns.find(c=>c.id==='fat'),bile=render(fat,reach(fat,'fa-bile'));
 assert.ok(bile.includes('Жёлчный пузырь'));
 assert.ok(bile.includes('data-secretion="bile"'));
 assert.ok(render(c,reach(c,'st-portal')).includes('Воротная вена'));
 assert.ok(render(c,reach(c,'st-entry')).includes('Ядро'));
});
test('choosing a cell branch does not preview the answers or prematurely end the quest',()=>{
 for(const c of campaigns){const q=chooseAction(reach(c,c.scenes.at(-1).id),c,'energy'),html=render(c,q);
  assert.ok(html.includes('К клеточному финалу'));
  assert.ok(!html.includes('Завершить экспедицию'));
  assert.ok(!html.includes('qmap-fate-steps'));
 }
});

test('Cell atlas offers equal paths; only a chosen transfer leaves a trail',()=>{
 const transfers=new Set(['cell-ribosome','cell-lipid-drop','cell-carbon','cell-urea','cell-carbon-work']);
 const tested=new Set();
 for(const c of campaigns)for(const branch of c.scenes.at(-1).choices.filter(x=>x.correct)){
  let q=advanceQuest(chooseAction(reach(c,c.scenes.at(-1).id),c,branch.id),c);
  for(const s of cellSteps(c.id,branch.ending.id)){
   const active=render(c,q),origin=getTokenPosition(c,q,landmarks),moving=transfers.has(s.id);
   assert.equal((active.match(/data-choice-id=/g)||[]).length,3,s.id);
   assert.equal((active.match(/data-link="action"/g)||[]).length,moving?0:3);
   assert.equal((active.match(/data-link="travel"/g)||[]).length,moving?3:0);
   assert.equal(active.includes('data-local'),!moving);
   if(s.route)assert.match(active,/circulation-atlas\.svg/);
   for(const action of mapActions(s,landmarks)){
    const after=chooseAction(q,c,action.choice.id);
    const point=getTokenPosition(c,after,landmarks);
    if(!action.choice.correct||!moving)assert.deepEqual(point,origin);
    if(!moving){
     const markup=render(c,after);
     assert.equal((markup.match(/data-link="action"/g)||[]).length,action.choice.correct?1:3);
     assert.ok(markup.includes('data-choice-id="'+action.choice.id+'"'));
     assert.equal(choicePath(s,action.choice,landmarks),'');
     continue;
    }
    tested.add(s.id);
    const line=choicePath(s,action.choice,landmarks);
    const coords=line.match(/-?\d+(?:\.\d+)?/g).map(Number);
    assert.deepEqual(coords.slice(0,2),[origin.x*10,origin.y*6]);
    assert.deepEqual(coords.slice(-2),[action.point.x*10,action.point.y*6]);
    assert.notDeepEqual(action.point,origin);
    const html=render(c,after);
    assert.equal((html.match(/data-choice-id=/g)||[]).length,action.choice.correct?1:3);
    if(action.choice.correct){
     assert.deepEqual(point,action.point);
     assert.ok(html.includes('data-choice-id="'+action.choice.id+'" d="'+line+'"'));
     if(action.destination==='lungs')assert.match(after.form,/^CO₂/);
    }
   }
   q=advanceQuest(chooseAction(q,c,s.choices.find(x=>x.correct).id),c);
  }
 }
 assert.deepEqual(tested,transfers);
});
