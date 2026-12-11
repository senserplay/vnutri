# Уточнение игровой карты — 12.12.2026

## Реализация

Сохранён исходный мир: рисованная гуашь, тёмная бирюза, коралловые органы, золотые игровые акценты. Все три новых растровых изображения созданы встроенным imagegen на основе `assets/game-world.png`, просмотрены перед подключением. Изображения условные, не анатомического масштаба. Научные подписи находятся в HTML, а не запечены в изображение.

- `assets/game-world-v2.png` и `.webp`: редакция общей карты; добавлены поджелудочная железа, жёлчный пузырь, протоки, толстая кишка и различимая воротная вена. Исходная карта сохранена.
- `assets/enterocyte-world.webp`: замкнутый контур энтероцита, щёточная кайма слева, ядро в клетке, отдельные кровь и лимфа справа.
- `assets/cell-world.webp`: фрагмент клетки ткани, мембрана, цитозоль, рибосомы и митохондрия в той же рисовке.

Названия отделов кишки показываются в соответствующих сценах. Нет необходимости видеть все подписи во всех сценах. Путь вещества раскрывается постепенно. Поступление секрета представлено отдельной линией; при правильном действии по ней проходит частица, но груз игрока остаётся на месте. В reduced-motion режиме частица скрыта, направление остаётся в подписи.

Общая карта, энтероцит и клетка используют один координатный контракт. Исправлен жёстко заданный конец кривой рот → кишка: теперь кривые заканчиваются в фактической выбранной точке даже при изменённых координатах. Поджелудочная железа: x56%, y51%.

В режиме просмотра пройденного шага отсутствуют действия и кнопка продвижения. Груз можно перетаскивать только в активном испытании. После клеточного решения отображается общий научный модуль `getCellFate`: параллельные результаты представлены списком, последовательность запасания — нумерованным списком.

## Проверки исполнителя

- `node --test tests/map.test.js`: 9/9, включая все 120 семантик действий, точность конца пути, отсутствие перемещения при ошибке/превращении и read-only историю.
- `tests/map-semantics-browser.mjs`: 10/10 прохождений (пять кампаний на desktop 1440 и mobile 390), 80 сцен, 240 вариантов, без runtime/resource ошибок. Отчёт `docs/qa/map-semantics/browser-results.json`.
- Осмотрены desktop/mobile скриншоты энтероцита, мобильная общая карта, desktop клетка. Сохранены в `docs/qa/map-semantics/`.
- Выявлено пересечение карточки с фишкой на mobile энтероците и desktop клетке. Передано основному агенту для исправления алгоритма `layoutMapChoices` в его файле `game.js`; не отмечается здесь как устранённое.
- Независимое дизайн/UX ревью ещё не выполнено данным исполнителем и не заменяется этими проверками.

## Промпты изображений (смысловые спецификации)

1. **Precise-object-edit / general map:** preserve existing 1536×1024 hand-painted gouache watercolor map, dark teal textured ground, warm coral salmon organs and original placements. Add olive gallbladder beneath liver, golden lobulated pancreas beneath stomach, continuous duodenum, thicker outer colon, bile/pancreatic ducts joining duodenum and blue portal vessel. No text/UI/labels. Original liver/stomach/esophagus/tissue coordinates preserved approximately.
2. **Scientific-educational / enterocyte:** original map is style-only reference. Single closed elongated intestinal epithelial cell, apical brush-border on left x35%, basolateral edge right x65%, nucleus at lower right of cell, dark teal lumen left, separate blood capillary x74–100%,y35% and lymph x74–100%,y75%. No text/UI. Quiet central cell for game controls.
3. **Scientific-educational / tissue cell fragment:** original map is style-only reference. Vertical membrane x35%, dark teal extracellular space left, muted cytoplasm right, mitochondrion lower right with cristae, small ribosome cluster lower middle. Not an entire cell, nucleus outside field of view. No text/UI.

Compression to WebP uses cwebp quality 87; total runtime size of the three illustrations is under 0.6 MB. The generated originals remain in the image tool output directory; project references point only to copied local assets.
