# Как добавить украшение на /jewelry

1. В `build_glb.py` добавить строку в `PIECES`: файл .3dm и номера объектов (металл, камень).
2. `python build_glb.py имя`
3. `python pack.py имя.glb public/jewelry/models/имя.glb`: сжимает модель, клейма не упрощает.
4. В `src/features/jewelry/data.ts` добавить изделие в `pieces` с полем `client`.

Фото готового изделия: файлы 3:4 в `public/jewelry/photos/`, пути в поле `photos`. Появятся стрелки по бокам модели.
Плюс у детали: поле `closeUp` с подписью. По нажатию камера подходит к частям с эмалью и вращает изделие вокруг них.
Плоские грани (торцы, дно клейма) получают одну нормаль и один тон, см. `flats()`. Контуры граней садятся на точные кривые файла, см. `outline()`.

Новый заказчик: одна запись в `clients` там же. Список на первом экране и раздел «С кем работал» собираются сами.
Ссылка на конкретное изделие: `/jewelry/#имя`, на заказчика: `/jewelry/#copine`.

Россыпь мелких камней: в `PIECES` указать `"gem": "seats"`. Скрипт сам найдёт гнёзда по круглому дну отверстия и рядом с .glb положит .json с местами камней.
Его скопировать в `src/features/jewelry/` и подключить в `data.ts` полем `seats`. Размер гнезда задан в `seats()`, диаметр камня в `brilliant()`.

Кадр размерного ряда (`public/jewelry/signet-sizes.webp`): `python build_glb.py sizes` собирает шесть печаток в голом металле, без камня и эмали. На сайт эти .glb не кладём, они нужны только для съёмки.
Все надписи страницы, английские и русские, лежат в `copy.ts` и `data.ts`. Адреса моделей получают отпечаток файла при сборке (`model-urls.ts`), вручную версию менять не нужно.

Мятая каффа (`cuff-pave`): `polish()` убирает изломы мельче `soft` мм, вмятины крупнее не трогает; скругление торцов — `bevel`.
Набор из трёх кафф: `python build_glb.py cuff-trio`, наклон и зазор задаются в `trio()`. Рядом ляжет .json с местами камней, как у россыпи.

Печатка Spider Eyes, четыре фактуры (`spider-eyes-cast`, `-hammer`, `-fur`, `-shell`): `JEWELRY_SRC` указывает на папку `signets-v14/out` генератора колец (`rings14.py`). Рядом с .glb ложится .json: место, направление и диаметр каждого камня.
Проба «925» утоплена на 0,2 мм внутри шинки снизу, функция `hallmark()` в `rings14.py`.
Все четыре .json собраны в `spider-eyes.json`. Версии изделия — поле `versions`, кнопки появляются сами. Девять камней стоят по меткам Дария, цвет у всех один: `spiderTone` в `data.ts`, поле `gems` у изделия. Литой металл включает поле `worn`: где гладко, а где зерно, записано в синем канале цвета вершин.

Кольца по фото (`square-glass`, `pearl-bar`, `fang-crown`): `JEWELRY_SRC` указывает на папку `photo-rings/out` генератора колец.
Части `glass` и `pearl` получают свой материал: горный хрусталь `createCrystal()` в `gem-material.ts` (внутри фотография породы `public/jewelry/quartz.webp`), жемчуг в `finishes.ts`, в воске и зебре они скрыты.

Украшение на лицо (`face-piece`): `JEWELRY_SRC` указывает на `face-piece/out` генератора колец (`face_piece.py`), исходник Дария лежит рядом. Часть `silicone` — носоупоры, материал `createSilicone()` в `finishes.ts`.

Ажурная коллекция (`openwork-ring`, `openwork-pendant`, `openwork-earring`): `JEWELRY_SRC` указывает на `openwork/out` генератора колец. Места аметистов подвески ложатся в .json рядом с .glb, его копируем в `src/features/jewelry/`.

Кольцо из рук (`hand-mill`): руки сначала сплавляет в Rhino скрипт `GradientShrinkWrap.cs`, результат `hand mill - wrap.3dm` упрощает `wrapped()`.

Кольцо `beam-ring` строит `ring-generator/photo-rings/beam_set.py`, `skyline-ring` строит `built_rings.py` там же, вся цепочка до сайта: `bash site.sh имя` там же. Места камней ложатся в `src/features/jewelry/<имя>.json`. `plate-ring` и `opal-necklace` строит `photo_set.py` в той же папке, детали `pink-necklace` описаны в `pink_set.py`, камень в `pink_stone.py` (он же пишет `public/jewelry/pink-stone.webp`: цвет камня, вид сверху по габариту части `rock`; картинку и модель менять только вместе); часть `opal` в .glb хранит в синем канале тон камня, части `facet-*` это гранёные вставки не круглой формы. Плоские вещи (`trapeze-ring`, `kite-ring`, `slab-earrings`) и `pearl-nest` лежат в `minimal_set.py`, `flat-trio` строит `flat_trio.py` по точным контурам с фасками, без сетки и упрощения; все, запускаются через ту же цепочку (черновик: `GRID=.1`). Цвет вставки задаёт имя части: `facet-quartz-*` природный кристалл кварца (`createCrystal(…, raw)`), `facet-red-*` рубин. У листов из списка `SHEET` один тон на грань, а тень под камнем считает `rest()` по мелкой сетке; металл на сайте `worn: "satin"`, царапины в `public/jewelry/scratches.webp` собирает `scratches.py` из текстур ambientCG Scratches003 и Scratches005 (CC0).
Плоские грани этих колец получают точную нормаль, см. `planes()`. Часть `gold` в .glb остаётся золотой в серебре и чернении.
