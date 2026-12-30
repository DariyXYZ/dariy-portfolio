import anchorBracelet from "./anchor-bracelet.json";
import beamRing from "./beam-ring.json";
import boltNecklace from "./bolt-necklace.json";
import clawDrops from "./claw-drops.json";
import cuffTrioStones from "./cuff-trio-stones.json";
import cutRing from "./cut-ring.json";
import flatTrio from "./flat-trio.json";
import halfPendant from "./half-pendant.json";
import lapBangle from "./lap-bangle.json";
import opalNecklace from "./opal-necklace.json";
import openworkPendant from "./openwork-pendant.json";
import order from "./order.json";
import pinkNecklace from "./pink-necklace.json";
import plateRing from "./plate-ring.json";
import shiftHoops from "./shift-hoops.json";
import shiftRing from "./shift-ring.json";
import skylineRing from "./skyline-ring.json";
import sliceStuds from "./slice-studs.json";
import sphereRing from "./sphere-ring.json";
import spiderEyes from "./spider-eyes.json";
import stackRing from "./stack-ring.json";
import stepSignet from "./step-signet.json";
import type { Client, EnamelColor, FinishId, Piece, SetStone, Text } from "./types";

/** Все девять камней Spider Eyes одного бледно-голубого цвета. */
const spiderTone: [number, number, number] = [0.6, 0.82, 0.94];

/** Два тёмных камня вровень с металлом и красный на ребре, в порядке модели. */
const smoky: [number, number, number] = [0.3, 0.34, 0.32];

const garnet: [number, number, number] = [0.6, 0.06, 0.08];

const amethyst: [number, number, number] = [0.74, 0.5, 0.9];

/** Глубина посадки камней у каждой фактуры своя, цвет общий. */
const spiderGems = (version: keyof typeof spiderEyes): SetStone[] =>
  spiderEyes[version].map((seat) => ({ seat, tone: spiderTone }));

/** Заказчик без изделий виден только в разделе «С кем работал». */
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
/** Порядок здесь и есть порядок на странице: первое открывается при входе, сначала сложные и необычные, между ними для передышки минималистичные, простые в конце. */
const catalog: Piece[] = [
  {
    id: "openwork-pendant",
    client: "hkl",
    name: { en: "Openwork pendant", ru: "Ажурная подвеска" },
    pose: { rotation: [0.12, -0.3, 0], fit: 1.3 },
    gems: openworkPendant.map((seat) => ({ seat, tone: amethyst })),
    worn: true,
    hasEnamel: false,
    size: [109.2, 102.4, 109.0],
    weight: 18.0,
    note: { en: "Three tiers on moving links, two square amethysts 5.2 mm, twig chain with a toggle clasp at the back", ru: "Три яруса на подвижных звеньях, два квадратных аметиста 5,2 мм, цепь из веточек, сзади застёжка-тоггл" },
  },
  {
    id: "opal-necklace",
    client: "hkl",
    name: { en: "Opal necklace", ru: "Колье с опалами" },
    pose: { rotation: [-0.12, -0.3, 0], fit: 1.1 },
    gems: opalNecklace.map((seat, i) => ({ seat, tone: i === 9 ? garnet : undefined })),
    worn: true,
    hasEnamel: false,
    size: [139.1, 206.5, 4.6],
    weight: 67.2,
    note: { en: "Eroded cast silver, seven opals, a ruby, a garnet, a diamond and a grey cabochon in collets, made after a photo reference", ru: "Литое серебро с рваным краем, в кастах семь опалов, рубин, гранат, бриллиант и серый кабошон, по фото-референсу" },
  },
  {
    id: "crystal-rings",
    client: "hkl",
    name: { en: "Rock crystal rings", ru: "Кольца с горным хрусталём" },
    pose: { rotation: [0.3, -0.42, 0], fit: 1.1 },
    worn: "satin",
    hasEnamel: false,
    size: [60.9, 21.6, 24.1],
    weight: 27.6,
    note: { en: "A pair of bent plates, a trapeze and a kite, each with a raw rock crystal in four claws, 21 and 12 mm long. Weight of both, made after photo references", ru: "Два кольца из согнутого листа, трапеция и парус, на каждом природный кристалл горного хрусталя в четырёх лапках, 21 и 12 мм. Вес общий, по фото-референсам" },
  },
  {
    id: "beam-ring",
    client: "hkl",
    name: { en: "Beam ring", ru: "Кольцо с балкой" },
    pose: { rotation: [0.28, 0.5, 0], fit: 1.35 },
    gems: beamRing.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [56.5, 42, 9.5],
    weight: 15,
    note: { en: "A slotted beam held by three upright loops and three bent hooks, triple band, five collets with 1.9 mm diamonds, made after a photo reference", ru: "Сквозная балка в обхвате трёх петель и трёх гнутых крючьев, тройной обод, пять кастов с бриллиантами 1,9 мм, по фото-референсу" },
  },
  {
    id: "pink-necklace",
    client: "hkl",
    name: { en: "Pink stone necklace", ru: "Колье с розовым камнем" },
    pose: { rotation: [-0.12, -0.3, 0], fit: 1.1 },
    gems: pinkNecklace.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [133.5, 190.4, 7.4],
    weight: 49.3,
    note: { en: "Hinged collar, 79 layered trays, blades and rods, two fields of rough pink stone, eight diamonds, made after a photo reference", ru: "Шарнирный обод, 79 лотков, пластин и прутков в несколько слоёв, два поля грубого розового камня, восемь бриллиантов, по фото-референсу" },
  },
  {
    id: "flat-trio",
    client: "hkl",
    name: { en: "Three flat rings", ru: "Три плоских кольца" },
    pose: { rotation: [0.22, -0.4, 0], fit: 1.1 },
    gems: flatTrio.map((seat, i) => ({ seat, tone: i === 2 ? garnet : smoky })),
    worn: "satin",
    hasEnamel: false,
    size: [104.4, 56.4, 25.6],
    weight: 134.6,
    note: { en: "A drop, a ring for two fingers and a horn, cut from 6.4 mm plate with bevelled edges, inner diameter 17 mm, three stones, weight of all three, made after a photo reference", ru: "Капля, кольцо на два пальца и рог, вырезаны из пластины 6,4 мм с фасками, внутренний диаметр 17 мм, три камня, вес общий, по фото-референсу" },
  },
  {
    id: "gothic-ring",
    client: "hkl",
    name: { en: "Gothic ring", ru: "Готическое кольцо" },
    pose: { rotation: [0.3, -0.45, 0], fit: 1 },
    worn: true,
    hasEnamel: false,
    size: [22.2, 22.4, 21.2],
    weight: 7.1,
    note: { en: "Broken frames, blackletter h k l, a shield and a lily in layers, grained crust on the joints", ru: "Обломки рам, готические h k l, щит и лилия слоями, на стыках зернистая корка" },
  },
  {
    id: "pearl-nest",
    client: "hkl",
    name: { en: "Pearl nest ring", ru: "Кольцо-гнездо" },
    pose: { rotation: [0.5, -0.4, 0], fit: 1.05 },
    worn: true,
    hasEnamel: false,
    size: [22.6, 26.2, 12.6],
    weight: 6.5,
    note: { en: "A cluster of nine round pearls, 2.4 to 6.2 mm, each in a smooth silver cup, on a band of crumpled leaves", ru: "Гроздь из девяти круглых жемчужин, от 2,4 до 6,2 мм, каждая в гладкой серебряной чаше, шинка из мятых листьев" },
  },
  {
    id: "skyline-ring",
    client: "hkl",
    name: { en: "Skyline ring", ru: "Кольцо-город" },
    pose: { rotation: [0.75, -0.7, 0], fit: 1.15 },
    gems: skylineRing.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [20.5, 30.2, 12.5],
    weight: 8.3,
    note: { en: "25 diamonds in claws on stepped prisms, the largest 4.2 mm, openwork band, inner diameter about 16 mm, made after a photo reference", ru: "25 бриллиантов в крапанах на призмах разной высоты, самый крупный 4,2 мм, ажурная шинка, внутренний диаметр около 16 мм, по фото-референсу" },
  },
  {
    id: "face-piece",
    client: "hkl",
    name: { en: "Face piece", ru: "Украшение на лицо" },
    pose: { rotation: [0.22, -0.5, 0], fit: 1.1 },
    worn: true,
    hasEnamel: false,
    size: [145.6, 137.8, 61.8],
    weight: 83.3,
    note: { en: "Worn like glasses, without lenses: smooth pointed branches with a fine cast texture, two hinged temples, soft nose pads", ru: "Носится как очки, но без линз: гладкие острые ветви с мелкой литой фактурой, две дужки на шарнирах, мягкие носоупоры" },
  },
  {
    id: "slab-earrings",
    client: "hkl",
    name: { en: "Slab earrings", ru: "Серьги-пластины" },
    pose: { rotation: [0.1, -0.42, 0], fit: 1.05 },
    worn: "satin",
    hasEnamel: false,
    size: [73.3, 51.4, 15.2],
    weight: 21.7,
    note: { en: "A pair of flat plates split by a slanted line, raw rock crystals across the lower edge, posts at the back, made after a photo reference", ru: "Пара плоских пластин с косым разрезом, природные кристаллы горного хрусталя у нижнего края, сзади штифты, по фото-референсу" },
  },
  {
    id: "spider-eyes",
    client: "hkl",
    name: { en: "Spider Eyes", ru: "Spider Eyes" },
    pose: { rotation: [-0.6, -0.4, 0], fit: 1 },
    versions: [
      { id: "cast", label: { en: "Cast", ru: "Литьё" }, gems: spiderGems("cast") },
      { id: "hammer", label: { en: "Hammered", ru: "Чеканка" }, gems: spiderGems("hammer") },
      { id: "fur", label: { en: "Fur", ru: "Шерсть" }, gems: spiderGems("fur") },
      { id: "shell", label: { en: "Shell", ru: "Панцирь" }, gems: spiderGems("shell") },
    ],
    worn: true,
    hasEnamel: false,
    size: [24.1, 22.4, 12.8],
    weight: 13.8,
    note: { en: "Nine pale blue stones of different sizes scattered like a spider's eyes, set flush with the metal", ru: "Девять голубоватых камней разного размера, россыпью, как глаза паука, вровень с металлом" },
  },
  {
    id: "plate-ring",
    client: "hkl",
    name: { en: "Plate ring", ru: "Кольцо-пластина" },
    pose: { rotation: [0.42, -0.45, 0], fit: 1.15 },
    gems: plateRing.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [19.7, 30.2, 12.3],
    weight: 5.8,
    note: { en: "Square plate with three baguettes in a channel, 15 diamonds on prisms of different height, inner diameter 16 mm, made after a photo reference", ru: "Квадратная пластина, три багета в пазу, 15 бриллиантов на призмах разной высоты, внутренний диаметр 16 мм, по фото-референсу" },
  },
  {
    id: "gothic-bracelet",
    client: "hkl",
    name: { en: "Gothic bracelet", ru: "Готический браслет" },
    pose: { rotation: [0.34, -0.5, 0], fit: 1.1 },
    worn: true,
    hasEnamel: false,
    size: [62.3, 60.2, 32.2],
    weight: 18.6,
    note: { en: "A broken cross with blackletter h k l, then odd links: a crumpled beast, twigs, a claw, a toggle clasp", ru: "Ломаный крест с готическими h k l, дальше разные звенья: мятый зверь, веточки, коготь, застёжка-тоггл" },
  },
  {
    id: "rave-pendant",
    client: "rave",
    name: { en: "Pendant", ru: "Подвеска" },
    pose: { rotation: [0.12, -0.3, 0], fit: 1.3 },
    hasEnamel: false,
    size: [36.4, 50.2, 3.7],
    weight: 19.5,
    approx: true,
    note: { en: "Raised lettering, texture, size and weight without the chain", ru: "Название рельефом, фактура, размер и вес без цепи" },
    photos: ["/jewelry/photos/rave-pendant-1.webp"],
  },
  {
    id: "openwork-ring",
    client: "hkl",
    name: { en: "Openwork ring", ru: "Ажурное кольцо" },
    pose: { rotation: [0.38, -0.42, 0], fit: 1 },
    worn: true,
    hasEnamel: false,
    size: [21.4, 15.4, 25.5],
    weight: 5.4,
    note: { en: "Cast wires and windows, round pearl 5.5 mm in a wax-like cup", ru: "Литые прутки и окна, круглая жемчужина 5,5 мм в чашечке, как из воска" },
  },
  {
    id: "fang-crown",
    client: "hkl",
    name: { en: "Fang crown ring", ru: "Кольцо-корона с клыками" },
    pose: { rotation: [0.42, -0.12, 0], fit: 1 },
    worn: true,
    hasEnamel: false,
    size: [21.1, 20.8, 13.5],
    weight: 4.1,
    note: { en: "Nine fangs on a thin band, smooth inside, made after a photo reference", ru: "Девять клыков на тонкой шинке, внутри гладко, по фото-референсу" },
  },
  {
    id: "hand-mill",
    client: "hkl",
    name: { en: "Hand Mill ring", ru: "Hand Mill ring" },
    pose: { rotation: [0, -0.45, 0], fit: 1 },
    hasEnamel: false,
    size: [39.1, 17.9, 40.2],
    weight: 57.3,
    approx: true,
    note: { en: "129 hands fused, inner diameter 17 mm", ru: "129 рук сплавлены, внутренний диаметр 17 мм" },
  },
  {
    id: "gothic-earring",
    client: "hkl",
    name: { en: "Gothic earring", ru: "Готическая серьга" },
    pose: { rotation: [0.06, -0.45, 0], fit: 1.05 },
    worn: true,
    hasEnamel: false,
    size: [28.1, 62.7, 13.7],
    weight: 5.5,
    note: { en: "A fragment of a cross with a long blade, a melted twig hangs beside it, the hook moves freely", ru: "Обломок креста с длинным клинком, рядом висит оплавленная веточка, крючок подвижный" },
  },
  {
    id: "cuff-trio",
    client: "copine",
    name: { en: "Cuff trio", ru: "Три каффы" },
    pose: { rotation: [0.35, 0.9, 0], fit: 0.95 },
    seats: cuffTrioStones,
    hasEnamel: true,
    size: [23.3, 22.3, 20.0],
    weight: 26.1,
    note: { en: "Slim, bold and stone cuffs worn together, enamel on the slim one", ru: "Тонкая, объёмная и с камнями вместе, эмаль на тонкой" },
    photos: ["/jewelry/photos/cuff-trio-1.webp"],
  },
  {
    id: "openwork-earring",
    client: "hkl",
    name: { en: "Openwork earring", ru: "Ажурная серьга" },
    pose: { rotation: [0.05, -0.5, 0], fit: 1 },
    worn: true,
    hasEnamel: false,
    size: [16.2, 57.7, 15.7],
    weight: 4.1,
    note: { en: "Two cups, one with a round pearl 4.7 mm, the hook moves freely", ru: "Две чашечки, в одной круглая жемчужина 4,7 мм, крючок подвижный" },
  },
  {
    id: "square-glass",
    client: "hkl",
    name: { en: "Rock crystal ring", ru: "Кольцо с горным хрусталём" },
    pose: { rotation: [0.0, -0.66, -0.41], fit: 1 },
    hasEnamel: false,
    size: [21.3, 18.3, 23.8],
    weight: 12.7,
    note: { en: "Rock crystal, bevelled on both sides, in four claws, made after a photo reference", ru: "Горный хрусталь с фаской с двух сторон в четырёх крапанах, по фото-референсу" },
  },
  {
    id: "pearl-bar",
    client: "hkl",
    name: { en: "Pearl bar ring", ru: "Кольцо с жемчужиной" },
    pose: { rotation: [-0.45, -0.52, 1.02], fit: 1 },
    worn: true,
    hasEnamel: false,
    size: [46.0, 8.7, 26.0],
    weight: 9.3,
    note: { en: "Bar split like a crystal, pearl 7.7 mm", ru: "Брусок, как скол кристалла, жемчужина 7,7 мм" },
  },
  {
    id: "signet",
    client: "copine",
    name: { en: "Signet", ru: "Печатка" },
    pose: { rotation: [0.85, -0.55, 0.1], fit: 0.92 },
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
    hasEnamel: true,
    size: [122.8, 105.4],
    weight: 5.6,
    note: { en: "Rigid 1.5 mm wire, weight without the pendant", ru: "Жёсткая дуга 1,5 мм, вес без кулона" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть кулон" },
  },
  {
    id: "half-pendant",
    client: "hkl",
    name: { en: "Split drop", ru: "Капля пополам" },
    pose: { rotation: [0.1, -0.25, 0], fit: 1.3 },
    gems: halfPendant.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [125.8, 93.5, 125.4],
    weight: 20.5,
    note: { en: "A drop sawn lengthwise, the halves slid apart. A white stone sits on the open cut, box chain with a barrel clasp. Weight with the chain", ru: "Капля распилена вдоль, половины сдвинуты. На открытом срезе белый камень, венецианская цепь с замком-бочонком. Вес с цепью" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть кулон" },
  },
  {
    id: "cut-ring",
    client: "hkl",
    name: { en: "Cut ring", ru: "Кольцо «Срез»" },
    pose: { rotation: [0.4, -0.45, 0], fit: 1 },
    gems: cutRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [27.7, 5.5, 27.7],
    weight: 16.3,
    note: { en: "A thick round ring, one flat cut and a stone 3.3 mm off centre, inner diameter 17 mm", ru: "Толстое круглое кольцо, один плоский срез и камень 3,3 мм не по центру, внутренний диаметр 17 мм" },
  },
  {
    id: "anchor-bracelet",
    client: "hkl",
    name: { en: "Offset link bracelet", ru: "Браслет со сдвигом" },
    pose: { rotation: [0.5, -0.2, 0], fit: 1 },
    gems: anchorBracelet.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [66.0, 10.7, 66.0],
    weight: 40.8,
    note: { en: "Nineteen links, each cut across and shifted. The clasp is a larger link with a threaded sleeve and a stone", ru: "Девятнадцать звеньев, каждое разрезано поперёк и сдвинуто. Замок это звено побольше с резьбовой муфтой и камнем" },
  },
  {
    id: "slice-studs",
    client: "hkl",
    name: { en: "Sliced ball studs", ru: "Пусеты-шары со срезом" },
    pose: { rotation: [0.05, -0.25, 0], fit: 1 },
    gems: sliceStuds.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [30.2, 12.4, 19.5],
    weight: 14.2,
    note: { en: "A pair. The front half of the ball has slid aside and opened a crescent of seven stones. Weight of both", ru: "Пара. Передняя половина шара съехала и открыла полумесяц из семи камней. Вес пары" },
  },
  {
    id: "step-signet",
    client: "hkl",
    name: { en: "Step signet", ru: "Печатка-ступень" },
    pose: { rotation: [0.75, 0.5, 0], fit: 1 },
    gems: stepSignet.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [20.4, 16.4, 23.5],
    weight: 12.9,
    note: { en: "The top layer is shifted, nine stones on the step below it, inner diameter 17 mm", ru: "Верхний слой сдвинут, под ним на ступеньке девять камней, внутренний диаметр 17 мм" },
  },
  {
    id: "bolt-necklace",
    client: "hkl",
    name: { en: "Bolt necklace", ru: "Колье-засов" },
    pose: { rotation: [0.1, -0.25, 0], fit: 1.3 },
    gems: boltNecklace.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [125.7, 71.4, 118.2],
    weight: 13.5,
    note: { en: "The clasp is at the front: a bar with a stone in each end holds a ring that is cut and shifted. Weight with the chain", ru: "Замок спереди: стержень с камнями в торцах держит кольцо, разрезанное и сдвинутое. Вес с цепью" },
    closeUp: { en: "Look closer at the clasp", ru: "Рассмотреть замок" },
  },
  {
    id: "shift-ring",
    client: "hkl",
    name: { en: "Shift ring", ru: "Кольцо «Сдвиг»" },
    pose: { rotation: [0.5, 0.45, 0], fit: 1 },
    gems: shiftRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [27.1, 8.0, 27.1],
    weight: 14.9,
    note: { en: "A round ring cut once, the ends slid past each other, a stone in each open end, inner diameter 17 mm", ru: "Круглое кольцо разрезано, концы разошлись вбок, в каждом открытом торце камень, внутренний диаметр 17 мм" },
  },
  {
    id: "claw-drops",
    client: "hkl",
    name: { en: "Claw earrings", ru: "Серьги-когти" },
    pose: { rotation: [0.05, -0.25, 0], fit: 1 },
    gems: clawDrops.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [38.0, 44.0, 16.3],
    weight: 8.9,
    note: { en: "A pair. A cone is cut at an angle and its lower part turned half a circle, box chain. Weight of both", ru: "Пара. Конус разрезан наискось, нижняя часть повёрнута на пол-оборота, венецианская цепь. Вес пары" },
  },
  {
    id: "stack-ring",
    client: "hkl",
    name: { en: "Stack ring", ru: "Кольцо-стопка" },
    pose: { rotation: [0.6, -2, 0], fit: 1 },
    gems: stackRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [23.9, 8.1, 24.1],
    weight: 12.2,
    note: { en: "One band cut into three, each outer circle has its own centre. Nine stones on the ledge, inner diameter 17 mm", ru: "Обод разрезан на три кольца, у каждого свой центр снаружи. На уступе девять камней, внутренний диаметр 17 мм" },
  },
  {
    id: "lap-bangle",
    client: "hkl",
    name: { en: "Lap joint bangle", ru: "Браслет «Стык»" },
    pose: { rotation: [0.5, -0.3, 0], fit: 1 },
    gems: lapBangle.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [69.4, 7.7, 60.4],
    weight: 44.4,
    note: { en: "Two halves meet in a lap joint. A screw with a stone closes the front, a rivet at the back is the hinge", ru: "Две половины сходятся вполдерева. Спереди закрывает винт с камнем, сзади заклёпка, она же шарнир" },
  },
  {
    id: "shift-hoops",
    client: "hkl",
    name: { en: "Shift hoops", ru: "Серьги «Сдвиг»" },
    pose: { rotation: [0.1, 0.2, 0], fit: 1 },
    gems: shiftHoops.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [34.3, 19.9, 19.0],
    weight: 17.5,
    note: { en: "A pair. A thick hoop in three parts, the middle one is shifted, the front is cut flat for a stone 3.3 mm. Weight of both", ru: "Пара. Толстое кольцо из трёх частей, средняя сдвинута, спереди плоский срез с камнем 3,3 мм. Вес пары" },
  },
  {
    id: "sphere-ring",
    client: "hkl",
    name: { en: "Sliced sphere ring", ru: "Кольцо «Ломти»" },
    pose: { rotation: [0.5, -0.6, 0], fit: 1 },
    gems: sphereRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [21.5, 13.8, 31.5],
    weight: 18.8,
    note: { en: "A ball cut into four slices that slid in different directions, three stones on the step, inner diameter 17 mm", ru: "Шар разрезан на четыре ломтя, они съехали в разные стороны, на ступеньке три камня, внутренний диаметр 17 мм" },
  },
];

/** Порядок карточек лежит в order.json: его выдаёт страница /jewelry/?edit. Чего в списке нет, становится в конец. Первое изделие открывается при входе. */
export const pieces: Piece[] = inOrder(order);

export function inOrder(ids: readonly string[]): Piece[] {
  const listed = [...new Set(ids)].flatMap((id) => catalog.find((p) => p.id === id) ?? []);
  return [...listed, ...catalog.filter((p) => !listed.includes(p))];
}

/** Что показывает просмотрщик: одна модель у обычного изделия, по модели на версию у остальных. */
export const modelsOf = ({ id, seats, gems, worn, versions }: Piece) =>
  versions?.map((v) => ({ id: `${id}-${v.id}`, seats, gems: v.gems, worn })) ?? [{ id, seats, gems, worn }];

export const pieceModels = pieces.flatMap(modelsOf);

export const finishes: { id: FinishId; label: Text }[] = [
  { id: "silver", label: { en: "Silver", ru: "Серебро" } },
  { id: "gold", label: { en: "Gold", ru: "Золото" } },
  { id: "black", label: { en: "Oxidized", ru: "Чернение" } },
  { id: "wax", label: { en: "Wax", ru: "Воск" } },
  { id: "zebra", label: { en: "Zebra", ru: "Зебра" } },
];

/** Палитра колец Bonbon Pinky на copinejewelry.com: Burgundy, Navy, Brown, White, Blue Grey. */
export const enamels: { id: EnamelColor; label: Text }[] = [
  { id: "burgundy", label: { en: "Burgundy", ru: "Бордо" } },
  { id: "navy", label: { en: "Navy", ru: "Синий" } },
  { id: "brown", label: { en: "Brown", ru: "Коричневый" } },
  { id: "white", label: { en: "White", ru: "Белый" } },
  { id: "grey", label: { en: "Grey", ru: "Серый" } },
];
