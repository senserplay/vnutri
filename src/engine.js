/** Pure learning-model logic. No physiological quantities are calculated. */
export const STORAGE_KEY = 'nutrient-lab-v1';
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const safeKey = key => typeof key === 'string' && key.length <= 120 && !['__proto__', 'constructor', 'prototype'].includes(key);
const validId = value => typeof value === 'string' && /^[\w:.-]{1,100}$/.test(value) && safeKey(value);

export function getRouteSteps(route, branchId) {
  if (!route || !Array.isArray(route.steps)) return [];
  const branches = Array.isArray(route.branches) ? route.branches : [];
  const branch = branchId == null ? branches[0] : branches.find(item => item.id === branchId);
  if (branches.length && !branch) return [];
  return [...route.steps, ...(branch?.steps || [])];
}

const sameIds = (steps, ids) => steps.length === ids.length && steps.every((step, index) => step.id === ids[index]);
const explanation = step => step?.explanation || step?.process || 'Восстановите причинную последовательность выбранного маршрута.';
const failure = (kind, message, extra = {}) => ({ ok: false, kind, message, ...extra });

export function validateSequence(route, branchId, ids) {
  if (!route || !Array.isArray(route.steps) || !Array.isArray(ids) || ids.some(id => typeof id !== 'string')) {
    return failure('invalid', 'Не удалось прочитать сборку. Начните маршрут заново.');
  }
  const branches = Array.isArray(route.branches) ? route.branches : [];
  const selected = branches.find(branch => branch.id === branchId) || (branchId == null ? branches[0] : undefined);
  if (branches.length && !selected) return failure('branch', 'Выберите окончание маршрута перед проверкой.');
  const expected = getRouteSteps(route, selected?.id);
  if (!expected.length) return failure('invalid', 'В этом маршруте пока нет этапов для проверки.');
  if (!ids.length) return failure('empty', 'Добавьте карточки в маршрут, начиная с исходного вещества.', { expectedId: expected[0].id, index: 0 });
  const allSteps = [...route.steps, ...branches.flatMap(branch => branch.steps || [])];
  const byId = new Map(allSteps.map(step => [step.id, step]));
  const seen = new Set();
  for (let index = 0; index < ids.length; index++) {
    const id = ids[index];
    if (!byId.has(id)) return failure('unknown', 'Эта карточка не входит в выбранный маршрут. Уберите её и выберите этап из доступного набора.', { index });
    if (seen.has(id)) return failure('duplicate', `Карточка «${byId.get(id).title}» повторяется. В этой учебной сборке каждый этап нужен один раз; в организме процессы могут повторяться.`, { index, expectedId: id });
    seen.add(id);
  }
  if (sameIds(expected, ids)) return { ok: true, kind: 'correct', message: 'Маршрут собран верно. Сохранены порядок процессов и выбранное клеточное использование.' };
  const alternative = branches.find(branch => branch.id !== selected?.id && sameIds(getRouteSteps(route, branch.id), ids));
  if (alternative) return failure('branch', `Это возможный путь: «${alternative.name}». Для данного задания выберите «${selected.name}» или переключите цель сборки. Это несовпадение с заданием, а не биологическая ошибка.`);

  // Exclusive endings cannot be combined into one compulsory fate for a portion.
  const common = new Set(route.steps.map(step => step.id));
  const exclusiveOwners = new Set();
  for (const id of ids.filter(id => !common.has(id))) {
    const owners = branches.filter(branch => branch.steps.some(step => step.id === id));
    if (owners.length === 1) exclusiveOwners.add(owners[0].id);
  }
  if (exclusiveOwners.size > 1) return failure('mixed-branches', 'В сборке смешаны разные окончания. Разделите место запаса и клеточное использование: для одного прохождения выберите одну ветвь. В организме разные порции вещества могут идти разными путями.');
  const expectedSet = new Set(expected.map(step => step.id));
  const extraIndex = ids.findIndex(id => !expectedSet.has(id));
  if (extraIndex !== -1) return failure('branch', `Карточка «${byId.get(ids[extraIndex]).title}» относится к другому окончанию. Соберите выбранную ветвь «${selected?.name || 'основной маршрут'}».`, { index: extraIndex });
  const missingIndex = expected.findIndex(step => !seen.has(step.id));
  if (missingIndex !== -1) {
    const step = expected[missingIndex];
    return failure('missing', `Не хватает этапа «${step.title}». ${explanation(step)}`, { expectedId: step.id, index: missingIndex });
  }
  const index = expected.findIndex((step, position) => step.id !== ids[position]);
  const step = expected[index];
  return failure('order', `На позиции ${index + 1} нужен этап «${step.title}». ${explanation(step)}`, { expectedId: step.id, index });
}

export function scoreQuiz(quiz, answers) {
  const questions = Array.isArray(quiz) ? quiz : [];
  const values = isRecord(answers) ? answers : {};
  let correct = 0;
  let answered = 0;
  const errors = [];
  for (const question of questions) {
    const answer = own(values, question.id) ? values[question.id] : undefined;
    const present = Number.isInteger(answer) && answer >= 0 && answer < question.options.length;
    if (present) answered++;
    if (present && answer === question.answer) correct++;
    else errors.push({ id: question.id, question: question.question, explanation: question.explanation, unanswered: !present });
  }
  return { correct, total: questions.length, answered, percent: questions.length ? Math.round(correct / questions.length * 100) : 0, errors };
}

export function createInitialState() {
  return { version: 1, view: 'learn', routeId: 'starch', branchId: 'energy', stepIndex: 0, sequences: {}, routeResults: {}, answers: {}, quizChecked: false, experimentResults: {}, reflection: '', reflectionChecked: false };
}

function safeValue(value, depth = 0) {
  if (depth > 5) return undefined;
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.slice(0, 10000);
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (Array.isArray(value)) return value.slice(0, 200).map(item => safeValue(item, depth + 1)).filter(item => item !== undefined);
  if (isRecord(value)) {
    const clean = {};
    for (const key of Object.keys(value).slice(0, 200)) {
      if (!safeKey(key)) continue;
      const item = safeValue(value[key], depth + 1);
      if (item !== undefined) clean[key] = item;
    }
    return clean;
  }
  return undefined;
}

function cleanMap(value, transform) {
  const result = {};
  if (!isRecord(value)) return result;
  for (const key of Object.keys(value).slice(0, 200)) {
    if (!validId(key)) continue;
    const item = transform(value[key]);
    if (item !== undefined) result[key] = item;
  }
  return result;
}

function normalizeState(value) {
  const initial = createInitialState();
  if (!isRecord(value) || value.version !== 1) return initial;
  const views = ['learn', 'build', 'model', 'experiments', 'experiment', 'quiz', 'results', 'compare', 'sources', 'about'];
  if (views.includes(value.view)) initial.view = value.view;
  if (['starch', 'lactose', 'sucrose', 'protein', 'fat'].includes(value.routeId)) initial.routeId = value.routeId;
  if (validId(value.branchId)) initial.branchId = value.branchId;
  if (Number.isInteger(value.stepIndex) && value.stepIndex >= 0 && value.stepIndex < 1000) initial.stepIndex = value.stepIndex;
  initial.sequences = cleanMap(value.sequences, ids => Array.isArray(ids) && ids.length <= 200 && ids.every(validId) ? [...ids] : undefined);
  initial.routeResults = cleanMap(value.routeResults, item => typeof item === 'boolean' || isRecord(item) ? safeValue(item) : undefined);
  initial.answers = cleanMap(value.answers, item => Number.isInteger(item) && item >= 0 && item < 100 ? item : undefined);
  initial.quizChecked = value.quizChecked === true;
  initial.experimentResults = cleanMap(value.experimentResults, item => typeof item === 'boolean' || isRecord(item) || (Number.isInteger(item) && item >= 0 && item < 100) ? safeValue(item) : undefined);
  initial.reflection = typeof value.reflection === 'string' ? value.reflection.slice(0, 10000) : '';
  initial.reflectionChecked = value.reflectionChecked === true;
  return initial;
}

/** Storage is injected for deterministic tests and browsers that prohibit persistence. */
export function loadState(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const raw = target?.getItem(STORAGE_KEY);
    if (!raw || raw.length > 1000000) return createInitialState();
    return normalizeState(JSON.parse(raw));
  } catch { return createInitialState(); }
}

/** False means progress remains available only in the current tab. */
export function saveState(storage, state) {
  try {
    const target = storage ?? globalThis.localStorage;
    if (!target?.setItem) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
    return true;
  } catch { return false; }
}

export function shuffle(items) {
  const result = Array.isArray(items) ? [...items] : [];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
