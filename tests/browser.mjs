/** Run with server on 4173: PLAYWRIGHT_MODULE=/absolute/playwright/index.mjs node tests/browser.mjs */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { routes, quiz, experiments } from '../src/content.js';
import { getRouteSteps } from '../src/engine.js';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseURL = process.env.TEST_BASE_URL || 'http://localhost:4173/?mode=lab';
const browser = await chromium.launch({ headless: true, channel: process.env.TEST_BROWSER_CHANNEL || 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
const page = await context.newPage();
const failures = [], passes = [], errors = [], screenshots = [], failedRequests = [];
page.on('pageerror', error => errors.push(error.message));
page.on('requestfailed', request => failedRequests.push(request.url()));
page.on('response', response => { if(response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`); });
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
await mkdir('docs/qa', { recursive: true });
const check = async (name, fn) => {
  try { await fn(); passes.push(name); console.log('PASS', name); }
  catch (error) { failures.push({ name, error: error.message }); console.error('FAIL', name, error.message); }
};
const nav = view => page.locator(`[data-view="${view}"]`).click();
const action = async name => {
 await page.locator(`[data-action="${name}"]`).first().click();
 if(name==='clear-build')await page.locator('.quiz-reset [value="reset"]').click();
};
const persisted = () => page.evaluate(() => JSON.parse(localStorage.getItem('nutrient-lab-v1')));
const capture = async name => { const path = `docs/qa/${name}.png`; await page.screenshot({ path, fullPage: true }); screenshots.push(path); };
try {
  await page.goto(baseURL); await page.waitForLoadState('networkidle');
  await check('Initial learning view renders all five routes and labelled interactive nodes', async () => {
    assert.equal(await page.locator('[data-route]').count(), 5);
    assert.equal(await page.locator('.diagram [data-step]').count(), 15);
    assert.match(await page.locator('h1').innerText(), /свой путь/);
    assert.equal(await page.locator('[data-action="prev"]').isDisabled(), true);
  });
  await check('Next/back and keyboard diagram navigation work', async () => {
    await action('next'); assert.match(await page.locator('.step-count').innerText(), /Этап 2 /);
    await action('prev'); assert.match(await page.locator('.step-count').innerText(), /Этап 1 /);
    await page.locator('.diagram [data-step="5"]').focus(); await page.keyboard.press('Enter');
    assert.match(await page.locator('.step-count').innerText(), /Этап 6 /);
    await page.locator('.diagram [data-step="0"]').click();
  });
  await capture('desktop-learn');
  await check('All 13 nutrient branches render and preserve phase labels', async () => {
    for (const route of routes) {
      await page.locator(`[data-route="${route.id}"]`).click();
      for (const branch of route.branches) {
        await page.locator('#branch-select').selectOption(branch.id);
        assert.equal(await page.locator('.diagram [data-step]').count(), getRouteSteps(route, branch.id).length);
        await page.locator('.diagram [data-step]').last().click();
        assert.equal(await page.locator('.step-title').innerText(), getRouteSteps(route, branch.id).at(-1).title);
      }
    }
    await page.locator('[data-route="starch"]').click();
  });
  await nav('build');
  await check('Empty and incomplete routes give explanatory feedback', async () => {
    await action('validate'); assert.match(await page.locator('.feedback').innerText(), /Добавьте карточки/);
    await page.locator('[data-add="A0"]').click(); await action('validate');
    assert.match(await page.locator('.feedback').innerText(), /Не хватает этапа/);
    assert.equal((await persisted()).routeResults['starch:energy'].ok, false);
  });
  await check('Reorder/remove/clear controls update actual state', async () => {
    await page.locator('[data-add="A1"]').click();
    await page.locator('[data-move="1"][data-direction="-1"]').click();
    assert.deepEqual((await persisted()).sequences['starch:energy'], ['A1', 'A0']);
    await page.locator('[data-remove="0"]').click();
    assert.deepEqual((await persisted()).sequences['starch:energy'], ['A0']);
    await action('clear-build'); assert.deepEqual((await persisted()).sequences['starch:energy'], []);
  });
  await check('Every complete route can be assembled and accepted through UI', async () => {
    for (const route of routes) {
      await page.locator(`[data-route="${route.id}"]`).click();
      for (const branch of route.branches) {
        await page.locator('#branch-select').selectOption(branch.id);
        if (await page.locator('.sequence-item').count()) await action('clear-build');
        for (const step of getRouteSteps(route, branch.id)) await page.locator(`[data-add="${step.id}"]`).click();
        await action('validate');
        assert.equal((await persisted()).routeResults[`${route.id}:${branch.id}`].ok, true, `${route.id}/${branch.id}`);
      }
    }
    await page.locator('[data-route="starch"]').click();
  });
  await check('Drag and drop changes the sequence and can be reversed', async () => {
    await page.locator('[data-drag-index="0"]').dragTo(page.locator('[data-drag-index="1"]'));
    assert.equal((await persisted()).sequences['starch:energy'][0], 'A1');
    await page.locator('[data-drag-index="1"]').dragTo(page.locator('[data-drag-index="0"]'));
    assert.equal((await persisted()).sequences['starch:energy'][0], 'A0');
  });
  await check('Incorrect order is rejected; correction restores success', async () => {
    await page.locator('[data-move="6"][data-direction="-1"]').click(); await action('validate');
    assert.equal((await persisted()).routeResults['starch:energy'].kind, 'order');
    await page.locator('[data-move="6"][data-direction="-1"]').click(); await action('validate');
    assert.equal((await persisted()).routeResults['starch:energy'].ok, true);
  });
  await check('Show solution is explanatory and does not mark an incomplete attempt correct', async () => {
    await action('clear-build'); await action('validate'); await action('show-solution');
    assert.equal(await page.locator('.model-answer li').count(), 15);
    assert.equal((await persisted()).routeResults['starch:energy'].ok, false);
    await action('show-solution'); assert.equal(await page.locator('.model-answer').count(), 0);
    for (const step of getRouteSteps(routes[0], 'energy')) await page.locator(`[data-add="${step.id}"]`).click();
    await action('validate');
  });
  await capture('desktop-build');
  await check('Progress survives navigation and full browser reload', async () => {
    await nav('learn'); await nav('build'); await page.reload(); await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('.sequence-item').count(), 15);
    assert.equal((await persisted()).routeResults['starch:energy'].ok, true);
  });
  await nav('experiments');
  await check('All experiments accept forecasts and explain changed conditions', async () => {
    for (const experiment of experiments) {
      await page.locator(`[data-experiment="${experiment.id}"]`).click();
      await action('condition-changed');
      assert.equal(await page.locator('[data-action="run-experiment"]').isDisabled(), true);
      await page.locator(`input[name="prediction"][value="${experiment.answer}"]`).check();
      await action('run-experiment');
      assert.equal((await persisted()).experimentResults[experiment.id].correct, true);
      assert.match(await page.locator('[role="status"]').innerText(), /Прогноз подтверждён/);
      await action('condition-normal'); assert.match(await page.locator('.feedback').innerText(), /Обычное условие/);
      await action('condition-changed');
    }
  });
  await check('Wrong forecast and experiment reset behave correctly', async () => {
    const experiment = experiments.at(-1);
    await page.locator(`input[name="prediction"][value="${(experiment.answer + 1) % experiment.options.length}"]`).check();
    await action('run-experiment'); assert.match(await page.locator('[role="status"]').innerText(), /отличается/);
    await action('reset-experiment'); assert.equal((await persisted()).experimentResults[experiment.id], undefined);
  });
  await capture('desktop-experiments');
  await nav('compare');
  await check('Cell-use matching evaluates choices and saves independently of experiments', async () => {
    await action('check-matching'); assert.match(await page.locator('.matching [role="status"]').innerText(), /Верно 0 из 3/);
    for (const [id, answer] of [['match-glucose', '0'], ['match-amino', '1'], ['match-fat', '2']]) {
      await page.locator(`[data-match="${id}"]`).selectOption(answer);
    }
    await action('check-matching'); assert.match(await page.locator('.matching [role="status"]').innerText(), /Верно 3 из 3/);
    await page.reload(); await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('[data-match="match-fat"]').inputValue(), '2');
  });
  await capture('desktop-compare');
  await check('Comparison has three nutrient rows', async () => assert.equal(await page.locator('.comparison-table tbody tr').count(), 3));
  await nav('quiz');
  await check('Unanswered quiz shows meaningful feedback and zero score', async () => {
    await action('check-quiz'); assert.match(await page.locator('.quiz-summary [role="status"]').innerText(), /0 из/);
    assert.equal(await page.getByText('Ответ не выбран', { exact: true }).count(), quiz.length);
  });
  await check('Correct and wrong answers calculate actual quiz score', async () => {
    for (const q of quiz) await page.locator(`input[data-question="${q.id}"][value="${q.answer}"]`).check();
    await action('check-quiz'); assert.match(await page.locator('.quiz-summary [role="status"]').innerText(), /100%/);
    const q = quiz[0]; await page.locator(`input[data-question="${q.id}"][value="${(q.answer + 1) % q.options.length}"]`).check();
    await action('check-quiz'); assert.match(await page.locator('.quiz-summary [role="status"]').innerText(), new RegExp(`${quiz.length - 1} из ${quiz.length}`));
  });
  await check('Radio answer retains keyboard focus after render', async () => {
    const q = quiz[0]; const selector = `input[data-question="${q.id}"][value="${q.answer}"]`;
    await page.locator(selector).focus(); await page.keyboard.press('Space');
    assert.equal(await page.locator(selector).evaluate(el => document.activeElement === el), true);
  });
  await capture('desktop-quiz');
  await nav('results');
  await check('Reflection, self-check and JSON result export work', async () => {
    assert.equal(await page.locator('[data-action="reflection-check"]').isDisabled(), true);
    await page.locator('#reflection').fill('Аминокислоты идут в кровь, хиломикроны сначала поступают в лимфу.');
    await action('reflection-check'); assert.match(await page.locator('.reflection .feedback').innerText(), /автоматически не оценивается/);
    const downloadPromise = page.waitForEvent('download'); await action('export'); const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'nutrient-lab-result.json');
    await download.saveAs('docs/qa/sample-result.json');
    assert.equal((await persisted()).reflectionChecked, true);
  });
  await capture('desktop-results');
  await action('about'); await capture('desktop-about');
  await check('About view exposes sources and reset confirmation can be cancelled', async () => {
    assert.ok(await page.locator('.source-list a').count() >= 3);
    await action('ask-reset'); await action('cancel-reset');
    assert.equal(Object.keys((await persisted()).answers).length, quiz.length);
  });
  await check('Mobile layouts fit 390px without page overflow', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const view of ['learn', 'build', 'experiments', 'compare', 'quiz', 'results']) {
      await nav(view); await capture(`mobile-${view}`);
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
      assert.ok(dimensions.content <= dimensions.viewport + 1, `${view}: ${dimensions.content}px > ${dimensions.viewport}px`);
    }
    await action('about'); await capture('mobile-about');
  });
  await check('Full reset clears all user progress and starts learning', async () => {
    await action('ask-reset'); await action('confirm-reset');
    const state = await persisted(); assert.equal(state.view, 'learn'); assert.deepEqual(state.answers, {});
    assert.deepEqual(state.sequences, {}); assert.deepEqual(state.routeResults, {}); assert.equal(state.reflection, '');
  });
  await check('Malformed local storage recovers to a usable view', async () => {
    await page.evaluate(() => localStorage.setItem('nutrient-lab-v1', '{broken'));
    await page.reload(); await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('[data-route]').count(), 5);
  });
  await check('Local fonts load and no resource requests fail', async () => {
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family));
    assert.ok(fonts.some(font => font.includes('Manrope')), JSON.stringify(fonts));
    assert.ok(fonts.some(font => font.includes('Literata')), JSON.stringify(fonts));
    assert.deepEqual(failedRequests, []);
  });
  await check('No browser JavaScript or console errors', async () => assert.deepEqual(errors, []));
} finally {
  await writeFile('docs/qa/browser-results.json', JSON.stringify({ date: '2026-11-21', browser: await browser.version(), baseURL, passes, failures, errors, failedRequests, screenshots }, null, 2));
  await browser.close();
}
if (failures.length) process.exitCode = 1;
