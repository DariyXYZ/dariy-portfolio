import cuffTrioStones from "./cuff-trio-stones.json";
import tenStones from "./ten-stones.json";
import type { Client, EnamelColor, FinishId, Piece, StoneId, Text } from "./types";

/** Палитра печатки: холодные камни, два розовых и два тёплых. Порядок как в ten-stones.json: пять на площадке, затем плечо. */
const tenStoneTones: [number, number, number][] = [
  [0.045, 0.32, 0.27], // сине-зелёный
  [0.86, 0.2, 0.4], // розовый
  [0.92, 0.42, 0.17], // абрикосовый
  [0.02, 0.09, 0.1], // тёмный петроль
  [0.62, 0.62, 0.64], // дымчатый бесцветный
  [0.16, 0.32, 0.6], // синий
  [0.85, 0.5, 0.06], // янтарный
  [0.9, 0.5, 0.6], // бледно-розовый
  [0.86, 0.88, 0.7], // почти белый, с желтизной
  [0.3, 0.52, 0.34], // серо-зелёный
];

/** Порядок здесь = порядок на странице. Заказчик без изделий виден только в разделе «С кем работал». */
export const clients: Client[] = [
  {
    id: "copine",
    name: "Copine Jewelry",
    role: { en: "Brand", ru: "Бренд" },
    work: { en: "Four pieces and a cuff set. An enamel signet in six sizes", ru: "Четыре изделия и набор кафф. Печатка под эмаль в шести размерах" },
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
    photos: ["/jewelry/photos/bonbon-1.webp", "/jewelry/photos/bonbon-2.webp"],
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
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть кулон" },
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
    photos: ["/jewelry/photos/cuff-trio-1.webp"],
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
  {
    id: "hand-mill",
    client: "hkl",
    name: { en: "Hand Mill ring", ru: "Hand Mill ring" },
    pose: { rotation: [0, -0.45, 0], fit: 1 },
    hasStone: false,
    hasEnamel: false,
    size: [39.1, 17.9, 40.2],
    weight: 57.3,
    approx: true,
    note: { en: "129 hands fused, inner diameter 17 mm", ru: "129 рук сплавлены, внутренний диаметр 17 мм" },
  },
  {
    id: "ten-stones",
    client: "hkl",
    name: { en: "Ten stone signet", ru: "Печатка с десятью камнями" },
    pose: { rotation: [-0.6, -0.4, 0], fit: 1 },
    hasStone: false,
    gems: tenStones.map((seat, i) => ({ seat, tone: tenStoneTones[i] })),
    worn: true,
    hasEnamel: false,
    size: [23.9, 22.7, 12.8],
    weight: 13.6,
    note: { en: "Ten stones set flush with worn metal, cool tones with pink and apricot", ru: "Десять камней вровень с потёртым металлом: холодные, розовые и абрикосовый" },
  },
  {
    id: "square-glass",
    client: "hkl",
    name: { en: "Frosted stone ring", ru: "Кольцо с матовым камнем" },
    pose: { rotation: [0.0, -0.66, -0.41], fit: 1 },
    hasStone: false,
    hasEnamel: false,
    size: [21.3, 18.3, 23.8],
    weight: 13.1,
    note: { en: "Milky frosted plate in four claws, made after a photo reference", ru: "Матовая молочная пластина в четырёх крапанах, по фото-референсу" },
  },
  {
    id: "pearl-bar",
    client: "hkl",
    name: { en: "Pearl bar ring", ru: "Кольцо с жемчужиной" },
    pose: { rotation: [-0.45, -0.52, 1.02], fit: 1 },
    hasStone: false,
    hasEnamel: false,
    size: [46.0, 8.7, 26.0],
    weight: 9.4,
    note: { en: "Hammered bar, pearl 7.7 mm, made after a photo reference", ru: "Кованый брусок, жемчужина 7,7 мм, по фото-референсу" },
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
