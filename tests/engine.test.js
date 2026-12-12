import test from 'node:test';
import assert from 'node:assert/strict';
import { getRouteSteps, validateSequence, scoreQuiz, createInitialState, loadState, saveState, shuffle, STORAGE_KEY } from '../src/engine.js';

const descriptions = {
  A4: 'Завершающий гидролиз создаёт глюкозу до входа через SGLT1.',
  A5: 'Сначала апикальная мембрана и вход, затем базолатеральная мембрана и выход.',
  A8: 'Воротная вена несёт кровь кишечника к печени.',
  A9: 'Портальный транспорт проходит печень до общего кровотока.',
  E1: 'Гликолиз идёт в цитозоле и образует пируват перед митохондриальными этапами.',
};
const step = id => ({ id, title: `Этап ${id}`, explanation: descriptions[id] || `Объяснение ${id}` });
const route = { id: 'starch', steps: Array.from({ length: 10 }, (_, index) => step(`A${index}`)), branches: [
  { id: 'energy', name: 'Энергия', steps: ['T', 'C', 'E1', 'E2', 'E3'].map(step) },
  { id: 'liver', name: 'Запас печени', steps: ['L'].map(step) },
  { id: 'muscle', name: 'Запас мышцы', steps: ['T', 'C', 'G'].map(step) },
] };
const ids = branch => getRouteSteps(route, branch).map(item => item.id);
const memory = raw => ({ value: raw, getItem(key) { assert.equal(key, STORAGE_KEY); return this.value; }, setItem(key, value) { assert.equal(key, STORAGE_KEY); this.value = value; } });

for (const branch of ['energy', 'liver', 'muscle']) {
  test(`accepts the complete ${branch} route`, () => assert.equal(validateSequence(route, branch, ids(branch)).ok, true));
}
test('defaults to first branch and returns a separate array', () => {
  assert.deepEqual(getRouteSteps(route), getRouteSteps(route, 'energy'));
  const steps = getRouteSteps(route); steps.pop();
  assert.equal(getRouteSteps(route).length, 15);
});
test('unknown branch is a recoverable selection error', () => {
  assert.deepEqual(getRouteSteps(route, 'unknown'), []);
  assert.equal(validateSequence(route, 'unknown', ids('energy')).kind, 'branch');
});
for (const [missing, reason] of [['A4', /гидролиз/], ['A8', /Воротная/], ['A9', /Портальный/]]) {
  test(`missing ${missing} has its own biological explanation`, () => {
    const result = validateSequence(route, 'energy', ids('energy').filter(id => id !== missing));
    assert.equal(result.kind, 'missing'); assert.equal(result.expectedId, missing); assert.match(result.message, reason);
  });
}
test('reversed enterocyte membranes are an order error', () => {
  const input = ids('energy'); [input[5], input[6]] = [input[6], input[5]];
  const result = validateSequence(route, 'energy', input);
  assert.equal(result.kind, 'order'); assert.match(result.message, /апикальная.*базолатеральная/);
});
test('duplicate enzyme card is a model error, not a biological absolute', () => {
  const input = ids('energy'); input.splice(4, 0, 'A3');
  const result = validateSequence(route, 'energy', input);
  assert.equal(result.kind, 'duplicate'); assert.match(result.message, /в организме процессы могут повторяться/);
});
test('respiration before glycolysis explains the expected cytosolic step', () => {
  const input = ids('energy'); [input[12], input[14]] = [input[14], input[12]];
  const result = validateSequence(route, 'energy', input);
  assert.equal(result.kind, 'order'); assert.match(result.message, /цитозоле/);
});
test('valid alternative ending differs from biological error', () => {
  const result = validateSequence(route, 'energy', ids('muscle'));
  assert.equal(result.kind, 'branch'); assert.match(result.message, /не биологическая ошибка/);
});
test('two stores cannot be merged into one compulsory ending', () => {
  const result = validateSequence(route, 'energy', [...ids('muscle'), 'L']);
  assert.equal(result.kind, 'mixed-branches'); assert.match(result.message, /Разделите место запаса/);
});
test('unknown, empty, and invalid input do not throw', () => {
  assert.equal(validateSequence(route, 'energy', ['FOREIGN']).kind, 'unknown');
  assert.equal(validateSequence(route, 'energy', []).kind, 'empty');
  assert.equal(validateSequence(route, 'energy', null).kind, 'invalid');
  assert.equal(validateSequence(null, 'energy', []).kind, 'invalid');
});
test('checks stable IDs independently of label spelling', () => {
  const relabelled = { ...route, steps: route.steps.map(item => ({ ...item, title: 'Другая орфография' })) };
  assert.equal(validateSequence(relabelled, 'energy', ids('energy')).ok, true);
});
test('shortened agreed configuration does not expect omitted A7', () => {
  const shorter = { ...route, steps: route.steps.filter(item => item.id !== 'A7') };
  assert.equal(validateSequence(shorter, 'energy', ids('energy').filter(id => id !== 'A7')).ok, true);
});
test('quiz counts only valid answers and reports unanswered items', () => {
  const quiz = [0, 1, 2].map(id => ({ id: `q${id}`, question: `Q${id}`, options: ['a', 'b'], answer: 0, explanation: `E${id}` }));
  const result = scoreQuiz(quiz, { q0: 0, q1: 1, q2: 99 });
  assert.deepEqual({ correct: result.correct, answered: result.answered, percent: result.percent }, { correct: 1, answered: 2, percent: 33 });
  assert.equal(result.errors[0].unanswered, false); assert.equal(result.errors[1].unanswered, true);
  assert.equal(scoreQuiz([], {}).percent, 0);
});
test('new states have independent mutable maps', () => {
  const first = createInitialState(); first.answers.q0 = 1;
  assert.deepEqual(createInitialState().answers, {});
});
test('roundtrips work and reflection through storage', () => {
  const store = memory(null); const state = createInitialState();
  Object.assign(state, { routeId: 'fat', branchId: 'storage', view: 'results', stepIndex: 3, reflection: 'Мой вывод', reflectionChecked: true });
  state.sequences['starch:energy'] = ids('energy'); state.answers.q1 = 1;
  state.routeResults['starch:energy'] = { ok: true, message: 'Верно' }; state.experimentResults.e1 = { answer: 0, checked: true };
  assert.equal(saveState(store, state), true); assert.deepEqual(loadState(store), state);
});
test('corrupt, future and absent saves safely reset', () => {
  for (const raw of [null, '{broken', 'null', '[]', '{"version":2}', 'x'.repeat(1000001)]) assert.deepEqual(loadState(memory(raw)), createInitialState());
});
test('unavailable and quota-limited storage never crashes the app', () => {
  const blocked = { getItem() { throw Error('denied'); }, setItem() { throw Error('quota'); } };
  assert.deepEqual(loadState(blocked), createInitialState()); assert.equal(saveState(blocked, createInitialState()), false);
});
test('malformed stored values are normalized without prototype pollution', () => {
  const raw = '{"version":1,"view":"malicious","routeId":"other","stepIndex":-1,"sequences":{"good":["A0"],"bad":[12],"__proto__":{"polluted":true}},"answers":{"q1":0,"q2":"0","q3":-1},"routeResults":{"x":{"__proto__":{"polluted":true},"ok":true}},"reflection":42,"reflectionChecked":"true"}';
  const result = loadState(memory(raw));
  assert.equal(result.view, 'learn'); assert.equal(result.routeId, 'starch'); assert.equal(result.stepIndex, 0);
  assert.deepEqual(result.sequences, { good: ['A0'] }); assert.deepEqual(result.answers, { q1: 0 });
  assert.deepEqual(result.routeResults, { x: { ok: true } }); assert.equal(result.reflection, '');
  assert.equal(result.reflectionChecked, false); assert.equal({}.polluted, undefined);
});
test('shuffle preserves membership and leaves the original untouched', () => {
  const original = ['A', 'B', 'C', 'D']; const result = shuffle(original);
  assert.deepEqual([...result].sort(), original); assert.deepEqual(original, ['A', 'B', 'C', 'D']); assert.notEqual(result, original);
});

test('quiz review is opt-in, preserved on reload and absent in older saves',()=>{
 const store=memory(null),state=createInitialState();
 state.answers.q1=1;
 delete state.quizChecked;
 saveState(store,state);
 assert.equal(loadState(store).quizChecked,false);
 assert.equal(loadState(store).answers.q1,1);
 state.quizChecked=true;
 saveState(store,state);
 assert.equal(loadState(store).quizChecked,true);
});
