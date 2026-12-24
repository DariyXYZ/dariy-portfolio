import cuffPaveStones from "./cuff-pave-stones.json";
import cuffTrioStones from "./cuff-trio-stones.json";
import type { Client, EnamelColor, FinishId, Piece, StoneId, Text } from "./types";

/** Порядок здесь = порядок на странице. Заказчик без изделий виден только в разделе «С кем работал». */
export const clients: Client[] = [
  {
    id: "copine",
    name: "Copine Jewelry",
    role: { en: "Brand", ru: "Бренд" },
    work: { en: "Eight pieces and a cuff set. An enamel signet in six sizes", ru: "Восемь изделий и набор кафф. Печатка под эмаль в шести размерах" },
    href: "https://copinejewelry.com/",
    linkLabel: "copinejewelry.com",
  },
  {
    id: "rave",
    name: "KCHN RAVE",
    role: { en: "Merch", ru: "Мерч" },
    work: { en: "A pendant for the rave", ru: "Подвеска для рейва" },
    href: "https://www.instagram.com/kchnrave/",
    linkLabel: "@kchnrave",
  },
  { id: "hkl", name: "hkl_111", role: { en: "Own brand", ru: "Свой бренд" }, work: { en: "In progress", ru: "В работе" } },
  { id: "moth", name: "Moth Ledger", role: { en: "Concept", ru: "Концепт" }, work: { en: "Fictional brand. In progress", ru: "Вымышленный бренд. В работе" } },
];

/** Размеры и вес сняты с моделей: вес = объём × 10,36 г/см³ (серебро 925), без камня. Файл модели: public/jewelry/models/<id>.glb. */
export const pieces: Piece[] = [
  {
    id: "signet",
    client: "copine",
    name: { en: "Signet", ru: "Печатка" },
    pose: { rotation: [0.85, -0.55, 0.1], fit: 0.92 },
    hasStone: true,
    hasEnamel: true,
    size: [19.8, 10.2, 22.5],
    weight: 8.0,
    note: { en: "Stone 8 × 6 mm, enamel 0.2 mm", ru: "Камень 8 × 6 мм, эмаль 0,2 мм" },
  },
  {
    id: "bonbon",
    client: "copine",
    name: { en: "Bonbon ring", ru: "Кольцо Bonbon" },
    pose: { rotation: [0.75, -0.6, 0], fit: 0.92 },
    hasStone: true,
    hasEnamel: true,
    size: [19.4, 10.5, 22.7],
    weight: 4.7,
    note: { en: "Stone 8 × 6 mm, size 45", ru: "Камень 8 × 6 мм, размер 45" },
  },
  {
    id: "pendant",
    client: "copine",
    name: { en: "Pendant", ru: "Кулон" },
    pose: { rotation: [-0.2, -0.45, 0], fit: 0.9 },
    hasStone: true,
    hasEnamel: true,
    size: [19.6, 18.6, 5.9],
    weight: 7.8,
    note: { en: "Stone 14 × 10 mm, four prongs, enamel 0.2 mm", ru: "Камень 14 × 10 мм, четыре крапана, эмаль 0,2 мм" },
  },
  {
    id: "studs",
    client: "copine",
    name: { en: "Studs", ru: "Пуссеты" },
    pose: { rotation: [0.3, -0.7, 0], fit: 0.92 },
    hasStone: true,
    hasEnamel: true,
    size: [9.6, 9.6, 14.7],
    weight: 1.8,
    note: { en: "Stone 7 mm, three prongs, enamel 0.2 mm", ru: "Камень 7 мм, три крапана, эмаль 0,2 мм" },
  },
  {
    id: "choker",
    client: "copine",
    name: { en: "Choker", ru: "Чокер" },
    pose: { rotation: [-0.35, -0.3, 0], fit: 1.15 },
    hasStone: true,
    hasEnamel: true,
    size: [122.8, 105.4],
    weight: 5.6,
    note: { en: "Rigid 1.5 mm wire, weight without the pendant", ru: "Жёсткая дуга 1,5 мм, вес без кулона" },
  },
  {
    id: "cuff-trio",
    client: "copine",
    name: { en: "Cuff trio", ru: "Три каффы" },
    pose: { rotation: [0.35, 0.9, 0], fit: 0.95 },
    hasStone: true,
    seats: cuffTrioStones,
    hasEnamel: true,
    size: [23.3, 22.3, 20.0],
    weight: 26.1,
    note: { en: "Slim, bold and stone cuffs worn together, enamel on the slim one", ru: "Тонкая, объёмная и с камнями вместе, эмаль на тонкой" },
  },
  {
    id: "cuff-slim",
    client: "copine",
    name: { en: "Slim cuff", ru: "Каффа тонкая" },
    pose: { rotation: [-0.6, 0.55, 0], fit: 0.85 },
    hasStone: false,
    hasEnamel: false,
    size: [19.6, 19.0, 3.6],
    weight: 4.7,
    note: { en: "Plain", ru: "Гладкая" },
  },
  {
    id: "cuff-bold",
    client: "copine",
    name: { en: "Bold cuff", ru: "Каффа объёмная" },
    pose: { rotation: [-0.6, -0.5, 0], fit: 0.92 },
    hasStone: false,
    hasEnamel: false,
    size: [22.5, 22.0, 5.2],
    weight: 10.8,
    note: { en: "Plain", ru: "Гладкая" },
  },
  {
    id: "cuff-pave",
    client: "copine",
    name: { en: "Stone cuff", ru: "Каффа с камнями" },
    pose: { rotation: [0.5, 0.5, 0], fit: 0.95 },
    hasStone: true,
    seats: cuffPaveStones,
    hasEnamel: false,
    size: [23.3, 22.5, 5.8],
    weight: 10.6,
    note: { en: "40 stones of 1.5 mm, four prongs each, weight without stones", ru: "40 камней 1,5 мм, у каждого четыре крапана, вес без камней" },
  },
  {
    id: "rave-pendant",
    client: "rave",
    name: { en: "Pendant", ru: "Подвеска" },
    pose: { rotation: [-0.45, 0.45, 0], fit: 1.1 },
    hasStone: false,
    hasEnamel: false,
    size: [36.4, 50.2, 3.7],
    weight: 19.5,
    approx: true,
    note: { en: "Raised lettering, texture, weight without the chain", ru: "Название рельефом, фактура, вес без цепи" },
  },
];

export const finishes: { id: FinishId; label: Text }[] = [
  { id: "silver", label: { en: "Silver", ru: "Серебро" } },
  { id: "gold", label: { en: "Gold", ru: "Золото" } },
  { id: "black", label: { en: "Oxidized", ru: "Чернение" } },
  { id: "wax", label: { en: "Wax", ru: "Воск" } },
  { id: "zebra", label: { en: "Zebra", ru: "Зебра" } },
];

export const stones: { id: StoneId; label: Text }[] = [
  { id: "clear", label: { en: "White", ru: "Белый" } },
  { id: "garnet", label: { en: "Garnet", ru: "Гранат" } },
  { id: "peridot", label: { en: "Peridot", ru: "Хризолит" } },
  { id: "topaz", label: { en: "Topaz", ru: "Топаз" } },
];

/** Палитра колец Bonbon Pinky на copinejewelry.com: Burgundy, Navy, Brown, White, Blue Grey. */
export const enamels: { id: EnamelColor; label: Text }[] = [
  { id: "burgundy", label: { en: "Burgundy", ru: "Бордо" } },
  { id: "navy", label: { en: "Navy", ru: "Синий" } },
  { id: "brown", label: { en: "Brown", ru: "Коричневый" } },
  { id: "white", label: { en: "White", ru: "Белый" } },
  { id: "grey", label: { en: "Grey", ru: "Серый" } },
];
