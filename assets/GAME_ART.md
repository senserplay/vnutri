# Игровая карта организма

## Интерактивный силуэт итоговой карты

25 декабря 2026 года для итоговой карты созданы четыре прозрачных изображения с помощью ImageGen. Художественным образцом для органов и клеток послужил фон экспедиции `game-world-v2.png`. Файлы преобразованы в WebP с сохранением прозрачности.

- `atlas-silhouette.webp` — постоянный силуэт в анатомической проекции спереди с поворотом головы.
- `atlas-organs.webp` — мозг, лёгкие, сердце, печень, желудок, поджелудочная железа, кишечник, почки и мышца.
- `atlas-micro.webp` — разрез ротовой полости, ворсинка, энтероцит, нейрон, мышечное волокно, адипоцит, гепатоцит, митохондрия и сосуд.
- `atlas-detail.webp` — пищевод, двенадцатиперстная кишка и жёлчный пузырь.

Файл `src/atlas/anatomy.js` связывает этапы с участками силуэта. Положение и размеры структур схематичны. Пунктир показывает путь вещества или продуктов его обмена, а сплошные линии идут от участка к увеличенной иллюстрации. Размеры фрагментов подобраны для чтения, единого коэффициента увеличения нет.

## Исходная игровая карта

Файл: `game-world.png`, 1536 × 1024, PNG. Создан 21 ноября 2026 встроенным инструментом `image_gen` по заданию игрового редизайна. Исходник сохранён в Codex generated_images; копия включена в проект. Внешние изображения не использовались.

Это художественный фон игровой карты, а не точная анатомическая иллюстрация. Положение печени и клетки, масштабы органов и соединительные сосудистые линии условны; корректный путь вещества определяют интерактивные точки, игровые правила и научные пояснения интерфейса. Золотые частицы — условные маркеры движения, а не утверждение о переносе непереваренной пищи к тканям.

Проверка изображения: присутствуют пищевод, узнаваемый желудок, печень, кишечные петли и клетки; текст/UI отсутствуют. Цветовая схема подходит для светлых игровых меток поверх тёмного бирюзового фона.

## Использованный промпт

Use case: stylized-concept. Asset type: actual background art for a mature educational adventure game about a nutrient's journey through the digestive system. Create a polished landscape 1536x1024 illustration, edge-to-edge game map, no UI. A top-down stylized biological world, rich restrained gouache / layered paper-cut visual language, crisp designed silhouettes, subtly handmade painted texture. Deep midnight teal #102b32 background. Recognizable schematic organs: esophagus entering from upper center, large coral-peach J-shaped stomach upper right, broad dark warm red liver left-middle, elegant winding warm pink small-intestine loops below center, tiny cell destination lower right. Thin muted crimson/teal vascular streams connect areas, restrained small gold flecks suggest a journey. Anatomical route is schematic fantasy cartography, not a human body portrait. Strong overall shape composition, quiet negative spaces around organs for later HTML hotspots. Limited sophisticated color palette, friendly yet scientifically minded, suitable for teenagers rather than babies. Only organ landscape artwork. No eyes, faces, anthropomorphic characters, people, gore, photoreal organs, gradients, neon, glass, text, letters, labels, icons, borders, UI cards, buttons, score bars, watermarks or logo. Do not add invented anatomy.
