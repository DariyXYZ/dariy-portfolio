import cuffPaveStones from "./cuff-pave-stones.json";
import type { Client, EnamelColor, FinishId, Piece, StoneId } from "./types";

const model = (id: string) => `/jewelry/models/${id}.glb`;

/** Порядок здесь = порядок на странице. Заказчик без изделий виден только в разделе «С кем работал». */
export const clients: Client[] = [
  {
    id: "copine",
    name: "Copine Jewelry",
    role: "Бренд",
    work: "Семь изделий. Печатка под эмаль в шести размерах",
    href: "https://copinejewelry.com/",
    linkLabel: "copinejewelry.com",
  },
  {
    id: "rave",
    name: "KCHN RAVE",
    role: "Мерч",
    work: "Подвеска для рейва",
    href: "https://www.instagram.com/kchnrave/",
    linkLabel: "@kchnrave",
  },
  { id: "hkl", name: "hkl_111", role: "Свой бренд", work: "В работе" },
  { id: "moth", name: "Moth Ledger", role: "Концепт", work: "Вымышленный бренд. В работе" },
];

/** Размеры и вес сняты с моделей: вес = объём × 10,36 г/см³ (серебро 925), без камня. */
export const pieces: Piece[] = [
  {
    id: "signet",
    client: "copine",
    name: "Печатка",
    model: model("signet"),
    pose: { rotation: [0.85, -0.55, 0.1], fit: 0.92 },
    hasStone: true,
    hasEnamel: true,
    size: "19,8 × 10,2 × 22,5 мм",
    weight: "8,0 г",
    note: "Камень 8 × 6 мм, эмаль 0,2 мм",
  },
  {
    id: "pendant",
    client: "copine",
    name: "Кулон",
    model: model("pendant"),
    pose: { rotation: [-0.2, -0.45, 0], fit: 0.9 },
    hasStone: true,
    hasEnamel: true,
    size: "19,6 × 18,6 × 5,9 мм",
    weight: "7,8 г",
    note: "Камень 14 × 10 мм, четыре крапана, эмаль 0,2 мм",
  },
  {
    id: "studs",
    client: "copine",
    name: "Пуссеты",
    model: model("studs"),
    pose: { rotation: [0.3, -0.7, 0], fit: 0.92 },
    hasStone: true,
    hasEnamel: true,
    size: "9,6 × 9,6 × 14,7 мм",
    weight: "1,8 г",
    note: "Камень 7 мм, три крапана, эмаль 0,2 мм",
  },
  {
    id: "choker",
    client: "copine",
    name: "Чокер",
    model: model("choker"),
    pose: { rotation: [-0.35, -0.3, 0], fit: 1.15 },
    hasStone: true,
    hasEnamel: true,
    size: "122,8 × 105,4 мм",
    weight: "5,6 г",
    note: "Жёсткая дуга 1,5 мм, вес без кулона",
  },
  {
    id: "cuff-slim",
    client: "copine",
    name: "Каффа тонкая",
    model: model("cuff-slim"),
    pose: { rotation: [-0.6, 0.55, 0], fit: 0.85 },
    hasStone: false,
    hasEnamel: false,
    size: "19,2 × 18,5 × 3,2 мм",
    weight: "3,7 г",
    note: "Гладкая",
  },
  {
    id: "cuff-bold",
    client: "copine",
    name: "Каффа объёмная",
    model: model("cuff-bold"),
    pose: { rotation: [-0.6, -0.5, 0], fit: 0.92 },
    hasStone: false,
    hasEnamel: false,
    size: "22,5 × 22,0 × 5,2 мм",
    weight: "10,8 г",
    note: "Гладкая",
  },
  {
    id: "cuff-pave",
    client: "copine",
    name: "Каффа с камнями",
    model: model("cuff-pave"),
    pose: { rotation: [0.5, 0.5, 0], fit: 0.95 },
    hasStone: true,
    seats: cuffPaveStones,
    hasEnamel: false,
    size: "23,3 × 22,5 × 5,8 мм",
    weight: "10,6 г",
    note: "40 камней 1,5 мм, у каждого четыре крапана, вес без камней",
  },
  {
    id: "rave-pendant",
    client: "rave",
    name: "Подвеска",
    model: model("rave-pendant"),
    pose: { rotation: [-0.45, 0.45, 0], fit: 1.1 },
    hasStone: false,
    hasEnamel: false,
    size: "36,4 × 50,2 × 3,7 мм",
    weight: "≈ 19,5 г",
    note: "Название рельефом, фактура, вес без цепи",
  },
];

export const finishes: { id: FinishId; label: string }[] = [
  { id: "silver", label: "Серебро" },
  { id: "gold", label: "Золото" },
  { id: "black", label: "Чернение" },
  { id: "wax", label: "Воск" },
  { id: "zebra", label: "Зебра" },
];

export const stones: { id: StoneId; label: string }[] = [
  { id: "clear", label: "Белый" },
  { id: "garnet", label: "Гранат" },
  { id: "peridot", label: "Хризолит" },
];

/** Палитра колец Bonbon Pinky на copinejewelry.com: Burgundy, Navy, Brown, White, Blue Grey. */
export const enamels: { id: EnamelColor; label: string }[] = [
  { id: "burgundy", label: "Бордо" },
  { id: "navy", label: "Синий" },
  { id: "brown", label: "Коричневый" },
  { id: "white", label: "Белый" },
  { id: "grey", label: "Серый" },
];
