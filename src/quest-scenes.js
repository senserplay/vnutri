// Enlarged process surfaces. Coordinates share the map's 0–100 space.
const point=(x,y,name)=>({x,y,name});
const absorptionLandmarks={
  mouth:point(20,50,'Просвет кишки'),stomach:point(20,50,'Просвет кишки'),
  intestine:point(20,50,'Просвет кишки'),enterocyte:point(50,50,'Энтероцит'),
  blood:point(80,35,'Кровь'),lymph:point(80,75,'Лимфа'),
  liver:point(88,20,'Печень · далее по крови'),cell:point(88,50,'Клетка ткани · далее')
};
const cellLandmarks={
  blood:point(20,50,'Внеклеточная среда'),cell:point(60,50,'Внутри клетки'),
  liver:point(15,25,'Печень · вне этой схемы'),intestine:point(15,75,'Кишка · вне этой схемы'),
  enterocyte:point(20,50,'Внеклеточная среда'),lymph:point(20,75,'Вне клетки')
};
const svgOpen='<svg class="qmap-detail-drawing" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">';
function absorption(){return `<div class="q-world-map qmap-scene-surface qmap-absorption" role="img" aria-label="Увеличенная схема всасывания: просвет кишки, апикальная мембрана, энтероцит, базолатеральная мембрана; далее кровь или лимфа.">
${svgOpen}
<path class="qs-cell-fill" d="M350 0H650V600H350Z"/>
<path class="qs-membrane" d="M350 0V600M650 0V600"/>
<path class="qs-membrane-inner" d="M361 0V600M639 0V600"/>
<path class="qs-brush" d="M350 70h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24m24 22h-24"/>
<path class="qs-blood-vessel" d="M730 170H1000V250H730Q700 210 730 170Z"/>
<path class="qs-lymph-vessel" d="M740 400H1000V495H740Q700 450 740 400Z"/>
<ellipse class="qs-nucleus" cx="525" cy="445" rx="52" ry="60"/><ellipse class="qs-nucleolus" cx="535" cy="443" rx="16" ry="20"/>
</svg>
<span class="qmap-zone qs-lumen">Просвет кишки</span><span class="qmap-zone qs-enterocyte">Энтероцит</span><span class="qmap-zone qs-blood">Кровь</span><span class="qmap-zone qs-lymph">Лимфа</span>
<span class="qs-boundary qs-apical">Апикальная<br>мембрана</span><span class="qs-boundary qs-basolateral">Базолатеральная<br>мембрана</span>
<span class="qs-detail-note">Увеличенная схема всасывания · не анатомический масштаб</span></div>`;}
function cell(){return `<div class="q-world-map qmap-scene-surface qmap-cell-surface" role="img" aria-label="Увеличенная схема клетки: внеклеточная среда слева, мембрана, цитозоль и митохондрия внутри клетки справа.">
${svgOpen}<path class="qs-cell-fill" d="M350 0H1000V600H350Z"/>
<path class="qs-membrane" d="M350 0V600"/><path class="qs-membrane-inner" d="M363 0V600"/>
<path class="qs-mitochondrion" d="M710 350C715 310 780 295 830 325C890 360 902 425 862 456C813 494 747 460 722 420C708 396 702 377 710 350Z"/>
<path class="qs-cristae" d="M728 353q25-30 48-16l-18 27 35-15-10 37 35-17-10 38 34-12-7 36 29-12M730 381q7 45 53 58"/>
<circle class="qs-ribosome" cx="488" cy="390" r="5"/><circle class="qs-ribosome" cx="506" cy="403" r="5"/><circle class="qs-ribosome" cx="520" cy="389" r="5"/>
</svg><span class="qmap-zone qs-extracellular">Внеклеточная<br>среда</span><span class="qmap-zone qs-cytosol">Цитозоль</span><span class="qmap-zone qs-mito-label">Митохондрия</span><span class="qs-boundary qs-apical">Клеточная<br>мембрана</span><span class="qs-detail-note">Увеличенная схема клетки · не анатомический масштаб</span></div>`;}
export function sceneSurface(scene,quest){
  if(scene.location==='cell')return {kind:'cell',html:cell(),landmarks:{...cellLandmarks}};
  if(scene.location==='enterocyte'||scene.id==='fa-micelle')return {kind:'absorption',html:absorption(),landmarks:{...absorptionLandmarks}};
  return {kind:'body',html:'<div class="q-world-map qmap-scene-surface qmap-body-surface"><img src="assets/game-world.webp" alt="Условная карта органов пищеварения"></div>'};
}
