import { site } from "@/config/site";
import { typo } from "@/lib/typo";
import type { Lang, Piece, Text } from "./types";

export const copy = {
  author: { en: "Dariy Nazarov", ru: site.name },
  title: { en: "Jewelry 3D models", ru: "3D-модели украшений" },
  contact: { en: "Contact", ru: "Написать" },
  light: { en: "Light", ru: "Свет" },
  day: { en: "Day", ru: "День" },
  night: { en: "Night", ru: "Ночь" },
  language: { en: "Language", ru: "Язык" },
  loading: { en: "Loading the model", ru: "Загружаю модель" },
  loadingAll: { en: "Loading the models", ru: "Загружаю модели" },
  failed: { en: "3D could not start in this browser", ru: "3D не запустилось в этом браузере" },
  missed: { en: "The model did not load. Select it again", ru: "Модель не загрузилась. Выберите её ещё раз" },
  turn: { en: "3D model. Rotate with a mouse, finger or arrow keys", ru: "3D-модель. Крутите мышью, пальцем или стрелками" },
  wholePiece: { en: "Back to the whole piece", ru: "Показать изделие целиком" },
  photo: { en: "photo", ru: "фото" },
  render: { en: "render", ru: "рендер" },
  previous: { en: "Previous view", ru: "Предыдущий вид" },
  next: { en: "Next view", ru: "Следующий вид" },
  size: { en: "Dimensions", ru: "Габарит" },
  weight: { en: "Silver 925", ru: "Серебро 925" },
  model: { en: "Model", ru: "Модель" },
  enamel: { en: "Enamel", ru: "Эмаль" },
  color: { en: "Color", ru: "Цвет" },
  texture: { en: "Texture", ru: "Фактура" },
  material: { en: "Material", ru: "Материал" },
  coatingOff: { en: "Without enamel", ru: "Без эмали" },
  coatingOn: { en: "With enamel", ru: "С эмалью" },
  client: { en: "Client", ru: "Заказчик" },
  brand: { en: "Brand", ru: "Бренд" },
  collections: { en: "Collections", ru: "Коллекции" },
  page: { en: "Page", ru: "Страница" },
  pieces: { en: "Pieces", ru: "Изделия" },
  clients: { en: "Clients and work in progress", ru: "С кем работал и что в работе" },
  casting: { en: "Casting check", ru: "Проверка на проливаемость" },
  castingText: {
    en: "Before production I check that metal will fill the whole model. Red marks thin walls, abrupt thickness changes and sharp details: I fix them before casting. Blue areas are likely safe.",
    ru: "Перед производством проверяю, прольётся ли модель целиком. Красным отмечены тонкие стенки, резкие перепады толщины и острые детали: их правлю до литья. Синие зоны, скорее всего, безопасны.",
  },
  castingLink: { en: "How the check works", ru: "Как устроена проверка" },
  production: { en: "Production", ru: "Производство" },
  sizes: { en: "The signet in six sizes, from 45 to 58", ru: "Печатка в шести размерах, от 45 до 58" },
} satisfies Record<string, Text>;

export const ways: Text[] = [
  {
    en: "I model in Rhino and hand over .3dm and .stl files, with the full size range if needed.",
    ru: "Моделирую в Rhino. Отдаю .3dm и .stl, при необходимости весь размерный ряд.",
  },
  {
    en: "You have a workshop: I join your team and prepare the model to their requirements.",
    ru: "Есть производство: подключусь к вашим мастерам и подготовлю модель под их требования.",
  },
  {
    en: "No workshop yet: I bring my own, from the sketch to the finished piece.",
    ru: "Нет производства: подключу своё, от эскиза до готового изделия.",
  },
];

export const castings: { src: string; text: Text }[] = [
  { src: "/jewelry/casting-cuff.webp", text: { en: "Stone cuff", ru: "Каффа с камнями" } },
  { src: "/jewelry/casting-pendant.webp", text: { en: "KCHN RAVE pendant", ru: "Подвеска KCHN RAVE" } },
  { src: "/jewelry/casting-stone.webp", text: { en: "Ring with a stone", ru: "Кольцо с камнем" } },
  { src: "/jewelry/casting-signet.webp", text: { en: "Signet with relief", ru: "Печатка с рельефом" } },
];

export const castingCase = "https://dariyxyz.github.io/computational-design-portfolio/projects/jewelry-casting-risk";

/** Европейский размер и внутренний диаметр в мм с учётом эмали, сняты с моделей. */
export const ringSizes: [size: number, diameter: number][] = [
  [45, 14.4],
  [47, 15],
  [52, 16.5],
  [54, 17.2],
  [56, 17.8],
  [58, 18.5],
];

/** Русскую строку прогоняем через типографику, английская идёт как есть. */
export const say = (text: Text, lang: Lang): string => (lang === "ru" ? typo(text.ru) : text.en);

export function decimal(value: number, lang: Lang): string {
  const text = value.toFixed(1);
  return lang === "ru" ? text.replace(".", ",") : text;
}

export const pieceSize = (piece: Piece, lang: Lang): string =>
  piece.size.map((n) => decimal(n, lang)).join(" × ") + (lang === "ru" ? " мм" : " mm");

export const pieceWeight = (piece: Piece, lang: Lang): string =>
  (piece.approx ? "≈ " : "") + decimal(piece.weight, lang) + (lang === "ru" ? " г" : " g");
