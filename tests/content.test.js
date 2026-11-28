import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, quiz, experiments, comparison, sources } from '../src/content.js';
import { getRouteSteps, validateSequence, scoreQuiz } from '../src/engine.js';

test('complete module has five required routes and three comparison groups', () => {
  assert.deepEqual(routes.map(route => route.id).sort(), ['fat', 'lactose', 'protein', 'starch', 'sucrose']);
  assert.equal(comparison.length, 3);
});
for (const route of routes) {
  for (const branch of route.branches) {
    test(`${route.id}/${branch.id}: complete, unique, meaningful, accepted sequence`, () => {
      const steps = getRouteSteps(route, branch.id);
      assert.ok(steps.length >= 5);
      assert.equal(new Set(steps.map(step => step.id)).size, steps.length);
      for (const step of steps) {
        for (const field of ['id', 'title', 'place', 'substance', 'process', 'result', 'explanation']) assert.equal(typeof step[field], 'string', `${step.id}.${field}`);
        assert.ok(['digestion', 'absorption', 'transport', 'cell'].includes(step.phase));
      }
      assert.equal(validateSequence(route, branch.id, steps.map(step => step.id)).ok, true);
      const missing = validateSequence(route, branch.id, steps.slice(1).map(step => step.id));
      assert.equal(missing.kind, 'missing');
      assert.ok(missing.message.includes(steps[0].explanation));
    });
  }
}
test('quiz has minimum six questions, valid keys and explanatory feedback', () => {
  assert.ok(quiz.length >= 6);
  assert.equal(new Set(quiz.map(q => q.id)).size, quiz.length);
  for (const q of quiz) {
    assert.ok(q.options.length >= 2); assert.ok(q.answer >= 0 && q.answer < q.options.length);
    assert.ok(q.explanation.length > 20);
  }
  assert.equal(scoreQuiz(quiz, Object.fromEntries(quiz.map(q => [q.id, q.answer]))).percent, 100);
  assert.equal(scoreQuiz(quiz, {}).answered, 0);
});
test('experiments have a referenced route, valid prediction and explicit model limits', () => {
  assert.ok(experiments.length >= 1);
  assert.equal(new Set(experiments.map(e => e.id)).size, experiments.length);
  for (const e of experiments) {
    assert.ok(routes.some(route => route.id === e.routeId));
    for (const field of ['condition', 'normal', 'changed', 'reason', 'prediction', 'limitation']) assert.ok(e[field].length > 15, `${e.id}.${field}`);
    assert.ok(e.answer >= 0 && e.answer < e.options.length);
  }
});
test('source entries use usable HTTPS links', () => {
  assert.ok(sources.length >= 3);
  for (const source of sources) assert.equal(new URL(source.url).protocol, 'https:');
});
