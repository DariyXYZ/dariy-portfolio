"""Собирает ТЗ для Codex: по JSON-промпту (схема nano-banana-json-prompts) на каждую карточку ленты."""
import json, sys, io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
OUT = sys.argv[1]

GEN = {  # ratio -> (generation size, final width x height)
    "9:16": ("1024x1536", "900x1600"),
    "3:4": ("1024x1536", "900x1200"),
    "4:5": ("1024x1536", "960x1200"),
    "1:1": ("1024x1024", "1080x1080"),
    "4:3": ("1536x1024", "1280x960"),
    "16:9": ("1536x1024", "1280x720"),
}

NEG_BASE = [
    "misspelled or garbled Cyrillic", "Latin letters inside Russian words", "extra text not listed in text_overlay",
    "lorem ipsum", "fake UI chrome, browser frames, phone frames unless requested", "watermarks", "signatures",
    "real brand logos (Apple, Nike, Wildberries, Ozon, Instagram, YouTube, VK)", "stock-photo watermark",
    "deformed hands", "extra fingers", "melted or warped product geometry", "duplicated objects",
    "plastic AI skin", "oversaturated HDR look", "neon cyberpunk glow", "cheap clip-art icons",
    "gradient mesh backgrounds from 2016", "drop shadows on text", "more than 2 typefaces",
    "text touching canvas edges", "cropped headline", "low resolution", "jpeg artifacts", "blur on the product",
]

STYLE = {
    "visual_language": "contemporary Pinterest-grade commercial design, editorial and calm, generous whitespace, one clear focal point",
    "typography": "one geometric or grotesque sans (like Onest, Manrope, Inter Tight) for headlines in medium weight, same family regular for small text; tight leading; all Cyrillic text spelled exactly as given",
    "rendering": "photographic realism for photos and products, crisp vector-flat for UI and infographic elements, soft natural studio light",
    "finish": "subtle film grain 2%, no heavy filters",
}


def P(id, task, ratio, palette, scene, layout, text, pin, extra_neg=(), role="portfolio_card_front", refs=(), style=None):
    gen, final = GEN[ratio]
    return id, {
        "model": "gpt-image-2",
        "task": task,
        "role": role,
        "output": {"format": "single_image", "aspect_ratio": ratio, "generate_size": gen, "final_size": final},
        "canvas": {"background": palette["bg"], "safe_margins": "6% on all sides; nothing important outside"},
        "global_style": style or STYLE,
        "color_system": palette,
        "scene": scene,
        "layout": layout,
        "text_overlay": text,
        "reference_intent": {
            "pinterest_search": pin,
            "keep": "mood, lighting, color restraint, composition rhythm",
            "reject": "copying any specific photo, faces or logos from references",
            **({"local_reference_images": [f"design-src/content-feed/refs/{r}" for r in refs]} if refs else {}),
        },
        "consistency_rules": [
            "looks like a real deliverable a designer would post on Behance",
            "brand is fictional: only the brand name given here, no real logos",
            "text is short and legible at 300 px card width",
        ],
        "negative_prompt": NEG_BASE + list(extra_neg),
    }


c = lambda bg, ink, acc, *more: {"bg": bg, "ink": ink, "accent": acc, **({"extra": list(more)} if more else {})}

ITEMS = [
    # ── marketplace ──
    P("mp-thermo-mug", "Wildberries main product slide for a stainless thermo mug", "3:4", c("#E8DCCB", "#2A241E", "#B5653A"),
      "matte sand-colored thermo mug with bamboo lid standing on a light oak table, soft morning window light from the left, a knitted blanket and an open book blurred in background, steam visible",
      "mug occupies lower-right 55% of frame; headline block top-left; three small rounded pill badges stacked on the left middle",
      {"brand_mark": "Hygge Cup (small, top-left)", "headline": "Держит тепло 8 часов", "badges": ["350 мл", "Не протекает", "Сталь 304"]},
      "wildberries product card minimal beige, thermo mug lifestyle product photography"),
    P("mp-humidifier", "Ozon infographic slide: 3 benefits of a home humidifier", "3:4", c("#D6E4EA", "#1D2B33", "#3D7EA6"),
      "white cylindrical ultrasonic humidifier with soft mist plume on a pale blue-gray background, a small green plant leaf at the edge",
      "product centered slightly low; three callout lines from product to three short benefit labels with thin line icons (drop, moon, timer) arranged left and right",
      {"brand_mark": "Breezy", "headline": "Свежий воздух в спальне", "callouts": ["Тихий 25 дБ", "Ночник", "Таймер 12 ч"]},
      "ozon infographic product card clean blue, humidifier product card design"),
    P("mp-serum", "Wildberries slide: skincare serum ingredients", "3:4", c("#F1E2DE", "#3B2A26", "#C77D6E"),
      "frosted glass dropper bottle with blush liquid, a droplet falling, surrounded by four ingredient props: rose petal, hyaluronic gel splash, vitamin C orange slice, green tea leaf, on soft blush backdrop with gentle shadows",
      "bottle center; four ingredients placed at four corners each with a tiny label; headline at top",
      {"brand_mark": "Nordlys Skin", "headline": "Что внутри", "labels": ["Гиалуроновая кислота", "Витамин C", "Экстракт розы", "Зелёный чай"]},
      "skincare product card ingredients infographic pink, cosmetics marketplace slide aesthetic"),
    P("mp-sneakers", "Wildberries slide: sneaker size chart", "3:4", c("#E4E4DF", "#1F1F1D", "#E05A2B"),
      "single light gray running sneaker in side view floating with soft shadow, clean studio",
      "sneaker top half; below a clean size table with 3 columns (RU, EU, см) and 5 rows, thin dividers; small footprint measuring icon",
      {"brand_mark": "Stride Lab", "headline": "Как выбрать размер", "table": {"RU": ["38", "39", "40", "41", "42"], "EU": ["39", "40", "41", "42", "43"], "см": ["24,5", "25", "25,5", "26,5", "27"]}},
      "sneaker size chart product card minimal, marketplace size guide design",
      extra_neg=["wrong numbers in table", "misaligned table columns"]),
    P("mp-avito-repair", "Avito service card: apartment renovation", "4:3", c("#E9E1D3", "#23201B", "#D9822B"),
      "split image: left half an old worn room with peeling wallpaper, right half the same room renovated in warm Scandinavian style with light floor and white walls",
      "before/after split with a thin vertical divider; label chips 'До' and 'После'; price badge bottom-right",
      {"brand_mark": "Ремонт Прямо", "headline": "Ремонт квартир под ключ", "chips": ["До", "После"], "price": "от 6 900 ₽/м²"},
      "before after renovation ad card, avito service listing design clean"),
    P("mp-geo-furniture", "Yandex Maps story for a furniture factory (dark template)", "9:16", c("#2B2E33", "#FFFFFF", "#FFFFFF"),
      "photograph of a bright furniture workshop: craftsman in gray t-shirt and yellow ear defenders sanding an oak cabinet door, wood panels stacked, daylight from big windows",
      "photo fills top 72% with rounded corners inset 5% from edges; dark charcoal plate below with centered text; small dots before and after the headline",
      {"brand_mark": "Верфь Мебель (handwritten-style signature top-center, white)", "headline": "● Открытое производство ●", "body": "Можно приехать и увидеть ход работ."},
      "furniture factory instagram story template dark, woodworking workshop editorial photo"),
    # ── smm ──
    P("smm-pizza-post", "Instagram post: new pizza announcement for a Neapolitan pizzeria", "4:5", c("#E9D4BF", "#2B1D14", "#B23A1E"),
      "top-down neapolitan pizza with charred leopard crust, burrata and basil on a paper sheet, hands of a cook placing a basil leaf, flour dust, warm tungsten light",
      "pizza bleeds off the right edge; tall condensed headline in left column; small italic quote at bottom-left",
      {"brand_mark": "Forno Uno", "headline": "НОВИНКА: БУРРАТА", "quote": "«Senza fretta» — без спешки", "price": "690 ₽"},
      "neapolitan pizzeria instagram post design, pizza editorial top view warm"),
    P("smm-beauty-grid", "Instagram profile grid preview for a nail and brow studio", "4:5", c("#EEDFD8", "#3A2C28", "#A86F5E"),
      "a 3x3 grid of square posts shown as one image: alternating close-up manicure photos in nude and milk tones, a typographic post with a price list, a calm portrait of a master in beige linen, salon interior with arched mirror",
      "exact 3x3 grid with 4 px gutters, all tiles share the same warm nude grading; one tile is pure typography",
      {"brand_mark": "Studio Mira", "typography_tile": "Прайс на декабрь"},
      "nude manicure instagram feed aesthetic grid, beauty salon instagram layout",
      extra_neg=["uneven grid", "mismatched color grading between tiles"]),
    P("smm-coffee-stories", "Instagram story: seasonal coffee menu", "9:16", c("#CDB59A", "#24170E", "#6B3E1F"),
      "a glass of iced latte and a ceramic cup of raf on a travertine counter, cinnamon sticks and orange peel, soft side window light",
      "drinks in the middle third; menu list in the top third; keep top 250 px and bottom 300 px free of key content (story UI safe zones)",
      {"brand_mark": "Зерно и Пар", "headline": "Зимнее меню", "items": ["Апельсиновый раф — 320 ₽", "Пряный латте — 290 ₽", "Какао с маршмеллоу — 260 ₽"]},
      "coffee shop instagram story menu design minimal, specialty coffee aesthetic travertine"),
    P("smm-fitness-carousel", "Instagram carousel cover slide: 20-minute workout guide", "4:5", c("#DCE3D2", "#17201A", "#2F6B45"),
      "athletic woman in sage green set doing a lunge in a bright minimalist studio with plywood floor, natural light",
      "photo right 60%; huge number '20' and headline left; small 'листай →' hint bottom-right; slide counter '1/7' top-right",
      {"brand_mark": "Pulse Club", "headline": "Тренировка за 20 минут", "hint": "листай →", "counter": "1/7"},
      "fitness instagram carousel cover design sage green, workout guide social post"),
    P("smm-vk-furniture", "VK community cover for a custom furniture studio", "16:9", c("#D9D2C5", "#22201C", "#7A5C3E"),
      "wide interior shot: built-in walnut wardrobe with integrated lighting in a calm living room, linen sofa, morning light",
      "interior fills canvas; left 40% has a soft gradient for text; three small buttons-like labels under the headline",
      {"brand_mark": "Дом на заказ", "headline": "Мебель по вашим размерам", "labels": ["Замер бесплатно", "Своё производство", "Гарантия 2 года"]},
      "custom furniture vk cover design, walnut built-in wardrobe interior photo"),
    P("smm-tg-channel", "Telegram channel post cover: personal finance rubric", "16:9", c("#DDE3EC", "#14213D", "#2E5BFF"),
      "flat illustration: a calm piggy bank and a calendar with three coins stacked, simple shapes, paper texture",
      "illustration right; rubric tag top-left; big headline left; issue number bottom-left",
      {"brand_mark": "Финансы без паники", "rubric": "Разбор", "headline": "Подушка за 6 месяцев", "issue": "#14"},
      "telegram channel post cover finance minimal illustration, editorial finance blog cover",
      role="illustration"),
    # ── ads ──
    P("ads-school-offer", "Targeted ad creative for an online design school", "1:1", c("#E6E1F2", "#1E1736", "#6C4CF5"),
      "young woman at a desk with a laptop showing a colorful UI design, soft daylight, plants",
      "photo in a rounded rectangle on the right; offer stack on the left; CTA pill bottom-left",
      {"brand_mark": "Скилл Сад", "headline": "Первый заказ через 3 месяца", "sub": "Курс веб-дизайна", "cta": "Записаться"},
      "online course facebook ad creative minimal lavender, edtech ad design"),
    P("ads-delivery", "Food delivery ad with discount", "4:5", c("#F3D9C4", "#2C140A", "#E8452C"),
      "bowl of poke with salmon, avocado, edamame on a warm terracotta surface, chopsticks, top-down, hard sunlight shadows",
      "bowl centered lower half; huge discount number top; small conditions line bottom",
      {"brand_mark": "Быстро Еда", "headline": "−30% на первый заказ", "conditions": "по промокоду ПЕРВЫЙ до 31 декабря"},
      "food delivery instagram ad poke bowl hard light, minimal food ad design"),
    P("ads-app-install", "Story ad for a habit tracker app", "9:16", c("#D3E6E0", "#0F2A23", "#1E9E77"),
      "hand holding a modern phone showing a clean habit tracker screen with green progress rings, soft pastel background",
      "phone centered slightly tilted; headline top; app-store-like generic badge text bottom (no real store logos)",
      {"brand_mark": "Tempo", "headline": "Привычка за 21 день", "cta": "Скачать бесплатно"},
      "app install ad story mockup pastel, habit tracker app ui green",
      extra_neg=["Apple App Store logo", "Google Play logo"]),
    P("ads-realty", "Display banner for a residential complex", "16:9", c("#D8DEE4", "#16202A", "#C49A55"),
      "modern residential towers by a river embankment at golden hour, people walking on promenade, warm reflections",
      "image full-bleed; dark translucent panel on left third with text; gold accent line",
      {"brand_mark": "ЖК Набережный", "headline": "Квартиры у воды", "sub": "Ипотека от 6%", "cta": "Выбрать квартиру"},
      "real estate banner riverside golden hour, residential complex ad design premium"),
    P("ads-sale", "Retail sale creative for a home decor store", "1:1", c("#EDE4D6", "#2A2420", "#B4472F"),
      "styled shelf with ceramic vases, linen throw and a candle in warm minimal interior",
      "products center; big sale percentage overlapping slightly with products (behind vase); small dates line",
      {"brand_mark": "Loft Home", "headline": "−50%", "sub": "Финальная распродажа", "dates": "12–15 декабря"},
      "home decor sale instagram ad ceramics minimal, interior store sale creative"),
    # ── covers ──
    P("cov-yt-tech", "YouTube thumbnail for a tech review", "16:9", c("#1F2A36", "#FFFFFF", "#FFC21A"),
      "surprised man in his 30s holding a sleek unbranded smartphone close to camera, rim light, dark blue studio",
      "face on right third, phone near center; 2-word headline huge left; yellow arrow pointing to phone",
      {"headline": "ЭТО ПРОВАЛ?", "brand_mark": "Гаджет Лаб (tiny, bottom-left)"},
      "tech youtube thumbnail high contrast",
      extra_neg=["Apple logo on phone", "Samsung logo"]),
    P("cov-yt-travel", "YouTube thumbnail for a travel vlog", "16:9", c("#C9DCE6", "#0E2230", "#FF6B3D"),
      "woman in orange jacket standing on a cliff above a turquoise fjord, small figure, vast landscape, bright day",
      "figure at left third; headline top-right; small location chip",
      {"headline": "Норвегия за 50 000 ₽", "chip": "Лофотены"},
      "travel youtube thumbnail fjord orange jacket, travel vlog cover"),
    P("cov-reels-grid", "Reels cover for a food blog", "9:16", c("#EBDCC6", "#2C1F12", "#C0532A"),
      "overhead shot of a cast iron pan with shakshuka, fresh herbs, bread torn, linen napkin",
      "headline inside central 1080x1440 safe area (3:4) so it survives profile-grid crop; dish fills frame",
      {"brand_mark": "Кухня Анны", "headline": "Шакшука за 15 минут", "episode": "Завтраки · 03"},
      "food reels cover design, shakshuka overhead editorial"),
    P("cov-podcast", "Podcast cover art for a business podcast", "1:1", c("#2E2A28", "#F4EDE4", "#E2B04A"),
      "two microphones facing each other drawn as bold minimal shapes, warm gold accent, subtle paper texture",
      "symbol center-top; podcast name bottom in two lines; legible at 300 px",
      {"headline": "Разговоры о деле", "sub": "подкаст о малом бизнесе"},
      "podcast cover art minimal bold, business podcast artwork", role="illustration"),
    P("cov-yt-banner", "YouTube channel banner for a gaming league", "16:9", c("#24203A", "#FFFFFF", "#7CF2C8"),
      "stylized esports arena with abstract geometric light shapes, controller silhouette, deep violet",
      "all key content inside central safe band (1546x423 of 2560x1440); schedule chips right",
      {"headline": "Игровая Лига", "chips": ["Турниры по пятницам", "Стримы 19:00"]},
      "gaming youtube banner esports dark violet, channel art design"),
    # ── video (poster frames) ──
    P("vid-reels-cafe", "Poster frame of a reel: making pizza", "9:16", c("#C79F7E", "#FFFFFF", "#FFFFFF"),
      "chef's hands stretching pizza dough in flour light, motion blur on dough edges, warm oven glow behind",
      "subtitle-style caption lower third in white rounded box; play icon tiny top-right",
      {"caption": "Тесто зреет 48 часов", "brand_mark": "Forno Uno"},
      "pizza dough stretching reels frame, cinematic food video still"),
    P("vid-motion-app", "Motion design keyframe: app interface animation", "16:9", c("#CFE0DA", "#0F2A23", "#1E9E77"),
      "three floating phone screens of a habit tracker in isometric arrangement with motion trails, UI cards sliding, soft shadows",
      "screens center; small timeline scrubber bar at bottom to hint it is a video frame",
      {"brand_mark": "Tempo"},
      "app motion design keyframe floating screens pastel, ui animation dribbble",
      extra_neg=["real phone brand logos"], role="ui_render"),
    P("vid-shorts-game", "Shorts poster frame for a casual stone-skipping mobile game", "9:16", c("#9EC3CF", "#0B2530", "#FFFFFF"),
      "stylized low-poly lake at sunset, a flat stone skipping across water leaving ripples, numbers '+5 +6 +7' popping above each splash",
      "stone trajectory diagonal from bottom-left to top-right; hook text top",
      {"hook": "Сколько прыжков?", "brand_mark": "Skip Stone"},
      "low poly stone skipping game art sunset lake, mobile game shorts thumbnail", role="game_art"),
    P("vid-product-loop", "Product loop frame: serum bottle on rotating plinth", "3:4", c("#EEDDD5", "#3B2A26", "#C77D6E"),
      "frosted dropper bottle on a travertine round plinth, soft caustic light patterns, rose petals drifting",
      "bottle exact center; no text except small brand mark",
      {"brand_mark": "Nordlys Skin"},
      "cosmetics product loop video still caustics, skincare 3d render pastel", role="product_render"),
    # ── ai ──
    P("ai-perfume", "AI product shot: perfume bottle studio scene", "4:5", c("#E7D5C0", "#2E2216", "#9A6B3F"),
      "unbranded rectangular perfume bottle with amber liquid standing on wet black stone, splash of water frozen mid-air, warm backlight through liquid, sand dune backdrop",
      "bottle center, slight low angle; no text on image except tiny brand on bottle label",
      {"bottle_label": "AMBRA"},
      "perfume product photography amber splash stone, luxury fragrance still life",
      extra_neg=["Chanel", "Dior", "any real perfume brand"], role="product_photo"),
    P("ai-lemonade", "AI lifestyle scene: lemonade in summer", "4:5", c("#F2E7B8", "#2B2A12", "#E2B21C"),
      "tall glass bottle of sparkling lemonade with condensation drops on a sunlit garden table, lemon slices, palm leaf shadows",
      "bottle left of center; hard sun shadows diagonal",
      {"bottle_label": "CITRO"},
      "summer lemonade product photography hard shadows, beverage lifestyle editorial", role="product_photo"),
    P("ai-interior", "AI interior visualization with client furniture", "16:9", c("#DCD3C4", "#26211A", "#6E5640"),
      "calm Japandi living room with a built-in oak wardrobe wall, low linen sofa, paper lamp, late afternoon light",
      "wardrobe wall is the hero on the right; no text",
      {},
      "japandi living room oak built in wardrobe, interior visualization warm light", role="interior_render"),
    P("ai-portrait", "AI headshot for an expert", "4:5", c("#D9CFC9", "#2A2422", "#7C5E52"),
      "confident woman in her 30s in a camel blazer, soft window light, neutral beige wall, natural skin texture with pores",
      "half-body portrait, eyes on upper third; no text",
      {},
      "personal brand photoshoot beige editorial portrait, expert headshot natural light",
      extra_neg=["celebrity likeness", "uncanny smile"], role="portrait_photo"),
    # ── decks ──
    P("deck-pitch", "Pitch deck slide: market size", "16:9", c("#E2E6EE", "#121826", "#3D5AFE"),
      "clean slide with three concentric circles TAM/SAM/SOM in blue tints, small product screenshot card at right",
      "title top-left; circles left-center with values; slide number bottom-right",
      {"title": "Рынок", "values": ["TAM 120 млрд ₽", "SAM 18 млрд ₽", "SOM 900 млн ₽"], "page": "04", "brand_mark": "Tempo"},
      "startup pitch deck market size slide minimal, tam sam som slide design", role="slide"),
    P("deck-guide", "Lead magnet guide: cover page A4", "3:4", c("#E8E2D6", "#1B1A17", "#2E5BFF"),
      "magazine-like cover: a cropped photo of hands holding a cup and a notebook with budget table, plus big typographic title",
      "title top half in two lines; photo bottom half with rounded corners; small author line",
      {"title": "Деньги без стресса", "sub": "Гайд на 8 страниц", "brand_mark": "Финансы без паники"},
      "lead magnet guide cover design editorial, pdf guide cover minimal", role="print_layout"),
    P("deck-menu", "Coffee shop menu A4", "3:4", c("#D9C4A9", "#24170E", "#6B3E1F"),
      "printed A4 menu lying on a wooden counter next to a cup, shot from above, paper texture visible",
      "menu sheet occupies 80%; two columns: Кофе and Выпечка, prices right-aligned with dotted leaders",
      {"brand_mark": "Зерно и Пар", "columns": {"Кофе": ["Эспрессо 160", "Капучино 230", "Раф 290"], "Выпечка": ["Круассан 180", "Синнабон 240", "Чизкейк 310"]}},
      "coffee shop menu design minimal print mockup, cafe menu a4 typography", role="print_mockup",
      extra_neg=["prices misaligned"]),
]

# ── Стильные карточки по референсам Дария (2026-12-05): разбавляют «коммерческую» ленту ──
FILM = {
    "visual_language": "art-directed social content from a top studio portfolio on Behance/Pinterest, confident and restrained, feels designed by a person with taste, not a template",
    "typography": "as specified per card; tight tracking on display type, generous margins, deliberate hierarchy; Cyrillic spelled exactly",
    "rendering": "35mm film photography look, natural imperfect light, real textures",
    "finish": "visible analog film grain 6-8%, slight halation on highlights, no digital sharpening",
}
EDITORIAL = {**FILM, "visual_language": "Swiss-editorial poster system, strict grid, flat color fields, fashion-magazine restraint",
             "rendering": "flat print look with subtle paper texture; photos are editorial film portraits"}
COLLAGE = {**FILM, "visual_language": "playful Gen-Z cut-out collage like Xiaohongshu/Pinterest moodboards: real photos cut with clean edges, placed on grass or flat color, hand-drawn chalk doodles, curved type on path",
           "rendering": "photographic cut-outs with soft contact shadows, sticker-like edges, a lot of air"}

ITEMS += [
    P("smm-bakery-stories-set", "Presentation image: set of 4 Instagram stories for a French-style bakery, shown as rounded phone-story mockups on a bokeh background", "4:5",
      c("#14277A", "#FFFFFF", "#F3E9D6", "#C98A3D"),
      "background: warm out-of-focus bakery lights bokeh, amber and brown. Four rounded-rectangle story mockups in a 2x2 grid, each with thin story progress bar and a generic 'Отправить сообщение' pill at the bottom (no Instagram logo). Story 1: solid deep cobalt blue with huge white uppercase grotesk headline. Story 2: madeleines lined diagonally on branded wrapping paper with a repeated blue monogram 'С'. Story 3: extreme close-up of a person biting a glossy brioche, centered white headline. Story 4: takeaway paper cup with cobalt lid and serif wordmark on a metal counter, small two-line caption",
      "2x2 grid of mockups, equal size, 7% gaps, slightly overlapping the bokeh; whole set centered",
      {"brand_mark": "Синица (circle avatar with monogram С + handle 'sinitsa.bakery 3ч' on each story)", "story_1": "СВЕЖАЯ ВЫПЕЧКА КАЖДЫЙ ДЕНЬ!", "story_3": "ПРИХОДИ И ПОПРОБУЙ", "story_4": "Утренний кофе с собой уже ждёт"},
      "bakery instagram stories mockup blue, boulangerie branding cobalt stories set grain",
      extra_neg=["Instagram logo", "Boulangerie Blue", "letter B monogram"], role="presentation_mockup",
      refs=["ref-bakery-stories.png"], style=FILM),
    P("smm-bakery-cobalt", "Single Instagram story: cobalt typographic announcement for the same bakery", "9:16",
      c("#14277A", "#FFFFFF", "#F3E9D6"),
      "solid deep cobalt field with analog grain, huge white uppercase grotesk headline stacked in 5 short lines, small circular monogram top-left",
      "headline left-aligned, starts at 30% height, occupies 60% width; nothing else",
      {"brand_mark": "Синица", "headline": "СВЕЖАЯ ВЫПЕЧКА КАЖДЫЙ ДЕНЬ!"},
      "cobalt blue typographic instagram story bakery, bold grotesk poster story",
      role="typographic_post", refs=["ref-bakery-stories.png"], style=FILM),
    P("deck-editorial-posters", "Presentation image: 3x3 grid of editorial posters and pages for a fictional fashion studio campaign", "4:5",
      c("#111111", "#1A1A1A", "#E3402F", "#7FA0E0", "#F2EEE6"),
      "near-black background. 3x3 grid of portrait pages: (1) red event poster with a glass object and white grotesk lines; (2) white page with blue frame around a black-and-white photo of a woman from behind in a fur collar, big word 'НОРД'; (3) spiral notebook with centered uppercase manifesto; (4) beige film portrait of a woman in profile with gold earring, tiny vertical text and barcode; (5) red page with dense uppercase justified manifesto; (6) spiral notebook page with butter-yellow handbag on eggs and serif headline; (7) periwinkle blue page with serif quote; (8) cream page with egg carton and red grotesk lines; (9) red page with huge 'О/З 2026/27' bleeding off edges",
      "strict 3x3 grid, equal cells, 1.5% gutters, consistent margins inside each page",
      {"studio_name": "Норд Студио", "poster_1": "Вечер студии · 14 декабря", "page_2": "НОРД", "page_5": "ДИЗАЙН С НАМЕРЕНИЕМ", "page_7": "Пусть каждый выбор говорит о том, кем ты становишься.", "page_8": "ЧИСТЫЕ ЛИНИИ\nПРОСТАЯ ФОРМА", "page_9": "О/З 2026/27"},
      "editorial fashion poster grid red blue cream, swiss poster system magazine layout",
      extra_neg=["Neutra", "unreadable dense text blocks rendered as gibberish in headlines"], role="presentation_grid",
      refs=["ref-editorial-posters.png"], style=EDITORIAL),
    P("smm-therapy-carousel", "Instagram feed preview for a psychologist: bold red and cream carousel system", "4:5",
      c("#F1ECE4", "#D6332B", "#FFFFFF", "#E7B547"),
      "3x3 grid of square posts: candid 35mm photos of young people in denim and stripes in warm 70s interiors, alternated with typographic slides. Typographic slides: cream background with huge red ultra-condensed uppercase headline and small two-column body text; red slides with cream headline; rubric chips row at top; small arrow button bottom-right. One photo slide has a red sticker label 'Сессия 1'",
      "exact 3x3 grid, 1.2% white gutters, every typographic slide uses the same chip row and margins",
      {"brand_mark": "Тихо внутри", "chips": ["Тревога", "Я", "Выгорание", "Разговор с собой"], "slide_headlines": ["КОГДА УСТАЛ…", "*ПЕРЕГРУЗ", "РАЗГОВОР С СОБОЙ", "РАСТИ БЕРЕЖНО"], "sticker": "Сессия 1"},
      "therapy instagram carousel red cream condensed type, psychologist instagram aesthetic 70s film",
      extra_neg=["gibberish in headlines", "English text"], role="presentation_grid",
      refs=["ref-bold-carousel.png"], style=FILM),
    P("smm-therapy-slide", "Single carousel slide: bold typographic statement for a psychologist", "4:5",
      c("#F1ECE4", "#D6332B", "#D6332B"),
      "cream paper background with subtle grain, giant red ultra-condensed uppercase headline over 3 lines, row of 4 small pill chips at the top (last one filled red), two short columns of small red body text at the bottom, small red arrow pill bottom-right",
      "headline centered horizontally, upper half; body text two columns lower third",
      {"chips": ["Тревога", "Я", "Выгорание", "Разговор с собой"], "headline": "КОГДА УСТАЛ ДЕЛАТЬ ВИД", "body_left": "Если узнаёшь себя —", "body_right": "Бывает момент, когда улыбка больше не подходит. Ты отвечаешь «всё нормально» на автомате."},
      "bold condensed red typography instagram slide cream, therapy carousel slide design",
      role="typographic_post", refs=["ref-bold-carousel.png"], style=FILM),
    P("deck-cafe-posters", "Presentation image: 6 minimal posters for a specialty coffee shop laid on long green grass", "1:1",
      c("#FFFFFF", "#111111", "#8C8580"),
      "background: lush long green grass seen from above. On top, a 3x2 grid of A-format posters touching each other: (1) white with a hand-drawn mug icon in big parentheses; (2) macro photo of bread crumb with white irregular blob shapes containing tiny menu text; (3) white with hand-drawn croissant in parentheses; (4) gray-lilac photo of a croissant on a ceramic plate with hard shadow; (5) white with a black naive bird drawing and a speech bubble 'кар-кар'; (6) pour-over coffee from a glass jug into a ceramic cup. Each poster has a small lowercase wordmark at the bottom and a slash-separated italic info line at the top",
      "posters form one tight rectangle centered, 8% grass visible around",
      {"wordmark": "сорока", "info_line": "specialty coffee and bakery/ ул. Покровка, 12/ пн-вс 8:00-21:00/", "bubble": "кар-кар", "blob_labels": ["банановый хлеб", "чизкейк", "шу с брусникой"]},
      "minimal coffee shop posters hand drawn icons parentheses, cafe branding posters on grass",
      extra_neg=["кукушка", "cuckoo bird", "kukushka"], role="presentation_grid",
      refs=["ref-cafe-doodles.png"], style={**FILM, "rendering": "clean print posters with naive black marker drawings; grass photographed in daylight"}),
    P("smm-picnic-collage", "Instagram post: playful cut-out collage for a picnic wine bar", "3:4",
      c("#FFFFFF", "#1A1A1A", "#3E8E3A"),
      "white background; a torn-edge patch of real green lawn at the bottom; a single wine glass with pale wine standing on the grass with a soft shadow; small hand-written outline logo in an oval top-right; a short lowercase sentence top-left cut off by the edge",
      "glass slightly right of center; lots of white space",
      {"logo": "пикник", "line": "немного вина в парке."},
      "cut out collage grass wine glass minimal, xiaohongshu aesthetic poster",
      role="collage_post", refs=["ref-collage-genz.png"], style=COLLAGE),
    P("ads-sofa-collage", "Ad creative: furniture cut-out collage with curved text", "3:4",
      c("#FFFFFF", "#111111", "#4FA36A"),
      "white background; cut-out photos of an inflatable transparent armchair, a glossy green leather armchair and a black leather lounge chair with chrome legs, scattered cushions; bold black grotesk text running along a curved path between them",
      "objects arranged diagonally top-left to bottom-right; curved text arc through the middle",
      {"curved_text": "подарок для твоего дивана", "brand_mark": "МЯГКО (small, bottom-left)"},
      "furniture cut out collage curved text ad, playful furniture store poster",
      role="collage_ad", refs=["ref-collage-genz.png"], style=COLLAGE),
    P("cov-garden-poster", "Event poster cover: community garden day", "3:4",
      c("#7FA35A", "#FFFFFF", "#FFFFFF"),
      "photo of a wide green meadow with grazing sheep under an overcast sky; white chalk-like hand-drawn doodles of three flowers in pots in the center; huge white grotesk title at the top with an asterisk",
      "title top 20%; doodles center; tiny two lines of event info at the bottom",
      {"title": "ОБЩИЙ* САД", "info": "9 августа · 12:00 · Парк Сокольники"},
      "community garden poster chalk doodles meadow, event poster white grotesk field",
      role="poster", refs=["ref-collage-genz.png"], style=COLLAGE),
    P("cov-blue-notice", "Social post: minimal blue poster with a person cut-out and oversized italic type", "3:4",
      c("#4E90F0", "#111111", "#F2D33A"),
      "flat saturated sky-blue background; a photo cut-out of an older man in glasses and a light blue sweater looking right, placed bottom-right; a yellow bus stop sign on a thin pole on the left; huge black italic letters partially cropped by the left edge",
      "giant word cropped by canvas edge; small 'анонс' label top-right",
      {"big_word": "отпуск", "label": "анонс"},
      "blue minimal poster cut out person bus stop, playful editorial instagram post",
      role="collage_post", refs=["ref-collage-genz.png"], style=COLLAGE),
]

import os as _os
exec(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "content-feed-v2-items.py"), encoding="utf-8").read())
exec(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "content-feed-v3-items.py"), encoding="utf-8").read())
if len(sys.argv) > 2:  # строки для data.ts
    open(sys.argv[2], "w", encoding="utf-8").write("".join(
        "  { " + ", ".join(f'{k}: {json.dumps(v, ensure_ascii=False)}' for k, v in f.items()) + " },\n" for f in FEED3))

ids = [i for i, _ in ITEMS]
assert len(ids) == len(set(ids)) == 119, len(ids)

md = []
md.append("""# ТЗ для Codex: картинки ленты /content

Лента: `src/features/content/data.ts` (119 карточек, бренды вымышленные). Пока файла нет, на сайте цветная заглушка; как только файл появится, сборка возьмёт его сама.

## Как выполнять

0. **Генерировать только те id, для которых ещё нет `public/content/feed/<id>.webp`.** Сейчас это карточки `v3-*` (третий заход: сторис, посты и карточки маркетплейса «как на рефах»).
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
5b. Для `v2-*` и `v3-*` дополнительная проверка вкуса — перегенерировать, если:
   - выглядит как шаблон маркетплейса или стоковая реклама;
   - шрифтовая пара не та, что в `global_style.typography` / `text_overlay` (например, скрипт превратился в обычный гротеск);
   - крупная типографика не доходит до края, хотя layout просит обрезку;
   - нет символов/пиксельной графики/вспышки, которые перечислены в карточке.
5b2. Для `v3-*` главное — **сходство с рефом**. Перед генерацией открой файл из `local_reference_images` и смотри на него: сетка, шрифтовая пара, где и какого размера текст, обработка фото (вспышка, смаз, стекло, зерно). Перегенерировать, если работу нельзя поставить рядом с рефом без стыда. Реальные имена и лица с рефов не переносить — только приём.
   Карточки маркетплейса (`role: marketplace_card`): товар целиком в кадре и резкий, ткань/фактура читаются, на одежде и обуви нет логотипов.
5c. Превью: `public/content/feed/sm/<id>.webp`, ширина 560 (горизонтальные 640), WebP q74.
6. В конце: `npm run build` в корне репозитория, список `id → OK / без текста / не вышло`.

Не менять код и `data.ts`. Не трогать другие папки `public/`.

## Промпты
""")
for i, p in ITEMS:
    md.append(f"### `{i}`\n\n```json\n{json.dumps(p, ensure_ascii=False, indent=2)}\n```\n")
open(OUT, "w", encoding="utf-8").write("\n".join(md))
print("ok", len(ITEMS))
