import test from 'node:test';
import assert from 'node:assert/strict';
import {routeTree} from '../src/atlas/segments.js';
import {campaigns} from '../src/quest-data.js';

const routes=Object.fromEntries(campaigns.map(c=>[c.id,routeTree(c)]));
function layers(branch){return branch.steps.flatMap(step=>step.parts)}

for(const id of ['starch','lactose','sucrose']){
 test(id+' follows glucose through four tissue choices',()=>{
  const {brain,muscle,liver,adipose}=routes[id].steps.at(-1).choices;
  assert.deepEqual(layers(brain),['system','brain','barrier','neuron','neuronATP','brainGas','lungs']);
  assert.deepEqual(layers(adipose),['system','sugarFat','adipose','fatGLUT','backbone','tag','drop']);
  assert.deepEqual(layers(liver),['hepatic','hepaticUse']);
  const {energy,reserve}=muscle.steps.at(-1).choices;
  assert(layers(energy).includes('muscleGas'));
  assert(layers(reserve).includes('glycogen'));
  assert(!layers(reserve).includes('hepatic'))
 })
}

test('fatty acids and glucose contribute to the same store through different routes',()=>{
 const {energy,storage}=routes.fat.steps.at(-1).choices;
 assert(layers(routes.fat).includes('lymph'));
 assert.deepEqual(layers(storage),['adipose','fatStore','tag','drop','release']);
 assert(layers(energy).includes('oxidation'));
 assert(!layers(energy).includes('neuron'))
});

test('excess amino nitrogen reaches the liver and kidneys only in the breakdown example',()=>{
 const {energy,synthesis}=routes.protein.steps.at(-1).choices;
 assert(layers(routes.protein).includes('muscleCell'));
 assert.deepEqual(layers(energy).filter(k=>['nitrogen','hepatocyte','urea','kidneys'].includes(k)),['nitrogen','hepatocyte','urea','kidneys']);
 assert(layers(synthesis).includes('ribosome'));
 assert(!layers(synthesis).includes('urea'))
});
