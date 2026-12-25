import {campaigns} from '../quest-data.js';
import {buildScenes} from './builder.js';
import {scenes as starch} from './starch.js';

function portal(add,prefix,cargo,next){
 add(prefix+'-portal','Воротная вена','body',cargo+' в крови',cargo+' в печени',next,['Сразу в мышцу','Назад в желудок','В печень']);
}
function exitToBlood(s){
 // Number the vessels in their vertical order in the lens.
 s.choices=[s.choices[1],s.choices[2],s.choices[0]];
}
function sugar(id,p){
 const {scenes,add,custom}=buildScenes(id);
 const milk=id==='lactose',pair=milk?'Глюкоза и галактоза':'Глюкоза и фруктоза';
 const other=milk?'galactose':'fructose';
 add(p+'-mouth','От рта до тонкой кишки','body',null,null,p+'-split',
  milk?['Амилаза во рту','Пепсин в желудке','Лактаза в тонкой кишке']:['Сахараза в тонкой кишке','Пепсин в желудке','В капилляре крови']);
 add(p+'-split','Кишечная ворсинка','villus',null,pair,p+'-entry',
  milk?['Глюкоза и фруктоза',pair,'Целая лактоза']:null);
 add(p+'-entry','Вход в энтероцит','entry',pair,'Сахара в энтероците',p+'-exit',
  milk?['Оба через SGLT1 с Na⁺','Оба через GLUT5','Сразу в лимфу']:
   ['Глюкоза — GLUT5, фруктоза — SGLT1','Глюкоза — SGLT1, фруктоза — GLUT5','Войти целой сахарозой']);
 add(p+'-exit','Выход из энтероцита','exit','Сахара в энтероците','Сахара в крови',p+'-portal',['С жиром в лимфу','Через GLUT2 к крови','Расщепить ещё раз']);
 exitToBlood(scenes[p+'-exit']);
 portal(add,p,'Сахара',other);
 custom(other,milk?'Галактоза в печени':'Фруктоза в печени','hepatocyte',pair,'Дальше следим за глюкозой',
  milk?'Какой путь проходит галактоза в печени?':'Что образуется при расщеплении фруктозо-1-фосфата?',
  [other,'У двух сахаров разные пути. После этого шага вы выберете судьбу глюкозы из той же порции пищи.'],
  milk?[
   ['Сразу в хиломикрон','Хиломикроны переносят главным образом жиры.'],
   ['Путь Лелуара',other,'distribute'],
   ['Снова в лактозу','В этой клетке галактоза включается в углеводный обмен.']
  ]:[
   ['Трёхуглеродные соединения',other,'distribute'],
   ['Готовый гликоген','До образования гликогена нужны другие превращения.'],
   ['Аминокислоты','На этом шаге расщепляется фосфат сахара. Азот здесь не добавляется.']
  ]);
 // Both monosaccharides have been accounted for. Only the glucose share continues.
 const share=key=>{
  if(!key||scenes[key])return;
  scenes[key]=starch[key];
  for(const c of scenes[key].choices)if(c.ok)share(c.next);
 };
 share('distribute');
 return scenes;
}

function protein(){
 const {scenes,add,custom}=buildScenes('protein');
 add('pr-mouth','Пищевод','body',null,null,'pr-stomach',['В желудок','Целым белком в кровь','К амилазе во рту']);
 add('pr-stomach','Желудок','stomach',null,'Пептиды','pr-intestine',['Соляная кислота','Пепсин в кислой среде','Желчь']);
 add('pr-intestine','Двенадцатиперстная кишка','pancreas','Пептиды и белки',null,'pr-entry',['Целые белки','Только аминокислоты','Аминокислоты, ди- и трипептиды']);
 add('pr-entry','Вход в энтероцит','entry','Ди- и трипептиды','Пептиды в клетке','pr-exit',['Через PepT1','Через GLUT5','В хиломикроне'],'Как войдут ди- и трипептиды?');
 add('pr-exit','Выход из энтероцита','exit','Аминокислоты в клетке','Аминокислоты в крови','pr-portal',['С жиром в лимфу','Через мембрану к крови','Собрать пищевой белок'],'Куда направить аминокислоты?');
 exitToBlood(scenes['pr-exit']);
 portal(add,'pr','Аминокислоты','pr-liver');
 add('pr-liver','От печени к мышце','body',null,'Аминокислоты в мышце','pr-cell',['Запасти без ограничений','С желчью в кишку','С кровью к мышце'],'Как доставить аминокислоты мышце?');
 add('pr-cell','Мышечная клетка','cell',null,null,{synthesis:'cell-ribosome',energy:'cell-separate'},['Собрать свой белок','Получить энергию','Воссоздать пищевой белок'],'Как использовать аминокислоты?');
 add('cell-ribosome','Синтез белка','cell',null,null,'cell-enzyme');
 add('cell-enzyme','Работа фермента','cell',null,null,'cell-reuse',['Хранить наследственные данные','Ускорять реакцию','Всегда выходить из клетки']);
 add('cell-reuse','Обновление белков','fibre',null,null,null,['Вывести все с мочой','Вернуть в желудок','Собрать новый белок']);
 add('cell-separate','Обмен аминокислот','cell',null,null,'cell-carbon-work');
 scenes['cell-separate'].lesson.push('При окислении углеродного скелета образуется CO₂. Сначала проследим за ним, затем вернёмся к азоту.');
 add('cell-carbon-work','Выведение CO₂','body','CO₂ из мышцы','CO₂ на выдохе','urea',['К лёгким','К почкам','К кишечнику']);
 custom('urea','Азот в печени','hepatocyte','Избыток азота','Мочевина в крови','Что печень образует для выведения азота?',
  ['Теперь вернёмся к азоту той же порции аминокислот. В составе азотсодержащих соединений он поступает в печень.','urea'],[
   ['Гликоген','Гликоген состоит из остатков глюкозы.'],
   ['Мочевину','urea','cell-urea'],
   ['Углекислый газ','CO₂ не содержит азота. Мы уже проследили его путь до лёгких.']
  ]);
 add('cell-urea','Выведение мочевины','body',null,null,null);
 return scenes;
}

function fat(){
 const {scenes,add,custom}=buildScenes('fat');
 add('fa-mouth','От рта до тонкой кишки','body','Пищевой жир','Жировые капли в кишке','fa-bile',['В печени','В тонкой кишке','Сразу в крови']);
 add('fa-bile','Желчь в тонкой кишке','bile',null,'Мелкие капли жира','fa-lipase');
 add('fa-lipase','Двенадцатиперстная кишка','pancreas','Мелкие капли жира',null,'fa-micelle',['Желчь','Липопротеинлипаза','Липаза с колипазой']);
 add('fa-micelle','Вход в энтероцит','entry','Смешанная мицелла','Липиды в клетке','fa-pack',['Целая мицелла','Компоненты липидов','Готовый хиломикрон']);
 add('fa-pack','Сборка хиломикрона','pack','Липиды в клетке','Хиломикрон','fa-exit',['Собрать хиломикрон','Стать глюкозой','Выйти через SGLT1'],'Как подготовить липиды к выходу?');
 custom('fa-exit','Выход из энтероцита','exit','Хиломикрон','Хиломикрон в лимфе','В какой сосуд попадёт хиломикрон?',
  ['После выхода из энтероцита хиломикрон попадает в ткань ворсинки. Крупные частицы поступают в её лимфатический капилляр.'],[
   ['В кровеносный капилляр','Хиломикрон слишком велик для обычного пути простых сахаров в кровь.'],
   ['Останется в клетке','Хиломикрон — транспортная частица. Она покидает энтероцит.'],
   ['В лимфатический капилляр','Лимфа уносит хиломикрон из ворсинки. Теперь найдите путь к венозной крови.','fa-lymph']
  ]);
 add('fa-lymph','Грудной проток','body',null,null,'fa-cell',['Воротная вена печени','Остаться в лимфе','Грудной проток → кровь'],'Как хиломикрон попадёт в кровь?');
 custom('fa-cell','Доставка к тканям','body','Хиломикрон в крови','Капилляр ткани','В какой ткани использовать жирные кислоты?',
  ['Хиломикроны движутся с кровью. В капиллярах мышц и жировой ткани фермент помогает высвободить жирные кислоты. Разные порции могут попасть в разные ткани.'],[
   ['В мышце для работы','Проследим за получением энергии в мышце.','fa-lpl'],
   ['В жировой ткани для запаса','Проследим за созданием запаса в адипоците.','fa-lpl-store']
  ]);
 for(const store of [false,true]){
  const suffix=store?'-store':'',entry='fa-entry'+suffix,lpl='fa-lpl'+suffix;
  add('fa-lpl',store?'Капилляр жировой ткани':'Капилляр мышцы',store?'fatBlood':'blood',null,'Жирные кислоты у клетки',entry,['Липопротеинлипаза','Панкреатическая липаза','Желчные кислоты'],null,lpl);
  scenes[lpl].lesson.push('Дальше мы следим за высвобожденными жирными кислотами.');
  add('fa-entry',store?'Вход в адипоцит':'Вход в мышечную клетку',store?'fat':'muscle',null,null,store?'cell-lipid-assembly':'cell-oxidation',['Войти в клетку','Получить АТФ в крови','Вернуться в мицеллу'],null,entry);
  if(store){
   scenes[entry].lesson[1]='В этой ветви клетка жировой ткани примет жирные кислоты и использует их для сборки запасных триглицеридов.';
   scenes[entry].choices[0].info='Жирные кислоты поступили в адипоцит. Теперь клетка может использовать их для сборки триглицеридов.';
  }
 }
 add('cell-oxidation','Митохондрия','mito',null,'Ацетил-КоА и переносчики','cell-work',['Ацетил-КоА и восстановленные переносчики','Желчные кислоты','Хиломикрон']);
 add('cell-work','Сокращение мышцы','fibre',null,'Работа мышцы','cell-carbon',['Разослать АТФ по крови','Запасти в капле жира','Использовать в мышце']);
 add('cell-carbon','Выведение CO₂','body','CO₂ из мышцы','CO₂ на выдохе',null);
 add('cell-lipid-assembly','Сборка жира','fat',null,null,'cell-lipid-drop');
 add('cell-lipid-drop','Запас в адипоците','fat',null,null,'cell-lipid-release');
 add('cell-lipid-release','Мобилизация запаса','fat',null,null,null,['Расщепить триглицериды','Вывести каплю в лимфу','Вывести запас с мочой']);
 return scenes;
}

const destinations={
 'cell-carbon':'energy','cell-muscle-use':'muscle','cell-reuse':'synthesis','cell-urea':'energy',
 'cell-lipid-release':'storage',brainGas:'brain',fatDrop:'adipose',liverRelease:'liver'
};
const outcomes={
 brain:['Нейрон получил энергию','АТФ поддерживает работу ионных насосов нейрона. При окислении глюкозы образовался CO₂, который кровь доставила к лёгким.'],
 adipose:['Адипоцит создал запас','Глюкоза дала глицерольный остов. Вместе с жирными кислотами он вошёл в состав триглицеридов, которые хранятся в липидной капле.'],
 liver:['Печень поддержала уровень глюкозы','После еды гепатоцит запас глюкозу в форме гликогена. Между приёмами пищи печень может расщепить запас и отдать глюкозу в кровь.']
};
const factories={starch:()=>starch,lactose:()=>sugar('lactose','la'),sucrose:()=>sugar('sucrose','su'),protein,fat};
const graphs=new Map();
export function expeditionGraph(id){
 if(graphs.has(id))return graphs.get(id);
 const base=campaigns.find(c=>c.id===id);
 const first=base.scenes[0].id;
 const scenes={};
 for(const [key,s] of Object.entries(factories[id]())){
  const choices=s.choices.map((c,i)=>{
   const choice={id:c.id||c.next||'option-'+i,label:c.label,correct:c.ok,feedback:c.info,next:c.ok?c.next:undefined};
   if(c.ok&&c.next===null){
    const end=destinations[key],custom=outcomes[end];
    choice.ending=custom?{id:end,title:custom[0],text:custom[1]}:
     base.scenes.at(-1).choices.find(a=>a.ending?.id===end).ending;
   }
   if(c.ok&&s.art==='body'&&s.choices.every(x=>x.ok))choice.resultForm=c.label;
   return choice;
  });
  scenes[key]={id:key,title:s.site,art:s.art,form:s.cargo,resultForm:s.product,challenge:s.question,
   lesson:{title:s.site,paragraphs:s.lesson,chain:[],terms:[]},choices};
 }
 const graph={first,scenes};
 graphs.set(id,graph);
 return graph;
}

// Stop at an undecided fork. Future locations belong only to the selected path.
export function expeditionCampaign(state){
 const base=campaigns.find(c=>c.id===state.campaignId);
 const graph=expeditionGraph(base.id);
 const scenes=[];
 let key=graph.first;
 while(key){
  const scene=graph.scenes[key];
  scenes.push(scene);
  const options=scene.choices.filter(c=>c.correct);
  const answer=state.attempts.find(a=>a.sceneId===key&&a.correct);
  if(options.length>1&&!answer)break;
  key=(answer?options.find(c=>c.id===answer.choiceId):options[0]).next;
 }
 return {...base,scenes};
}

export function stepBounds(id,state){
 const {first,scenes}=expeditionGraph(id);
 const lengths=[];
 function count(key,n){
  if(!key){lengths.push(n);return}
  const picked=state?.attempts.find(a=>a.sceneId===key&&a.correct);
  for(const c of scenes[key].choices)if(c.correct&&(!picked||picked.choiceId===c.id))count(c.next,n+1);
 }
 count(first,0);
 return {min:Math.min(...lengths),max:Math.max(...lengths)};
}
export function stepRange(id){
 const {min,max}=stepBounds(id);
 return min===max?String(min):min+'–'+max;
}
