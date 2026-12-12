import {navigation,header} from './navigation.js';
import {loadState,scoreQuiz} from './engine.js';
import {quiz} from './content.js';
import {readAssessment,assessmentScore} from './starch-assessment-state.js';
let storage;try{storage=localStorage}catch{}
const state=readAssessment(storage),score=assessmentScore(state);
const lab=loadState(storage),general=scoreQuiz(quiz,lab.answers);
const checked=lab.quizChecked&&general.answered===general.total;
const quizStatus=checked?'Ваш результат: '+general.correct+' из '+general.total+'.':general.answered?'Отвечено: '+general.answered+' из '+general.total+'.':'';
const quizAction=checked?'Открыть разбор':general.answered?'Продолжить общий тест':'Пройти общий тест';
document.body.classList.add('quest-mode');
document.querySelector('#app').innerHTML=`<div class="q-shell">${header()}${navigation('check')}<main id="main" class="sa-main checks-main"><div class="checks-art" aria-hidden="true"><img src="assets/game-world.webp" alt=""></div><div class="checks-content"><header class="sa-heading"><h1>Проверка знаний</h1><p>После экспедиции и практикума проверьте, как устроен путь вещества.</p></header><section class="checks-choice"><h2>После экспедиции «Крахмал»</h2><p>${score.total} вопросов и одно объяснение своими словами.</p><p>${state.checked?`Ваш результат: ${score.correct} из ${score.total}.`:score.answered?`Вы уже ответили на ${score.answered} из ${score.total} вопросов. Продолжите с сохранёнными ответами.`:''}</p><a class="q-next" href="?mode=starch-check">${state.checked?'Посмотреть результат по крахмалу':'Проверить путь крахмала'}</a></section><section class="checks-choice"><h2>Углеводы, белки и жиры</h2><p>${quiz.length} вопросов о пищеварении, транспорте и клеточном обмене.</p><p>${quizStatus}</p><a class="q-next" href="?mode=lab&view=${checked?'results':'quiz'}">${quizAction}</a></section><p class="checks-back"><a class="sa-link" href="./?resume=1">Вернуться к сохранённой экспедиции</a></p></div></main></div>`;
