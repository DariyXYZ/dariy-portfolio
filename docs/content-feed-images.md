# ТЗ для Codex: картинки ленты /content

Лента: `src/features/content/data.ts` (67 карточек, бренды вымышленные). Пока файла нет, на сайте цветная заглушка; как только файл появится, сборка возьмёт его сама.

## Как выполнять

0. **Генерировать только те id, для которых ещё нет `public/content/feed/<id>.webp`.** Сейчас это карточки `v2-*` (второй заход, планка выше).
1. Скилл `imagegen`, встроенный `image_gen`, **по одному вызову на карточку**. Промпт — JSON ниже целиком, как текст.
2. Размер генерации — `output.generate_size`. Если модель отдаёт другой, ближайший поддерживаемый.
3. Референсы: если у промпта есть `reference_intent.local_reference_images` — передай эти файлы как референс стиля (они от Дария, главные). Pinterest: для каждой карточки открой поиск по `reference_intent.pinterest_search`, выбери 1–2 картинки как **референс стиля** (режим generate с референсом). Пиксели референса в итог не копировать, только настроение, свет и композицию.
4. Постобработка (Python + Pillow): центр-кроп до `aspect_ratio`, ресайз до `output.final_size`, сохранить **WebP quality 82** в `public/content/feed/<id>.webp`. Исходники PNG — в `design-src/content-feed/` (не в public).
5. Проверка каждой картинки, иначе перегенерировать (максимум 3 попытки):
   - весь текст из `text_overlay` написан без ошибок, кириллица целая, лишнего текста нет;
   - нет реальных логотипов;
   - главный объект не обрезан после кропа;
   - руки и лица без артефактов.
   Если кириллица не выходит за 3 попытки — сгенерировать без текста (убрать `text_overlay`, добавить в negative «any text») и отметить карточку в отчёте: текст наложу в Figma.
5b. Для `v2-*` дополнительная проверка вкуса — перегенерировать, если:
   - выглядит как шаблон маркетплейса или стоковая реклама;
   - шрифтовая пара не та, что в `global_style.typography` / `text_overlay` (например, скрипт превратился в обычный гротеск);
   - крупная типографика не доходит до края, хотя layout просит обрезку;
   - нет символов/пиксельной графики/вспышки, которые перечислены в карточке.
5c. Превью: `public/content/feed/sm/<id>.webp`, ширина 560 (горизонтальные 640), WebP q74.
6. В конце: `npm run build` в корне репозитория, список `id → OK / без текста / не вышло`.

Не менять код и `data.ts`. Не трогать другие папки `public/`.

## Промпты

### `mp-thermo-mug`

```json
{
  "model": "gpt-image-2",
  "task": "Wildberries main product slide for a stainless thermo mug",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#E8DCCB",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E8DCCB",
    "ink": "#2A241E",
    "accent": "#B5653A"
  },
  "scene": "matte sand-colored thermo mug with bamboo lid standing on a light oak table, soft morning window light from the left, a knitted blanket and an open book blurred in background, steam visible",
  "layout": "mug occupies lower-right 55% of frame; headline block top-left; three small rounded pill badges stacked on the left middle",
  "text_overlay": {
    "brand_mark": "Hygge Cup (small, top-left)",
    "headline": "Держит тепло 8 часов",
    "badges": [
      "350 мл",
      "Не протекает",
      "Сталь 304"
    ]
  },
  "reference_intent": {
    "pinterest_search": "wildberries product card minimal beige, thermo mug lifestyle product photography",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `mp-humidifier`

```json
{
  "model": "gpt-image-2",
  "task": "Ozon infographic slide: 3 benefits of a home humidifier",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#D6E4EA",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D6E4EA",
    "ink": "#1D2B33",
    "accent": "#3D7EA6"
  },
  "scene": "white cylindrical ultrasonic humidifier with soft mist plume on a pale blue-gray background, a small green plant leaf at the edge",
  "layout": "product centered slightly low; three callout lines from product to three short benefit labels with thin line icons (drop, moon, timer) arranged left and right",
  "text_overlay": {
    "brand_mark": "Breezy",
    "headline": "Свежий воздух в спальне",
    "callouts": [
      "Тихий 25 дБ",
      "Ночник",
      "Таймер 12 ч"
    ]
  },
  "reference_intent": {
    "pinterest_search": "ozon infographic product card clean blue, humidifier product card design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `mp-serum`

```json
{
  "model": "gpt-image-2",
  "task": "Wildberries slide: skincare serum ingredients",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#F1E2DE",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#F1E2DE",
    "ink": "#3B2A26",
    "accent": "#C77D6E"
  },
  "scene": "frosted glass dropper bottle with blush liquid, a droplet falling, surrounded by four ingredient props: rose petal, hyaluronic gel splash, vitamin C orange slice, green tea leaf, on soft blush backdrop with gentle shadows",
  "layout": "bottle center; four ingredients placed at four corners each with a tiny label; headline at top",
  "text_overlay": {
    "brand_mark": "Nordlys Skin",
    "headline": "Что внутри",
    "labels": [
      "Гиалуроновая кислота",
      "Витамин C",
      "Экстракт розы",
      "Зелёный чай"
    ]
  },
  "reference_intent": {
    "pinterest_search": "skincare product card ingredients infographic pink, cosmetics marketplace slide aesthetic",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `mp-sneakers`

```json
{
  "model": "gpt-image-2",
  "task": "Wildberries slide: sneaker size chart",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#E4E4DF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E4E4DF",
    "ink": "#1F1F1D",
    "accent": "#E05A2B"
  },
  "scene": "single light gray running sneaker in side view floating with soft shadow, clean studio",
  "layout": "sneaker top half; below a clean size table with 3 columns (RU, EU, см) and 5 rows, thin dividers; small footprint measuring icon",
  "text_overlay": {
    "brand_mark": "Stride Lab",
    "headline": "Как выбрать размер",
    "table": {
      "RU": [
        "38",
        "39",
        "40",
        "41",
        "42"
      ],
      "EU": [
        "39",
        "40",
        "41",
        "42",
        "43"
      ],
      "см": [
        "24,5",
        "25",
        "25,5",
        "26,5",
        "27"
      ]
    }
  },
  "reference_intent": {
    "pinterest_search": "sneaker size chart product card minimal, marketplace size guide design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "wrong numbers in table",
    "misaligned table columns"
  ]
}
```

### `mp-avito-repair`

```json
{
  "model": "gpt-image-2",
  "task": "Avito service card: apartment renovation",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:3",
    "generate_size": "1536x1024",
    "final_size": "1280x960"
  },
  "canvas": {
    "background": "#E9E1D3",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E9E1D3",
    "ink": "#23201B",
    "accent": "#D9822B"
  },
  "scene": "split image: left half an old worn room with peeling wallpaper, right half the same room renovated in warm Scandinavian style with light floor and white walls",
  "layout": "before/after split with a thin vertical divider; label chips 'До' and 'После'; price badge bottom-right",
  "text_overlay": {
    "brand_mark": "Ремонт Прямо",
    "headline": "Ремонт квартир под ключ",
    "chips": [
      "До",
      "После"
    ],
    "price": "от 6 900 ₽/м²"
  },
  "reference_intent": {
    "pinterest_search": "before after renovation ad card, avito service listing design clean",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `mp-geo-furniture`

```json
{
  "model": "gpt-image-2",
  "task": "Yandex Maps story for a furniture factory (dark template)",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#2B2E33",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#2B2E33",
    "ink": "#FFFFFF",
    "accent": "#FFFFFF"
  },
  "scene": "photograph of a bright furniture workshop: craftsman in gray t-shirt and yellow ear defenders sanding an oak cabinet door, wood panels stacked, daylight from big windows",
  "layout": "photo fills top 72% with rounded corners inset 5% from edges; dark charcoal plate below with centered text; small dots before and after the headline",
  "text_overlay": {
    "brand_mark": "Верфь Мебель (handwritten-style signature top-center, white)",
    "headline": "● Открытое производство ●",
    "body": "Можно приехать и увидеть ход работ."
  },
  "reference_intent": {
    "pinterest_search": "furniture factory instagram story template dark, woodworking workshop editorial photo",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `smm-pizza-post`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram post: new pizza announcement for a Neapolitan pizzeria",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#E9D4BF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E9D4BF",
    "ink": "#2B1D14",
    "accent": "#B23A1E"
  },
  "scene": "top-down neapolitan pizza with charred leopard crust, burrata and basil on a paper sheet, hands of a cook placing a basil leaf, flour dust, warm tungsten light",
  "layout": "pizza bleeds off the right edge; tall condensed headline in left column; small italic quote at bottom-left",
  "text_overlay": {
    "brand_mark": "Forno Uno",
    "headline": "НОВИНКА: БУРРАТА",
    "quote": "«Senza fretta» — без спешки",
    "price": "690 ₽"
  },
  "reference_intent": {
    "pinterest_search": "neapolitan pizzeria instagram post design, pizza editorial top view warm",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `smm-beauty-grid`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram profile grid preview for a nail and brow studio",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#EEDFD8",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#EEDFD8",
    "ink": "#3A2C28",
    "accent": "#A86F5E"
  },
  "scene": "a 3x3 grid of square posts shown as one image: alternating close-up manicure photos in nude and milk tones, a typographic post with a price list, a calm portrait of a master in beige linen, salon interior with arched mirror",
  "layout": "exact 3x3 grid with 4 px gutters, all tiles share the same warm nude grading; one tile is pure typography",
  "text_overlay": {
    "brand_mark": "Studio Mira",
    "typography_tile": "Прайс на декабрь"
  },
  "reference_intent": {
    "pinterest_search": "nude manicure instagram feed aesthetic grid, beauty salon instagram layout",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "uneven grid",
    "mismatched color grading between tiles"
  ]
}
```

### `smm-coffee-stories`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram story: seasonal coffee menu",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#CDB59A",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#CDB59A",
    "ink": "#24170E",
    "accent": "#6B3E1F"
  },
  "scene": "a glass of iced latte and a ceramic cup of raf on a travertine counter, cinnamon sticks and orange peel, soft side window light",
  "layout": "drinks in the middle third; menu list in the top third; keep top 250 px and bottom 300 px free of key content (story UI safe zones)",
  "text_overlay": {
    "brand_mark": "Зерно и Пар",
    "headline": "Зимнее меню",
    "items": [
      "Апельсиновый раф — 320 ₽",
      "Пряный латте — 290 ₽",
      "Какао с маршмеллоу — 260 ₽"
    ]
  },
  "reference_intent": {
    "pinterest_search": "coffee shop instagram story menu design minimal, specialty coffee aesthetic travertine",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `smm-fitness-carousel`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram carousel cover slide: 20-minute workout guide",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#DCE3D2",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#DCE3D2",
    "ink": "#17201A",
    "accent": "#2F6B45"
  },
  "scene": "athletic woman in sage green set doing a lunge in a bright minimalist studio with plywood floor, natural light",
  "layout": "photo right 60%; huge number '20' and headline left; small 'листай →' hint bottom-right; slide counter '1/7' top-right",
  "text_overlay": {
    "brand_mark": "Pulse Club",
    "headline": "Тренировка за 20 минут",
    "hint": "листай →",
    "counter": "1/7"
  },
  "reference_intent": {
    "pinterest_search": "fitness instagram carousel cover design sage green, workout guide social post",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `smm-vk-furniture`

```json
{
  "model": "gpt-image-2",
  "task": "VK community cover for a custom furniture studio",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#D9D2C5",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D9D2C5",
    "ink": "#22201C",
    "accent": "#7A5C3E"
  },
  "scene": "wide interior shot: built-in walnut wardrobe with integrated lighting in a calm living room, linen sofa, morning light",
  "layout": "interior fills canvas; left 40% has a soft gradient for text; three small buttons-like labels under the headline",
  "text_overlay": {
    "brand_mark": "Дом на заказ",
    "headline": "Мебель по вашим размерам",
    "labels": [
      "Замер бесплатно",
      "Своё производство",
      "Гарантия 2 года"
    ]
  },
  "reference_intent": {
    "pinterest_search": "custom furniture vk cover design, walnut built-in wardrobe interior photo",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `smm-tg-channel`

```json
{
  "model": "gpt-image-2",
  "task": "Telegram channel post cover: personal finance rubric",
  "role": "illustration",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#DDE3EC",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#DDE3EC",
    "ink": "#14213D",
    "accent": "#2E5BFF"
  },
  "scene": "flat illustration: a calm piggy bank and a calendar with three coins stacked, simple shapes, paper texture",
  "layout": "illustration right; rubric tag top-left; big headline left; issue number bottom-left",
  "text_overlay": {
    "brand_mark": "Финансы без паники",
    "rubric": "Разбор",
    "headline": "Подушка за 6 месяцев",
    "issue": "#14"
  },
  "reference_intent": {
    "pinterest_search": "telegram channel post cover finance minimal illustration, editorial finance blog cover",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ads-school-offer`

```json
{
  "model": "gpt-image-2",
  "task": "Targeted ad creative for an online design school",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#E6E1F2",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E6E1F2",
    "ink": "#1E1736",
    "accent": "#6C4CF5"
  },
  "scene": "young woman at a desk with a laptop showing a colorful UI design, soft daylight, plants",
  "layout": "photo in a rounded rectangle on the right; offer stack on the left; CTA pill bottom-left",
  "text_overlay": {
    "brand_mark": "Скилл Сад",
    "headline": "Первый заказ через 3 месяца",
    "sub": "Курс веб-дизайна",
    "cta": "Записаться"
  },
  "reference_intent": {
    "pinterest_search": "online course facebook ad creative minimal lavender, edtech ad design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ads-delivery`

```json
{
  "model": "gpt-image-2",
  "task": "Food delivery ad with discount",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#F3D9C4",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#F3D9C4",
    "ink": "#2C140A",
    "accent": "#E8452C"
  },
  "scene": "bowl of poke with salmon, avocado, edamame on a warm terracotta surface, chopsticks, top-down, hard sunlight shadows",
  "layout": "bowl centered lower half; huge discount number top; small conditions line bottom",
  "text_overlay": {
    "brand_mark": "Быстро Еда",
    "headline": "−30% на первый заказ",
    "conditions": "по промокоду ПЕРВЫЙ до 31 декабря"
  },
  "reference_intent": {
    "pinterest_search": "food delivery instagram ad poke bowl hard light, minimal food ad design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ads-app-install`

```json
{
  "model": "gpt-image-2",
  "task": "Story ad for a habit tracker app",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#D3E6E0",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D3E6E0",
    "ink": "#0F2A23",
    "accent": "#1E9E77"
  },
  "scene": "hand holding a modern phone showing a clean habit tracker screen with green progress rings, soft pastel background",
  "layout": "phone centered slightly tilted; headline top; app-store-like generic badge text bottom (no real store logos)",
  "text_overlay": {
    "brand_mark": "Tempo",
    "headline": "Привычка за 21 день",
    "cta": "Скачать бесплатно"
  },
  "reference_intent": {
    "pinterest_search": "app install ad story mockup pastel, habit tracker app ui green",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "Apple App Store logo",
    "Google Play logo"
  ]
}
```

### `ads-realty`

```json
{
  "model": "gpt-image-2",
  "task": "Display banner for a residential complex",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#D8DEE4",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D8DEE4",
    "ink": "#16202A",
    "accent": "#C49A55"
  },
  "scene": "modern residential towers by a river embankment at golden hour, people walking on promenade, warm reflections",
  "layout": "image full-bleed; dark translucent panel on left third with text; gold accent line",
  "text_overlay": {
    "brand_mark": "ЖК Набережный",
    "headline": "Квартиры у воды",
    "sub": "Ипотека от 6%",
    "cta": "Выбрать квартиру"
  },
  "reference_intent": {
    "pinterest_search": "real estate banner riverside golden hour, residential complex ad design premium",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ads-sale`

```json
{
  "model": "gpt-image-2",
  "task": "Retail sale creative for a home decor store",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#EDE4D6",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#EDE4D6",
    "ink": "#2A2420",
    "accent": "#B4472F"
  },
  "scene": "styled shelf with ceramic vases, linen throw and a candle in warm minimal interior",
  "layout": "products center; big sale percentage overlapping slightly with products (behind vase); small dates line",
  "text_overlay": {
    "brand_mark": "Loft Home",
    "headline": "−50%",
    "sub": "Финальная распродажа",
    "dates": "12–15 декабря"
  },
  "reference_intent": {
    "pinterest_search": "home decor sale instagram ad ceramics minimal, interior store sale creative",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-yt-tech`

```json
{
  "model": "gpt-image-2",
  "task": "YouTube thumbnail for a tech review",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#1F2A36",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#1F2A36",
    "ink": "#FFFFFF",
    "accent": "#FFC21A"
  },
  "scene": "surprised man in his 30s holding a sleek unbranded smartphone close to camera, rim light, dark blue studio",
  "layout": "face on right third, phone near center; 2-word headline huge left; yellow arrow pointing to phone",
  "text_overlay": {
    "headline": "ЭТО ПРОВАЛ?",
    "brand_mark": "Гаджет Лаб (tiny, bottom-left)"
  },
  "reference_intent": {
    "pinterest_search": "tech youtube thumbnail high contrast",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "Apple logo on phone",
    "Samsung logo"
  ]
}
```

### `cov-yt-travel`

```json
{
  "model": "gpt-image-2",
  "task": "YouTube thumbnail for a travel vlog",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#C9DCE6",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#C9DCE6",
    "ink": "#0E2230",
    "accent": "#FF6B3D"
  },
  "scene": "woman in orange jacket standing on a cliff above a turquoise fjord, small figure, vast landscape, bright day",
  "layout": "figure at left third; headline top-right; small location chip",
  "text_overlay": {
    "headline": "Норвегия за 50 000 ₽",
    "chip": "Лофотены"
  },
  "reference_intent": {
    "pinterest_search": "travel youtube thumbnail fjord orange jacket, travel vlog cover",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-reels-grid`

```json
{
  "model": "gpt-image-2",
  "task": "Reels cover for a food blog",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#EBDCC6",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#EBDCC6",
    "ink": "#2C1F12",
    "accent": "#C0532A"
  },
  "scene": "overhead shot of a cast iron pan with shakshuka, fresh herbs, bread torn, linen napkin",
  "layout": "headline inside central 1080x1440 safe area (3:4) so it survives profile-grid crop; dish fills frame",
  "text_overlay": {
    "brand_mark": "Кухня Анны",
    "headline": "Шакшука за 15 минут",
    "episode": "Завтраки · 03"
  },
  "reference_intent": {
    "pinterest_search": "food reels cover design, shakshuka overhead editorial",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-podcast`

```json
{
  "model": "gpt-image-2",
  "task": "Podcast cover art for a business podcast",
  "role": "illustration",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#2E2A28",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#2E2A28",
    "ink": "#F4EDE4",
    "accent": "#E2B04A"
  },
  "scene": "two microphones facing each other drawn as bold minimal shapes, warm gold accent, subtle paper texture",
  "layout": "symbol center-top; podcast name bottom in two lines; legible at 300 px",
  "text_overlay": {
    "headline": "Разговоры о деле",
    "sub": "подкаст о малом бизнесе"
  },
  "reference_intent": {
    "pinterest_search": "podcast cover art minimal bold, business podcast artwork",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-yt-banner`

```json
{
  "model": "gpt-image-2",
  "task": "YouTube channel banner for a gaming league",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#24203A",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#24203A",
    "ink": "#FFFFFF",
    "accent": "#7CF2C8"
  },
  "scene": "stylized esports arena with abstract geometric light shapes, controller silhouette, deep violet",
  "layout": "all key content inside central safe band (1546x423 of 2560x1440); schedule chips right",
  "text_overlay": {
    "headline": "Игровая Лига",
    "chips": [
      "Турниры по пятницам",
      "Стримы 19:00"
    ]
  },
  "reference_intent": {
    "pinterest_search": "gaming youtube banner esports dark violet, channel art design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `vid-reels-cafe`

```json
{
  "model": "gpt-image-2",
  "task": "Poster frame of a reel: making pizza",
  "role": "portfolio_card_front",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#C79F7E",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#C79F7E",
    "ink": "#FFFFFF",
    "accent": "#FFFFFF"
  },
  "scene": "chef's hands stretching pizza dough in flour light, motion blur on dough edges, warm oven glow behind",
  "layout": "subtitle-style caption lower third in white rounded box; play icon tiny top-right",
  "text_overlay": {
    "caption": "Тесто зреет 48 часов",
    "brand_mark": "Forno Uno"
  },
  "reference_intent": {
    "pinterest_search": "pizza dough stretching reels frame, cinematic food video still",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `vid-motion-app`

```json
{
  "model": "gpt-image-2",
  "task": "Motion design keyframe: app interface animation",
  "role": "ui_render",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#CFE0DA",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#CFE0DA",
    "ink": "#0F2A23",
    "accent": "#1E9E77"
  },
  "scene": "three floating phone screens of a habit tracker in isometric arrangement with motion trails, UI cards sliding, soft shadows",
  "layout": "screens center; small timeline scrubber bar at bottom to hint it is a video frame",
  "text_overlay": {
    "brand_mark": "Tempo"
  },
  "reference_intent": {
    "pinterest_search": "app motion design keyframe floating screens pastel, ui animation dribbble",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "real phone brand logos"
  ]
}
```

### `vid-shorts-game`

```json
{
  "model": "gpt-image-2",
  "task": "Shorts poster frame for a casual stone-skipping mobile game",
  "role": "game_art",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#9EC3CF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#9EC3CF",
    "ink": "#0B2530",
    "accent": "#FFFFFF"
  },
  "scene": "stylized low-poly lake at sunset, a flat stone skipping across water leaving ripples, numbers '+5 +6 +7' popping above each splash",
  "layout": "stone trajectory diagonal from bottom-left to top-right; hook text top",
  "text_overlay": {
    "hook": "Сколько прыжков?",
    "brand_mark": "Skip Stone"
  },
  "reference_intent": {
    "pinterest_search": "low poly stone skipping game art sunset lake, mobile game shorts thumbnail",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `vid-product-loop`

```json
{
  "model": "gpt-image-2",
  "task": "Product loop frame: serum bottle on rotating plinth",
  "role": "product_render",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#EEDDD5",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#EEDDD5",
    "ink": "#3B2A26",
    "accent": "#C77D6E"
  },
  "scene": "frosted dropper bottle on a travertine round plinth, soft caustic light patterns, rose petals drifting",
  "layout": "bottle exact center; no text except small brand mark",
  "text_overlay": {
    "brand_mark": "Nordlys Skin"
  },
  "reference_intent": {
    "pinterest_search": "cosmetics product loop video still caustics, skincare 3d render pastel",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ai-perfume`

```json
{
  "model": "gpt-image-2",
  "task": "AI product shot: perfume bottle studio scene",
  "role": "product_photo",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#E7D5C0",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E7D5C0",
    "ink": "#2E2216",
    "accent": "#9A6B3F"
  },
  "scene": "unbranded rectangular perfume bottle with amber liquid standing on wet black stone, splash of water frozen mid-air, warm backlight through liquid, sand dune backdrop",
  "layout": "bottle center, slight low angle; no text on image except tiny brand on bottle label",
  "text_overlay": {
    "bottle_label": "AMBRA"
  },
  "reference_intent": {
    "pinterest_search": "perfume product photography amber splash stone, luxury fragrance still life",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "Chanel",
    "Dior",
    "any real perfume brand"
  ]
}
```

### `ai-lemonade`

```json
{
  "model": "gpt-image-2",
  "task": "AI lifestyle scene: lemonade in summer",
  "role": "product_photo",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#F2E7B8",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#F2E7B8",
    "ink": "#2B2A12",
    "accent": "#E2B21C"
  },
  "scene": "tall glass bottle of sparkling lemonade with condensation drops on a sunlit garden table, lemon slices, palm leaf shadows",
  "layout": "bottle left of center; hard sun shadows diagonal",
  "text_overlay": {
    "bottle_label": "CITRO"
  },
  "reference_intent": {
    "pinterest_search": "summer lemonade product photography hard shadows, beverage lifestyle editorial",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ai-interior`

```json
{
  "model": "gpt-image-2",
  "task": "AI interior visualization with client furniture",
  "role": "interior_render",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#DCD3C4",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#DCD3C4",
    "ink": "#26211A",
    "accent": "#6E5640"
  },
  "scene": "calm Japandi living room with a built-in oak wardrobe wall, low linen sofa, paper lamp, late afternoon light",
  "layout": "wardrobe wall is the hero on the right; no text",
  "text_overlay": {},
  "reference_intent": {
    "pinterest_search": "japandi living room oak built in wardrobe, interior visualization warm light",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ai-portrait`

```json
{
  "model": "gpt-image-2",
  "task": "AI headshot for an expert",
  "role": "portrait_photo",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#D9CFC9",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D9CFC9",
    "ink": "#2A2422",
    "accent": "#7C5E52"
  },
  "scene": "confident woman in her 30s in a camel blazer, soft window light, neutral beige wall, natural skin texture with pores",
  "layout": "half-body portrait, eyes on upper third; no text",
  "text_overlay": {},
  "reference_intent": {
    "pinterest_search": "personal brand photoshoot beige editorial portrait, expert headshot natural light",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "celebrity likeness",
    "uncanny smile"
  ]
}
```

### `deck-pitch`

```json
{
  "model": "gpt-image-2",
  "task": "Pitch deck slide: market size",
  "role": "slide",
  "output": {
    "format": "single_image",
    "aspect_ratio": "16:9",
    "generate_size": "1536x1024",
    "final_size": "1280x720"
  },
  "canvas": {
    "background": "#E2E6EE",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E2E6EE",
    "ink": "#121826",
    "accent": "#3D5AFE"
  },
  "scene": "clean slide with three concentric circles TAM/SAM/SOM in blue tints, small product screenshot card at right",
  "layout": "title top-left; circles left-center with values; slide number bottom-right",
  "text_overlay": {
    "title": "Рынок",
    "values": [
      "TAM 120 млрд ₽",
      "SAM 18 млрд ₽",
      "SOM 900 млн ₽"
    ],
    "page": "04",
    "brand_mark": "Tempo"
  },
  "reference_intent": {
    "pinterest_search": "startup pitch deck market size slide minimal, tam sam som slide design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `deck-guide`

```json
{
  "model": "gpt-image-2",
  "task": "Lead magnet guide: cover page A4",
  "role": "print_layout",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#E8E2D6",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#E8E2D6",
    "ink": "#1B1A17",
    "accent": "#2E5BFF"
  },
  "scene": "magazine-like cover: a cropped photo of hands holding a cup and a notebook with budget table, plus big typographic title",
  "layout": "title top half in two lines; photo bottom half with rounded corners; small author line",
  "text_overlay": {
    "title": "Деньги без стресса",
    "sub": "Гайд на 8 страниц",
    "brand_mark": "Финансы без паники"
  },
  "reference_intent": {
    "pinterest_search": "lead magnet guide cover design editorial, pdf guide cover minimal",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `deck-menu`

```json
{
  "model": "gpt-image-2",
  "task": "Coffee shop menu A4",
  "role": "print_mockup",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#D9C4A9",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters"
  },
  "color_system": {
    "bg": "#D9C4A9",
    "ink": "#24170E",
    "accent": "#6B3E1F"
  },
  "scene": "printed A4 menu lying on a wooden counter next to a cup, shot from above, paper texture visible",
  "layout": "menu sheet occupies 80%; two columns: Кофе and Выпечка, prices right-aligned with dotted leaders",
  "text_overlay": {
    "brand_mark": "Зерно и Пар",
    "columns": {
      "Кофе": [
        "Эспрессо 160",
        "Капучино 230",
        "Раф 290"
      ],
      "Выпечка": [
        "Круассан 180",
        "Синнабон 240",
        "Чизкейк 310"
      ]
    }
  },
  "reference_intent": {
    "pinterest_search": "coffee shop menu design minimal print mockup, cafe menu a4 typography",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "prices misaligned"
  ]
}
```

### `smm-bakery-stories-set`

```json
{
  "model": "gpt-image-2",
  "task": "Presentation image: set of 4 Instagram stories for a French-style bakery, shown as rounded phone-story mockups on a bokeh background",
  "role": "presentation_mockup",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#14277A",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "35mm film photography look, natural imperfect light, real textures",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#14277A",
    "ink": "#FFFFFF",
    "accent": "#F3E9D6",
    "extra": [
      "#C98A3D"
    ]
  },
  "scene": "background: warm out-of-focus bakery lights bokeh, amber and brown. Four rounded-rectangle story mockups in a 2x2 grid, each with thin story progress bar and a generic 'Отправить сообщение' pill at the bottom (no Instagram logo). Story 1: solid deep cobalt blue with huge white uppercase grotesk headline. Story 2: madeleines lined diagonally on branded wrapping paper with a repeated blue monogram 'С'. Story 3: extreme close-up of a person biting a glossy brioche, centered white headline. Story 4: takeaway paper cup with cobalt lid and serif wordmark on a metal counter, small two-line caption",
  "layout": "2x2 grid of mockups, equal size, 7% gaps, slightly overlapping the bokeh; whole set centered",
  "text_overlay": {
    "brand_mark": "Синица (circle avatar with monogram С + handle 'sinitsa.bakery 3ч' on each story)",
    "story_1": "СВЕЖАЯ ВЫПЕЧКА КАЖДЫЙ ДЕНЬ!",
    "story_3": "ПРИХОДИ И ПОПРОБУЙ",
    "story_4": "Утренний кофе с собой уже ждёт"
  },
  "reference_intent": {
    "pinterest_search": "bakery instagram stories mockup blue, boulangerie branding cobalt stories set grain",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-bakery-stories.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "Instagram logo",
    "Boulangerie Blue",
    "letter B monogram"
  ]
}
```

### `smm-bakery-cobalt`

```json
{
  "model": "gpt-image-2",
  "task": "Single Instagram story: cobalt typographic announcement for the same bakery",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "9:16",
    "generate_size": "1024x1536",
    "final_size": "900x1600"
  },
  "canvas": {
    "background": "#14277A",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "35mm film photography look, natural imperfect light, real textures",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#14277A",
    "ink": "#FFFFFF",
    "accent": "#F3E9D6"
  },
  "scene": "solid deep cobalt field with analog grain, huge white uppercase grotesk headline stacked in 5 short lines, small circular monogram top-left",
  "layout": "headline left-aligned, starts at 30% height, occupies 60% width; nothing else",
  "text_overlay": {
    "brand_mark": "Синица",
    "headline": "СВЕЖАЯ ВЫПЕЧКА КАЖДЫЙ ДЕНЬ!"
  },
  "reference_intent": {
    "pinterest_search": "cobalt blue typographic instagram story bakery, bold grotesk poster story",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-bakery-stories.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `deck-editorial-posters`

```json
{
  "model": "gpt-image-2",
  "task": "Presentation image: 3x3 grid of editorial posters and pages for a fictional fashion studio campaign",
  "role": "presentation_grid",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#111111",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "Swiss-editorial poster system, strict grid, flat color fields, fashion-magazine restraint",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "flat print look with subtle paper texture; photos are editorial film portraits",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#111111",
    "ink": "#1A1A1A",
    "accent": "#E3402F",
    "extra": [
      "#7FA0E0",
      "#F2EEE6"
    ]
  },
  "scene": "near-black background. 3x3 grid of portrait pages: (1) red event poster with a glass object and white grotesk lines; (2) white page with blue frame around a black-and-white photo of a woman from behind in a fur collar, big word 'НОРД'; (3) spiral notebook with centered uppercase manifesto; (4) beige film portrait of a woman in profile with gold earring, tiny vertical text and barcode; (5) red page with dense uppercase justified manifesto; (6) spiral notebook page with butter-yellow handbag on eggs and serif headline; (7) periwinkle blue page with serif quote; (8) cream page with egg carton and red grotesk lines; (9) red page with huge 'О/З 2026/27' bleeding off edges",
  "layout": "strict 3x3 grid, equal cells, 1.5% gutters, consistent margins inside each page",
  "text_overlay": {
    "studio_name": "Норд Студио",
    "poster_1": "Вечер студии · 14 декабря",
    "page_2": "НОРД",
    "page_5": "ДИЗАЙН С НАМЕРЕНИЕМ",
    "page_7": "Пусть каждый выбор говорит о том, кем ты становишься.",
    "page_8": "ЧИСТЫЕ ЛИНИИ\nПРОСТАЯ ФОРМА",
    "page_9": "О/З 2026/27"
  },
  "reference_intent": {
    "pinterest_search": "editorial fashion poster grid red blue cream, swiss poster system magazine layout",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-editorial-posters.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "Neutra",
    "unreadable dense text blocks rendered as gibberish in headlines"
  ]
}
```

### `smm-therapy-carousel`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram feed preview for a psychologist: bold red and cream carousel system",
  "role": "presentation_grid",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#F1ECE4",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "35mm film photography look, natural imperfect light, real textures",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#F1ECE4",
    "ink": "#D6332B",
    "accent": "#FFFFFF",
    "extra": [
      "#E7B547"
    ]
  },
  "scene": "3x3 grid of square posts: candid 35mm photos of young people in denim and stripes in warm 70s interiors, alternated with typographic slides. Typographic slides: cream background with huge red ultra-condensed uppercase headline and small two-column body text; red slides with cream headline; rubric chips row at top; small arrow button bottom-right. One photo slide has a red sticker label 'Сессия 1'",
  "layout": "exact 3x3 grid, 1.2% white gutters, every typographic slide uses the same chip row and margins",
  "text_overlay": {
    "brand_mark": "Тихо внутри",
    "chips": [
      "Тревога",
      "Я",
      "Выгорание",
      "Разговор с собой"
    ],
    "slide_headlines": [
      "КОГДА УСТАЛ…",
      "*ПЕРЕГРУЗ",
      "РАЗГОВОР С СОБОЙ",
      "РАСТИ БЕРЕЖНО"
    ],
    "sticker": "Сессия 1"
  },
  "reference_intent": {
    "pinterest_search": "therapy instagram carousel red cream condensed type, psychologist instagram aesthetic 70s film",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-bold-carousel.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "gibberish in headlines",
    "English text"
  ]
}
```

### `smm-therapy-slide`

```json
{
  "model": "gpt-image-2",
  "task": "Single carousel slide: bold typographic statement for a psychologist",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#F1ECE4",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "35mm film photography look, natural imperfect light, real textures",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#F1ECE4",
    "ink": "#D6332B",
    "accent": "#D6332B"
  },
  "scene": "cream paper background with subtle grain, giant red ultra-condensed uppercase headline over 3 lines, row of 4 small pill chips at the top (last one filled red), two short columns of small red body text at the bottom, small red arrow pill bottom-right",
  "layout": "headline centered horizontally, upper half; body text two columns lower third",
  "text_overlay": {
    "chips": [
      "Тревога",
      "Я",
      "Выгорание",
      "Разговор с собой"
    ],
    "headline": "КОГДА УСТАЛ ДЕЛАТЬ ВИД",
    "body_left": "Если узнаёшь себя —",
    "body_right": "Бывает момент, когда улыбка больше не подходит. Ты отвечаешь «всё нормально» на автомате."
  },
  "reference_intent": {
    "pinterest_search": "bold condensed red typography instagram slide cream, therapy carousel slide design",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-bold-carousel.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `deck-cafe-posters`

```json
{
  "model": "gpt-image-2",
  "task": "Presentation image: 6 minimal posters for a specialty coffee shop laid on long green grass",
  "role": "presentation_grid",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "clean print posters with naive black marker drawings; grass photographed in daylight",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#111111",
    "accent": "#8C8580"
  },
  "scene": "background: lush long green grass seen from above. On top, a 3x2 grid of A-format posters touching each other: (1) white with a hand-drawn mug icon in big parentheses; (2) macro photo of bread crumb with white irregular blob shapes containing tiny menu text; (3) white with hand-drawn croissant in parentheses; (4) gray-lilac photo of a croissant on a ceramic plate with hard shadow; (5) white with a black naive bird drawing and a speech bubble 'кар-кар'; (6) pour-over coffee from a glass jug into a ceramic cup. Each poster has a small lowercase wordmark at the bottom and a slash-separated italic info line at the top",
  "layout": "posters form one tight rectangle centered, 8% grass visible around",
  "text_overlay": {
    "wordmark": "сорока",
    "info_line": "specialty coffee and bakery/ ул. Покровка, 12/ пн-вс 8:00-21:00/",
    "bubble": "кар-кар",
    "blob_labels": [
      "банановый хлеб",
      "чизкейк",
      "шу с брусникой"
    ]
  },
  "reference_intent": {
    "pinterest_search": "minimal coffee shop posters hand drawn icons parentheses, cafe branding posters on grass",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-cafe-doodles.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "кукушка",
    "cuckoo bird",
    "kukushka"
  ]
}
```

### `smm-picnic-collage`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram post: playful cut-out collage for a picnic wine bar",
  "role": "collage_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "playful Gen-Z cut-out collage like Xiaohongshu/Pinterest moodboards: real photos cut with clean edges, placed on grass or flat color, hand-drawn chalk doodles, curved type on path",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "photographic cut-outs with soft contact shadows, sticker-like edges, a lot of air",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#1A1A1A",
    "accent": "#3E8E3A"
  },
  "scene": "white background; a torn-edge patch of real green lawn at the bottom; a single wine glass with pale wine standing on the grass with a soft shadow; small hand-written outline logo in an oval top-right; a short lowercase sentence top-left cut off by the edge",
  "layout": "glass slightly right of center; lots of white space",
  "text_overlay": {
    "logo": "пикник",
    "line": "немного вина в парке."
  },
  "reference_intent": {
    "pinterest_search": "cut out collage grass wine glass minimal, xiaohongshu aesthetic poster",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-collage-genz.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `ads-sofa-collage`

```json
{
  "model": "gpt-image-2",
  "task": "Ad creative: furniture cut-out collage with curved text",
  "role": "collage_ad",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "playful Gen-Z cut-out collage like Xiaohongshu/Pinterest moodboards: real photos cut with clean edges, placed on grass or flat color, hand-drawn chalk doodles, curved type on path",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "photographic cut-outs with soft contact shadows, sticker-like edges, a lot of air",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#111111",
    "accent": "#4FA36A"
  },
  "scene": "white background; cut-out photos of an inflatable transparent armchair, a glossy green leather armchair and a black leather lounge chair with chrome legs, scattered cushions; bold black grotesk text running along a curved path between them",
  "layout": "objects arranged diagonally top-left to bottom-right; curved text arc through the middle",
  "text_overlay": {
    "curved_text": "подарок для твоего дивана",
    "brand_mark": "МЯГКО (small, bottom-left)"
  },
  "reference_intent": {
    "pinterest_search": "furniture cut out collage curved text ad, playful furniture store poster",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-collage-genz.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-garden-poster`

```json
{
  "model": "gpt-image-2",
  "task": "Event poster cover: community garden day",
  "role": "poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#7FA35A",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "playful Gen-Z cut-out collage like Xiaohongshu/Pinterest moodboards: real photos cut with clean edges, placed on grass or flat color, hand-drawn chalk doodles, curved type on path",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "photographic cut-outs with soft contact shadows, sticker-like edges, a lot of air",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#7FA35A",
    "ink": "#FFFFFF",
    "accent": "#FFFFFF"
  },
  "scene": "photo of a wide green meadow with grazing sheep under an overcast sky; white chalk-like hand-drawn doodles of three flowers in pots in the center; huge white grotesk title at the top with an asterisk",
  "layout": "title top 20%; doodles center; tiny two lines of event info at the bottom",
  "text_overlay": {
    "title": "ОБЩИЙ* САД",
    "info": "9 августа · 12:00 · Парк Сокольники"
  },
  "reference_intent": {
    "pinterest_search": "community garden poster chalk doodles meadow, event poster white grotesk field",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-collage-genz.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `cov-blue-notice`

```json
{
  "model": "gpt-image-2",
  "task": "Social post: minimal blue poster with a person cut-out and oversized italic type",
  "role": "collage_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#4E90F0",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "playful Gen-Z cut-out collage like Xiaohongshu/Pinterest moodboards: real photos cut with clean edges, placed on grass or flat color, hand-drawn chalk doodles, curved type on path",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "photographic cut-outs with soft contact shadows, sticker-like edges, a lot of air",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening"
  },
  "color_system": {
    "bg": "#4E90F0",
    "ink": "#111111",
    "accent": "#F2D33A"
  },
  "scene": "flat saturated sky-blue background; a photo cut-out of an older man in glasses and a light blue sweater looking right, placed bottom-right; a yellow bus stop sign on a thin pole on the left; huge black italic letters partially cropped by the left edge",
  "layout": "giant word cropped by canvas edge; small 'анонс' label top-right",
  "text_overlay": {
    "big_word": "отпуск",
    "label": "анонс"
  },
  "reference_intent": {
    "pinterest_search": "blue minimal poster cut out person bus stop, playful editorial instagram post",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref-collage-genz.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product"
  ]
}
```

### `v2-agency-tone`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram post for an SMM agency: typographic statement",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "flat white background, giant acid-lime extended grotesk uppercase words stacked, a black loose handwritten script phrase written across them at an angle, a few lime dots cropped at bottom-right",
  "layout": "lime type occupies 70% and touches left edge; script crosses the middle; tiny handle top-center",
  "text_overlay": {
    "handle": "@smysl.prod",
    "big": "ТОН ГОЛОСА",
    "script": "заказывали?"
  },
  "reference_intent": {
    "pinterest_search": "smm agency instagram lime typography script overlay",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-agency-lime-blue.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-agency-blue-card`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram post: B&W photo with a cobalt card",
  "role": "editorial_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "black-and-white long exposure photo of a night train platform with light streaks; a cobalt blue rectangle card placed off-center with white text and a thin arrow; small mono labels in corners",
  "layout": "card occupies 45% width, left-center; photo full bleed",
  "text_overlay": {
    "card": "// ТАРГЕТА БОЛЬШЕ НЕТ. ЧТО ДАЛЬШЕ?",
    "label_tl": "@smysl.prod",
    "label_br": "разбор 07"
  },
  "reference_intent": {
    "pinterest_search": "black and white photo cobalt card overlay instagram agency",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-agency-lime-blue.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-agency-burst`

```json
{
  "model": "gpt-image-2",
  "task": "Instagram post: lime starburst shape with copy",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "flat light gray background with a huge acid-lime irregular star/burst shape cropped by edges; black small text block left; tiny wordmark bottom",
  "layout": "burst behind text; text block in left third",
  "text_overlay": {
    "title": "ЧТО ДЕЛАТЬ С КОНТЕНТОМ СЕЙЧАС",
    "body": "Как вернуться в соцсети и не потерять связь с аудиторией",
    "wordmark": "smysl.prod"
  },
  "reference_intent": {
    "pinterest_search": "lime burst shape minimal agency post",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-agency-lime-blue.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-acid-team`

```json
{
  "model": "gpt-image-2",
  "task": "Agency intro post: aerial sports court with huge lime word",
  "role": "editorial_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "aerial film photo of a green outdoor basketball court with a few players and long evening shadows; giant acid-lime extended grotesk word over it, small calligraphic script word above it; justified small lime paragraph with wide word spacing",
  "layout": "big word across full width in upper third",
  "text_overlay": {
    "script": "the",
    "big": "КОМАНДА",
    "paragraph": "ВОЛНА — СТУДИЯ ЦИФРОВОГО МАРКЕТИНГА ИЗ ПЕТЕРБУРГА. ШЕСТЬ ЛЕТ ДЕЛАЕМ БРЕНДЫ, КОТОРЫЕ ЗАМЕЧАЮТ."
  },
  "reference_intent": {
    "pinterest_search": "acid lime typography over aerial basketball court editorial",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-acid-editorial.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-acid-smoke-car`

```json
{
  "model": "gpt-image-2",
  "task": "Key visual: white retro sports car in pink smoke",
  "role": "key_visual",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#E8506E",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#E8506E",
    "ink": "#FFFFFF",
    "accent": "#C8F03C"
  },
  "scene": "unbadged white 1980s wedge sports car drifting through dense hot-pink colored smoke, dark asphalt, high-energy flash photography, no logos on the car",
  "layout": "car diagonal from bottom-left to top-right, smoke fills frame; no text",
  "text_overlay": {},
  "reference_intent": {
    "pinterest_search": "white retro sports car pink smoke editorial photography",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-acid-editorial.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram",
    "car brand logos",
    "license plate text"
  ]
}
```

### `v2-acid-glitch`

```json
{
  "model": "gpt-image-2",
  "task": "Manifesto post on VHS glitch background",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "full-bleed gray VHS noise and RGB glitch bands; justified uppercase acid-lime grotesk manifesto with huge word spacing filling the square",
  "layout": "text block edge to edge with 5% margins, justified, 8 lines",
  "text_overlay": {
    "manifesto": "КОМАНДА ДИЗАЙНЕРОВ И РАЗРАБОТЧИКОВ, КОТОРЫЕ ДЕЛАЮТ БРЕНДЫ И ЦИФРОВЫЕ ВЕЩИ, КОТОРЫЕ ВАЖНЫ"
  },
  "reference_intent": {
    "pinterest_search": "vhs glitch background lime justified typography manifesto",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-acid-editorial.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-acid-merch`

```json
{
  "model": "gpt-image-2",
  "task": "Merch: white t-shirt back print",
  "role": "merch_mockup",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#C8F03C",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#C8F03C",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "studio photo of a person from behind wearing a white t-shirt; back print: acid-lime rectangle with black grotesk lines mixed with calligraphic script, a barcode and tiny mono data",
  "layout": "torso fills frame, print centered on back",
  "text_overlay": {
    "print_lines": [
      "ВОЛНА + КО",
      "САНКТ-Петербург",
      "МАРКЕТИНГ СТУДИЯ"
    ],
    "script_word": "Петербург"
  },
  "reference_intent": {
    "pinterest_search": "streetwear t-shirt back print lime agency merch",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-acid-editorial.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram",
    "face visible"
  ]
}
```

### `v2-acid-services`

```json
{
  "model": "gpt-image-2",
  "task": "Services poster: script + centered grotesk list",
  "role": "print_layout",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "white paper, elegant calligraphic script title, a plus sign, centered uppercase grotesk list, tiny justified footer text",
  "layout": "classic centered composition, lots of air",
  "text_overlay": {
    "script": "Услуги",
    "list": [
      "СТРАТЕГИЯ БРЕНДА",
      "АЙДЕНТИКА",
      "КОНТЕНТ-МАРКЕТИНГ",
      "НЕЙМИНГ",
      "УПАКОВКА И ПЕЧАТЬ",
      "ВЕБ И ДИДЖИТАЛ"
    ]
  },
  "reference_intent": {
    "pinterest_search": "services poster calligraphic script centered grotesk",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-acid-editorial.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-music-portrait`

```json
{
  "model": "gpt-image-2",
  "task": "Music label poster: 70s film portrait with system labels",
  "role": "identity_poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#F3EEE3",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#F3EEE3",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "1970s film portrait of a long-haired man with round glasses and moustache in a white shirt, warm dark background; bottom: inflated outline bubble wordmark, pixel raccoon icon in a white square, row of tiny mono system labels, stereo/sound/quality checkbox list",
  "layout": "portrait full bleed; wordmark lower third; label system along bottom and top-right",
  "text_overlay": {
    "wordmark": "енот music",
    "labels": [
      "SP-011",
      "EST-2014",
      "Стерео",
      "Звук",
      "Качество"
    ]
  },
  "reference_intent": {
    "pinterest_search": "music label identity poster film portrait mono labels",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-music-identity.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-music-serif`

```json
{
  "model": "gpt-image-2",
  "task": "Music label poster: display serif statement on cream",
  "role": "identity_poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#F3EEE3",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#F3EEE3",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "cream paper; huge high-contrast display serif text; a small pixel map icon, an orbit-play symbol, a square photo of an artist sitting on water; tiny mono labels and a bordered code tag",
  "layout": "serif wordmark top, photo right-middle, serif statement bottom",
  "text_overlay": {
    "wordmark": "Енот Music®",
    "statement": "Двигаем сцену с <2014>",
    "tag": "SP-011"
  },
  "reference_intent": {
    "pinterest_search": "display serif music poster cream pixel icons",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-music-identity.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-music-pixel`

```json
{
  "model": "gpt-image-2",
  "task": "Music label poster: giant pixel symbols + blackletter",
  "role": "identity_poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#F3EEE3",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#F3EEE3",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "cream background, giant black bitmap pixel raccoon head and pixel vinyl record side by side, serif headline above, blackletter-mixed wordmark below, micro labels",
  "layout": "pixel icons centered huge; headline top; wordmark bottom",
  "text_overlay": {
    "headline": "Меломаны",
    "wordmark": "ЕНОТ® MUSIC"
  },
  "reference_intent": {
    "pinterest_search": "pixel icon blackletter music poster",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-music-identity.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-music-dark`

```json
{
  "model": "gpt-image-2",
  "task": "Music label poster: black with world map and circular text",
  "role": "identity_poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#0E0E0E",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#0E0E0E",
    "ink": "#F3EEE3",
    "accent": "#F3EEE3"
  },
  "scene": "black poster; white ellipse world map at top; serif artist name; circular text on a path; small square portrait photo bottom-right; numbered list in mono",
  "layout": "strict grid, thin rules",
  "text_overlay": {
    "artist": "Зоя Ибрагимова",
    "circle_text": "Енот Music · меломаны ·",
    "list": [
      "01 Фестиваль",
      "02 Студия",
      "03 Рекордс"
    ]
  },
  "reference_intent": {
    "pinterest_search": "black music poster world map circular text serif",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-music-identity.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-bw-wordmark`

```json
{
  "model": "gpt-image-2",
  "task": "Brand post: huge lowercase wordmark on black",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#000000",
    "accent": "#E8503A"
  },
  "scene": "solid black; giant bold lowercase white grotesk wordmark with an asterisk, cropped by right edge",
  "layout": "wordmark vertically centered, bleeding right",
  "text_overlay": {
    "wordmark": "*тема"
  },
  "reference_intent": {
    "pinterest_search": "black white bold lowercase wordmark asterisk",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-bw-flash-fact`

```json
{
  "model": "gpt-image-2",
  "task": "Post: flash paparazzi photo with a fact",
  "role": "editorial_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#000000",
    "accent": "#E8503A"
  },
  "scene": "paparazzi-style flash photo of a woman with sunglasses on a night street; small white 'знали ли вы?' label; a stat sentence in white bold grotesk; vertical wordmark on the right edge",
  "layout": "photo full bleed, text block bottom-left",
  "text_overlay": {
    "label": "знали ли вы?",
    "stat": "85% людей судят о бренде по мобильной версии сайта",
    "vertical": "*тема"
  },
  "reference_intent": {
    "pinterest_search": "paparazzi flash photo bold white type instagram",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram",
    "celebrity likeness"
  ]
}
```

### `v2-bw-availability`

```json
{
  "model": "gpt-image-2",
  "task": "Post: branding availability calendar",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#000000",
    "accent": "#E8503A"
  },
  "scene": "white background, a thin black circle with text around it, a pill-outlined word inside, small table of months and free spots",
  "layout": "circle centered; table inside the circle",
  "text_overlay": {
    "pill": "брендинг",
    "rows": [
      "ЯНВАРЬ — 1 место",
      "ФЕВРАЛЬ — 2 места",
      "МАРТ — 1 место"
    ],
    "circle_text": "запись на первый квартал открыта"
  },
  "reference_intent": {
    "pinterest_search": "minimal branding availability post circle text",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-bw-chrome`

```json
{
  "model": "gpt-image-2",
  "task": "3D key visual: chrome letter with a star",
  "role": "3d_render",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#EDEDED",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#EDEDED",
    "ink": "#111111",
    "accent": "#E8503A"
  },
  "scene": "a liquid chrome 3D lowercase letter 'т' with iridescent reflections and a small glossy red star, on light gray seamless backdrop, soft shadow",
  "layout": "object centered, 40% of frame; no other text",
  "text_overlay": {},
  "reference_intent": {
    "pinterest_search": "chrome 3d letter y2k iridescent star",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-bw-billboard`

```json
{
  "model": "gpt-image-2",
  "task": "Out-of-home mockup: billboard in the city",
  "role": "ooh_mockup",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#000000",
    "accent": "#E8503A"
  },
  "scene": "low-angle photo of a dark billboard on a building against a bright blue sky; white bold grotesk slogan on the billboard",
  "layout": "billboard occupies upper 60%",
  "text_overlay": {
    "slogan": "Мы делаем место."
  },
  "reference_intent": {
    "pinterest_search": "billboard mockup blue sky bold slogan",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-bw-palette`

```json
{
  "model": "gpt-image-2",
  "task": "Brand palette sheet: rounded swatches grid",
  "role": "brand_sheet",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#111111",
    "accent": "#E8503A"
  },
  "scene": "white background, 3x3 grid of rounded-square color swatches: coral, black, pale teal, black, pink, black, sage, black, sky blue; tiny hex codes in mono under each",
  "layout": "perfect grid, equal gaps",
  "text_overlay": {
    "hex_codes": [
      "#E8503A",
      "#111111",
      "#9FD3D0",
      "#111111",
      "#F2A7C8",
      "#111111",
      "#9DB98A",
      "#111111",
      "#A9C9F0"
    ]
  },
  "reference_intent": {
    "pinterest_search": "brand color palette rounded swatches grid",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-bw-bold.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram",
    "wrong hex text"
  ]
}
```

### `v2-genz-brackets`

```json
{
  "model": "gpt-image-2",
  "task": "Post: oversized bracket wordmark with selection box",
  "role": "editorial_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#E6E6E6",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#E6E6E6",
    "ink": "#111111",
    "accent": "#2F6BFF"
  },
  "scene": "light gray; huge white bold letters in brackets cropped at top; a man sitting on a chair in front of a retro CRT monitor; a blue Figma-like selection rectangle with square handles around an italic word",
  "layout": "bracket word across top; man center; selection box bottom-right",
  "text_overlay": {
    "bracket_word": "(СКРЫТО)",
    "selected_word": "История"
  },
  "reference_intent": {
    "pinterest_search": "brackets typography selection box handles genz post",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-genz-brackets.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-genz-objects`

```json
{
  "model": "gpt-image-2",
  "task": "Post: type set with real object cut-outs",
  "role": "typographic_post",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#FFFFFF",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#FFFFFF",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "white; lines of black grotesk words interleaved with small photographed objects (binder clip, glass eye, Esc keyboard key, pencil, typewriter, beige computer) each with a tiny index number",
  "layout": "3 lines of mixed type and objects, left aligned",
  "text_overlay": {
    "line1": "новое",
    "line2": "поколение",
    "line3": "КРЕАТОРОВ"
  },
  "reference_intent": {
    "pinterest_search": "type with object cutouts index numbers",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-genz-brackets.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-genz-flash-portrait`

```json
{
  "model": "gpt-image-2",
  "task": "Editorial portrait with hard flash",
  "role": "portrait_photo",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#F2EFEA",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#F2EFEA",
    "ink": "#111111",
    "accent": "#2F6BFF"
  },
  "scene": "close-up of a woman with short bangs and thick black glasses, white turtleneck, hard on-camera flash, sideways glance, real skin texture",
  "layout": "face fills frame; no text",
  "text_overlay": {},
  "reference_intent": {
    "pinterest_search": "hard flash editorial portrait glasses",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-genz-brackets.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram",
    "celebrity likeness"
  ]
}
```

### `v2-genz-archive`

```json
{
  "model": "gpt-image-2",
  "task": "Post: man at desk in a paper archive",
  "role": "editorial_photo",
  "output": {
    "format": "single_image",
    "aspect_ratio": "4:5",
    "generate_size": "1024x1536",
    "final_size": "960x1200"
  },
  "canvas": {
    "background": "#E9E4DA",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#E9E4DA",
    "ink": "#111111",
    "accent": "#111111"
  },
  "scene": "a man in a suit typing on a typewriter at a wooden desk in a tall archive of file boxes, crumpled paper everywhere, a wall clock; small bracketed caption on the desk front",
  "layout": "symmetric frontal composition",
  "text_overlay": {
    "caption": "(построй свой бренд)"
  },
  "reference_intent": {
    "pinterest_search": "surreal archive desk crumpled paper editorial",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references",
    "local_reference_images": [
      "design-src/content-feed/refs/ref2-genz-brackets.png"
    ]
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-pixel-flash`

```json
{
  "model": "gpt-image-2",
  "task": "Poster: pixel gradient with flash bursts",
  "role": "abstract_poster",
  "output": {
    "format": "single_image",
    "aspect_ratio": "3:4",
    "generate_size": "1024x1536",
    "final_size": "900x1200"
  },
  "canvas": {
    "background": "#0B0B0B",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#0B0B0B",
    "ink": "#FFFFFF",
    "accent": "#FF4FD8",
    "extra": [
      "#3DF2FF"
    ]
  },
  "scene": "black background with a large pixelated (bitmap dithered) gradient blob in magenta and cyan, sharp four-point star flash glints, huge white display word partly behind the blob, mono coordinates in corners",
  "layout": "blob center-right; word bottom-left",
  "text_overlay": {
    "word": "ВСПЫШКА",
    "corners": [
      "N 55.75",
      "E 37.61",
      "01/12",
      "v.2"
    ]
  },
  "reference_intent": {
    "pinterest_search": "pixel dither gradient flash star poster",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```

### `v2-symbol-sheet`

```json
{
  "model": "gpt-image-2",
  "task": "Brand symbol sheet: custom glyphs grid",
  "role": "brand_sheet",
  "output": {
    "format": "single_image",
    "aspect_ratio": "1:1",
    "generate_size": "1024x1024",
    "final_size": "1080x1080"
  },
  "canvas": {
    "background": "#F4F1EA",
    "safe_margins": "6% on all sides; nothing important outside"
  },
  "global_style": {
    "visual_language": "work of a top independent branding studio as seen on Pinterest/Behance/Are.na: bold, witty, confident, editorial, art-directed. It must look like it belongs next to the references, never like a marketplace template",
    "typography": "deliberate type pairing as specified per card (e.g. extended grotesk + calligraphic script, didone serif + blackletter, mono labels + display serif, ultra-bold lowercase grotesk). Huge type is allowed to crop off canvas edges. Micro-typography: tiny mono labels, codes, index numbers, barcodes as graphic texture. Cyrillic spelled exactly as given",
    "graphic_devices": "symbols and custom glyphs (asterisks, brackets, arrows, stars, registered marks), pixel/bitmap graphics, hard camera flash, film grain, glitch/VHS, chrome 3D letters, flat color blocks — only the ones listed per card",
    "rendering": "real photography with on-camera flash or 35mm film; flat graphic areas are perfectly flat; print-like crispness",
    "finish": "film grain 4-8% on photos only; no glossy AI sheen"
  },
  "color_system": {
    "bg": "#F4F1EA",
    "ink": "#111111",
    "accent": "#1E3CFF"
  },
  "scene": "off-white sheet with a 4x4 grid of bold custom symbols: asterisks, arrows, brackets, stars, circles, a pixel heart; one symbol in cobalt; tiny mono index numbers and a thin grid",
  "layout": "perfect 4x4 grid with hairlines; title small top-left",
  "text_overlay": {
    "title": "Символы бренда / 16"
  },
  "reference_intent": {
    "pinterest_search": "brand symbol system grid asterisk arrows",
    "keep": "mood, lighting, color restraint, composition rhythm",
    "reject": "copying any specific photo, faces or logos from references"
  },
  "consistency_rules": [
    "looks like a real deliverable a designer would post on Behance",
    "brand is fictional: only the brand name given here, no real logos",
    "text is short and legible at 300 px card width"
  ],
  "negative_prompt": [
    "misspelled or garbled Cyrillic",
    "Latin letters inside Russian words",
    "extra text not listed in text_overlay",
    "lorem ipsum",
    "fake UI chrome, browser frames, phone frames unless requested",
    "watermarks",
    "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)",
    "stock-photo watermark",
    "deformed hands",
    "extra fingers",
    "melted or warped product geometry",
    "duplicated objects",
    "plastic AI skin",
    "oversaturated HDR look",
    "neon cyberpunk glow",
    "cheap clip-art icons",
    "gradient mesh backgrounds from 2016",
    "drop shadows on text",
    "more than 2 typefaces",
    "text touching canvas edges",
    "cropped headline",
    "low resolution",
    "jpeg artifacts",
    "blur on the product",
    "generic marketplace or stock-template look",
    "beige lifestyle cliché",
    "centered product on pastel backdrop",
    "corporate clip-art",
    "rounded friendly UI badges",
    "emoji",
    "soft gradients",
    "AI glossy skin",
    "symmetrical boring layout",
    "real brand names: sence, BER2Y, Coala, posa, HDDN, Ferrari, Nike, Instagram"
  ]
}
```
