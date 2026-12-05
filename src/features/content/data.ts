import type { ContentNiche, FeedCase } from "./types";

/** Порядок = порядок чипов. ТЗ: Obsidian «Мульти-портфолио подработок». */
export const contentNiches: ContentNiche[] = [
  { slug: "marketplace", label: "Маркетплейсы", title: "Карточки для WB, Ozon и Авито" },
  { slug: "smm", label: "Соцсети", title: "Посты, сторис и оформление профиля" },
  { slug: "ads", label: "Реклама", title: "Креативы для таргета и баннеры" },
  { slug: "covers", label: "Обложки", title: "Превью YouTube, обложки Reels и шапки" },
  { slug: "video", label: "Видео", title: "Рилсы, шортсы и моушн" },
  { slug: "ai", label: "ИИ-визуал", title: "ИИ-фото товара и визуализации" },
  { slug: "decks", label: "Презентации", title: "Презентации, гайды и полиграфия" },
];

/**
 * Карточки ленты. Бренды вымышленные. Картинки генерирует Codex по ТЗ
 * (`docs/content-feed-images.md`) в `public/content/feed/<id>.webp`;
 * пока файла нет, лента рисует цветную заглушку `tone`.
 */
export const feedCases: FeedCase[] = [
  // ── Маркетплейсы ──
  { id: "mp-thermo-mug", niche: "marketplace", brand: "Hygge Cup", title: "Термокружка: главный слайд WB", back: "6 слайдов карточки: главный, 3 преимущества, размеры, сравнение. Фон сцены сгенерирован, товар — с белого фото продавца.", format: "WB 900×1200", ratio: "3:4", tone: "#E8DCCB" },
  { id: "mp-humidifier", niche: "marketplace", brand: "Breezy", title: "Увлажнитель: инфографика преимуществ", back: "Слайд с тремя выносками и иконками. Читается с телефона в выдаче без увеличения.", format: "Ozon 900×1200", ratio: "3:4", tone: "#D6E4EA" },
  { id: "mp-serum", niche: "marketplace", brand: "Nordlys Skin", title: "Сыворотка: состав и эффект", back: "Слайд «что внутри» для косметики: 4 компонента, способ применения, объём.", format: "WB 900×1200", ratio: "3:4", tone: "#F1E2DE" },
  { id: "mp-sneakers", niche: "marketplace", brand: "Stride Lab", title: "Кроссовки: таблица размеров", back: "Слайд с размерной сеткой и подсказкой, как мерить стопу. Снижает возвраты по размеру.", format: "WB 900×1200", ratio: "3:4", tone: "#E4E4DF" },
  { id: "mp-avito-repair", niche: "marketplace", brand: "Ремонт Прямо", title: "Авито: ремонт квартир под ключ", back: "8 карточек услуги: цена за м², этапы, до/после, гарантия. Собраны по одному шаблону за полдня.", format: "Авито 1280×960", ratio: "4:3", tone: "#E9E1D3" },
  { id: "mp-geo-furniture", niche: "marketplace", brand: "Верфь Мебель", title: "Яндекс Карты: пачка для мебельной фабрики", back: "62 картинки для карточки на картах: баннеры, квадрат и 55 сторис по трём шаблонам. Сдано за день.", format: "1080×1920", ratio: "9:16", tone: "#2B2E33" },

  // ── Соцсети ──
  { id: "smm-pizza-post", niche: "smm", brand: "Forno Uno", title: "Пиццерия: пост с новинкой", back: "Серия постов: новинка, комбо, цитата к блюду. Один шаблон — неделя контента.", format: "Пост 1080×1350", ratio: "4:5", tone: "#E9D4BF" },
  { id: "smm-beauty-grid", niche: "smm", brand: "Studio Mira", title: "Бьюти-мастер: сетка профиля", back: "9 постов, которые складываются в спокойную сетку 3×3, плюс обложки актуального.", format: "Пост 1080×1350", ratio: "4:5", tone: "#EEDFD8" },
  { id: "smm-coffee-stories", niche: "smm", brand: "Зерно и Пар", title: "Кофейня: сторис с меню", back: "Сторис с сезонным меню и ценами. Безопасные зоны под интерфейс Instagram учтены.", format: "Сторис 1080×1920", ratio: "9:16", tone: "#CDB59A" },
  { id: "smm-fitness-carousel", niche: "smm", brand: "Pulse Club", title: "Фитнес-клуб: карусель-гайд", back: "Карусель из 7 слайдов «Тренировка за 20 минут». Первый слайд работает как обложка.", format: "Карусель 1080×1350", ratio: "4:5", tone: "#DCE3D2" },
  { id: "smm-vk-furniture", niche: "smm", brand: "Дом на заказ", title: "ВКонтакте: оформление сообщества", back: "Обложка, аватар, 6 плашек меню и шаблоны постов для мебельной студии.", format: "ВК 1920×768", ratio: "16:9", tone: "#D9D2C5" },
  { id: "smm-tg-channel", niche: "smm", brand: "Финансы без паники", title: "Telegram-канал: шаблоны постов", back: "Обложки рубрик для канала про личные финансы. Узнаются в ленте без названия.", format: "ТГ 1280×720", ratio: "16:9", tone: "#DDE3EC" },

  // ── Реклама ──
  { id: "ads-school-offer", niche: "ads", brand: "Скилл Сад", title: "Онлайн-школа: креатив для таргета", back: "3 оффера × 4 формата = 12 креативов. Ресайзы собраны системой, а не руками.", format: "1080×1080", ratio: "1:1", tone: "#E6E1F2" },
  { id: "ads-delivery", niche: "ads", brand: "Быстро Еда", title: "Доставка: баннер со скидкой", back: "Креатив с крупным оффером и блюдом в центре. Читается за секунду в ленте.", format: "1080×1350", ratio: "4:5", tone: "#F3D9C4" },
  { id: "ads-app-install", niche: "ads", brand: "Tempo", title: "Приложение: креатив на установку", back: "Сторис-креатив с экраном приложения и одной выгодой. Анимированная версия — 6 секунд.", format: "1080×1920", ratio: "9:16", tone: "#D3E6E0" },
  { id: "ads-realty", niche: "ads", brand: "ЖК Набережный", title: "Недвижимость: медийный баннер", back: "Серия баннеров для сайтов: 1200×628, 728×90, 300×250 из одного макета.", format: "1200×628", ratio: "16:9", tone: "#D8DEE4" },
  { id: "ads-sale", niche: "ads", brand: "Loft Home", title: "Распродажа: креатив для РСЯ", back: "Три гипотезы оффера в одном стиле — для теста, какая цепляет лучше.", format: "1080×1080", ratio: "1:1", tone: "#EDE4D6" },

  // ── Обложки ──
  { id: "cov-yt-tech", niche: "covers", brand: "Гаджет Лаб", title: "YouTube: превью обзора", back: "Превью для техно-канала: лицо, объект и два слова. Проверено, как читается в мелкой сетке.", format: "1280×720", ratio: "16:9", tone: "#1F2A36" },
  { id: "cov-yt-travel", niche: "covers", brand: "Север и Юг", title: "YouTube: превью тревел-влога", back: "Яркое превью для путешествий: одна локация, одна эмоция, крупный заголовок.", format: "1280×720", ratio: "16:9", tone: "#C9DCE6" },
  { id: "cov-reels-grid", niche: "covers", brand: "Кухня Анны", title: "Обложки Reels для фуд-блога", back: "9 обложек под сетку профиля: заголовок в безопасной зоне 3:4.", format: "1080×1920", ratio: "9:16", tone: "#EBDCC6" },
  { id: "cov-podcast", niche: "covers", brand: "Разговоры о деле", title: "Обложка подкаста", back: "Обложка для бизнес-подкаста. Узнаётся в квадрате 300 px в каталоге.", format: "3000×3000", ratio: "1:1", tone: "#2E2A28" },
  { id: "cov-yt-banner", niche: "covers", brand: "Игровая Лига", title: "Шапка YouTube-канала", back: "Шапка 2560×1440 с безопасной зоной под телефон и ТВ.", format: "2560×1440", ratio: "16:9", tone: "#24203A" },

  // ── Видео ──
  { id: "vid-reels-cafe", niche: "video", brand: "Forno Uno", title: "Рилс: как готовится пицца", back: "Вертикальный ролик 15 секунд: монтаж под бит, титры, обложка.", format: "Reels 9:16", ratio: "9:16", tone: "#C79F7E" },
  { id: "vid-motion-app", niche: "video", brand: "Tempo", title: "Моушн: анимация интерфейса", back: "Ролик о функции приложения: экраны оживают по сценарию, 20 секунд.", format: "1920×1080", ratio: "16:9", tone: "#CFE0DA" },
  { id: "vid-shorts-game", niche: "video", brand: "Skip Stone", title: "Шортс для мобильной игры", back: "Нарезка геймплея с крючком в первые 2 секунды и призывом в конце.", format: "Shorts 9:16", ratio: "9:16", tone: "#9EC3CF" },
  { id: "vid-product-loop", niche: "video", brand: "Nordlys Skin", title: "Луп товара для карточки", back: "Короткий зацикленный ролик с товаром для видеообложки маркетплейса.", format: "1080×1440", ratio: "3:4", tone: "#EEDDD5" },

  // ── ИИ-визуал ──
  { id: "ai-perfume", niche: "ai", brand: "Ambra", title: "ИИ-предметка: парфюм", back: "Фото флакона на телефон превращено в студийную сцену. Блики и отражения доработаны руками.", format: "1080×1350", ratio: "4:5", tone: "#E7D5C0" },
  { id: "ai-lemonade", niche: "ai", brand: "Citro", title: "ИИ-сцена: лимонад летом", back: "Lifestyle-сцена для соцсетей без съёмки: свет, капли, тени.", format: "1080×1350", ratio: "4:5", tone: "#F2E7B8" },
  { id: "ai-interior", niche: "ai", brand: "Верфь Мебель", title: "ИИ-интерьер с мебелью клиента", back: "Шкаф клиента вписан в сгенерированный интерьер для карточки и баннера.", format: "1920×1080", ratio: "16:9", tone: "#DCD3C4" },
  { id: "ai-portrait", niche: "ai", brand: "Studio Mira", title: "Нейрофотосессия для эксперта", back: "Серия портретов для аватарки и обложек без фотографа.", format: "1080×1350", ratio: "4:5", tone: "#D9CFC9" },

  // ── Презентации ──
  { id: "deck-pitch", niche: "decks", brand: "Tempo", title: "Питч-дек стартапа", back: "12 слайдов для инвесторов: проблема, рынок, продукт, команда.", format: "16:9", ratio: "16:9", tone: "#E2E6EE" },
  { id: "deck-guide", niche: "decks", brand: "Финансы без паники", title: "Гайд-лид-магнит на 8 страниц", back: "Гайд А4 для эксперта: обложка, содержание, 5 разворотов, призыв.", format: "А4", ratio: "3:4", tone: "#E8E2D6" },
  { id: "deck-menu", niche: "decks", brand: "Зерно и Пар", title: "Меню кофейни", back: "Меню А4 и листовка А5 в стиле соцсетей кофейни.", format: "А4", ratio: "3:4", tone: "#D9C4A9" },

  // ── Стильные: по референсам, разбавляют коммерческую ленту ──
  { id: "smm-bakery-stories-set", niche: "smm", brand: "Синица", title: "Пекарня: серия сторис", back: "Четыре сторис в одном кобальтовом стиле: типографика, продукт, эмоция, кофе с собой.", format: "Сторис 1080×1920", ratio: "4:5", tone: "#14277A" },
  { id: "smm-bakery-cobalt", niche: "smm", brand: "Синица", title: "Сторис-анонс на кобальте", back: "Одна фраза крупным шрифтом на фирменном цвете. Узнаётся в ленте сторис с первого кадра.", format: "Сторис 1080×1920", ratio: "9:16", tone: "#14277A" },
  { id: "deck-editorial-posters", niche: "decks", brand: "Норд Студио", title: "Кампания студии: постеры и страницы", back: "9 носителей в одной сетке: афиша, обложки, манифест, лукбук. Красный, голубой и кремовый.", format: "Постеры А3", ratio: "4:5", tone: "#E3402F" },
  { id: "smm-therapy-carousel", niche: "smm", brand: "Тихо внутри", title: "Психолог: система каруселей", back: "Рубрики-чипы, крупный заголовок, плёночные фото. Лента собирается из 4 шаблонов.", format: "Пост 1080×1350", ratio: "4:5", tone: "#D6332B" },
  { id: "smm-therapy-slide", niche: "smm", brand: "Тихо внутри", title: "Слайд карусели «Когда устал»", back: "Типографический слайд: заголовок держит внимание, текст — в две колонки.", format: "Пост 1080×1350", ratio: "4:5", tone: "#F1ECE4" },
  { id: "deck-cafe-posters", niche: "decks", brand: "сорока", title: "Кофейня: серия постеров", back: "6 постеров с рисованными иконками в скобках и фото выпечки. Один стиль на меню, окна и соцсети.", format: "Постеры А2", ratio: "1:1", tone: "#FFFFFF" },
  { id: "smm-picnic-collage", niche: "smm", brand: "пикник", title: "Винный бар: пост-коллаж", back: "Вырезанное фото на белом и одна фраза. Лёгкий стиль, который легко повторять.", format: "Пост 1080×1440", ratio: "3:4", tone: "#F4F4F0" },
  { id: "ads-sofa-collage", niche: "ads", brand: "МЯГКО", title: "Мебель: креатив-коллаж", back: "Кресла-вырезки и текст по дуге. Креатив, который выделяется среди однотипной рекламы.", format: "1080×1440", ratio: "3:4", tone: "#EEF3EE" },
  { id: "cov-garden-poster", niche: "covers", brand: "Общий сад", title: "Афиша события в парке", back: "Обложка мероприятия: поле, рисунки мелом и крупный заголовок.", format: "1080×1440", ratio: "3:4", tone: "#7FA35A" },
  { id: "cov-blue-notice", niche: "covers", brand: "Отпуск", title: "Анонс: голубой коллаж", back: "Вырезка человека, огромное слово за край кадра. Анонс, который досматривают.", format: "1080×1440", ratio: "3:4", tone: "#4E90F0" },
];
