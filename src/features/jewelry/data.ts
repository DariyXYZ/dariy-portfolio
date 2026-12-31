import anchorBracelet from "./anchor-bracelet.json";
import beamCuff from "./beam-cuff.json";
import beamEarrings from "./beam-earrings.json";
import beamRing from "./beam-ring.json";
import boltNecklace from "./bolt-necklace.json";
import cuffTrioStones from "./cuff-trio-stones.json";
import cutRing from "./cut-ring.json";
import flatTrio from "./flat-trio.json";
import halfDrops from "./half-drops.json";
import halfPendant from "./half-pendant.json";
import lapBangle from "./lap-bangle.json";
import opalNecklace from "./opal-necklace.json";
import openworkPendant from "./openwork-pendant.json";
import order from "./order.json";
import pinkNecklace from "./pink-necklace.json";
import plateRing from "./plate-ring.json";
import renders from "./renders.json";
import shiftHoops from "./shift-hoops.json";
import shiftRing from "./shift-ring.json";
import skylineEarrings from "./skyline-earrings.json";
import skylineRing from "./skyline-ring.json";
import sliceStuds from "./slice-studs.json";
import sphereRing from "./sphere-ring.json";
import spiderEyes from "./spider-eyes.json";
import stackRing from "./stack-ring.json";
import stepSignet from "./step-signet.json";
import { EARRINGS, ring } from "./pose";
import type { Client, EnamelColor, FinishId, Piece, Series, SetStone, Shot, Text } from "./types";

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
  { id: "hkl", name: "hkl_111", role: { en: "Own brand", ru: "Свой бренд" }, work: { en: "The Openwork and Gothic series, necklaces and single rings", ru: "Серии «Ажур» и «Готика», колье и отдельные кольца" } },
  { id: "moth", name: "Moth Ledger", work: { en: "The Skyline series and the Beam ring", ru: "Серия «Город» и кольцо с балкой" } },
  { id: "secant", name: "Secant", work: { en: "The Cut series", ru: "Серия «Срез»" } },
];

/** Размеры и вес сняты с моделей: вес = объём × 10,36 г/см³ (серебро 925), без камня. Файл модели: public/jewelry/models/<id>.glb. */
/** Порядок здесь и есть порядок на странице: первое открывается при входе, сначала сложные и необычные, между ними для передышки минималистичные, простые в конце. */
const catalog: Piece[] = [
  {
    id: "openwork-pendant",
    client: "hkl",
    name: { en: "Openwork pendant", ru: "Ажурная подвеска" },
    pose: { rotation: [0.12, -0.3, 0] },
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
    pose: { rotation: [-0.12, -0.3, 0], detail: [0, -62.5, 0, 42], near: 0.95 },
    gems: opalNecklace.map((seat, i) => ({ seat, tone: i === 9 ? garnet : undefined })),
    worn: true,
    hasEnamel: false,
    size: [139.1, 206.5, 4.6],
    weight: 67.2,
    note: { en: "Eroded cast silver, seven opals, a ruby, a garnet, a diamond and a grey cabochon in collets, made after a photo reference", ru: "Литое серебро с рваным краем, в кастах семь опалов, рубин, гранат, бриллиант и серый кабошон, по фото-референсу" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть подвеску" },
  },
  {
    id: "crystal-rings",
    client: "hkl",
    name: { en: "Rock crystal rings", ru: "Кольца с горным хрусталём" },
    pose: { rotation: ring("z") },
    worn: "satin",
    hasEnamel: false,
    size: [60.9, 21.6, 24.1],
    weight: 27.6,
    note: { en: "A pair of bent plates, a trapeze and a kite, each with a raw rock crystal in four claws, 21 and 12 mm long. Weight of both, made after photo references", ru: "Два кольца из согнутого листа, трапеция и парус, на каждом природный кристалл горного хрусталя в четырёх лапках, 21 и 12 мм. Вес общий, по фото-референсам" },
  },
  {
    id: "beam-ring",
    client: "moth",
    name: { en: "Beam ring", ru: "Кольцо с балкой" },
    pose: { rotation: ring("y"), fit: 1.16, center: [2.46, -0.85, -0.81] },
    gems: beamRing.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [56.5, 42, 9.5],
    weight: 15,
    note: { en: "A slotted beam held by three upright loops and three bent hooks, triple band, five collets with 1.9 mm diamonds, made after a photo reference", ru: "Сквозная балка в обхвате трёх петель и трёх гнутых крючьев, тройной обод, пять кастов с бриллиантами 1,9 мм, по фото-референсу" },
  },
  {
    id: "beam-cuff",
    client: "moth",
    name: { en: "Beam cuff", ru: "Браслет с балкой" },
    pose: { rotation: ring("y") },
    gems: beamCuff.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [67.3, 73.9, 12.1],
    weight: 32.3,
    note: { en: "Open cuff of three hoops. The slotted beam lies across the wrist, held by four loops and three bent hooks, seven collets with 2.4 mm diamonds", ru: "Открытый браслет из трёх обручей. Сквозная балка лежит поперёк запястья, её держат четыре петли и три гнутых крюка, семь кастов с бриллиантами 2,4 мм" },
  },
  {
    id: "beam-earrings",
    client: "moth",
    name: { en: "Beam earrings", ru: "Серьги с балкой" },
    pose: { rotation: EARRINGS },
    gems: beamEarrings.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [48.6, 38.1, 16.2],
    weight: 6.7,
    note: { en: "A mirrored pair. A slotted beam hangs along the cheek, three loops and two bent hooks around it, four collets with 1.6 mm diamonds on each. Weight of both", ru: "Зеркальная пара. Сквозная балка висит вдоль щеки, вокруг неё три петли и два гнутых крюка, на каждой серьге четыре каста с бриллиантами 1,6 мм. Вес пары" },
  },
  {
    id: "fold-pendant",
    client: "hkl",
    name: { en: "Fold pendant", ru: "Подвеска-сгиб" },
    pose: { rotation: [-0.12, -0.3, 0], detail: [0, -58.0, 0.9, 30], near: 0.95 },
    worn: "satin",
    hasEnamel: false,
    size: [130.2, 166, 10.3],
    weight: 28.5,
    note: { en: "One sheet folded over a rigid 2.2 mm neck wire, no bail. A raw rock crystal in four claws on the face", ru: "Один лист, перегнутый через жёсткий обод 2,2 мм, без ушка. На лице природный кристалл горного хрусталя в четырёх лапках" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть подвеску" },
  },
  {
    id: "pink-necklace",
    client: "hkl",
    name: { en: "Pink stone necklace", ru: "Колье с розовым камнем" },
    pose: { rotation: [-0.12, -0.3, 0] },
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
    pose: { rotation: ring("y") },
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
    pose: { rotation: ring("z") },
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
    pose: { rotation: ring("y") },
    worn: true,
    hasEnamel: false,
    size: [21.3, 24.6, 9.5],
    weight: 8.0,
    note: { en: "Five pearls, 3.1 to 6 mm, in the same plain seats as the Pearl bar ring, sunk straight into the band at different heights. The band is split like a crystal", ru: "Пять жемчужин, от 3,1 до 6 мм, в таких же гладких гнёздах, как у кольца с жемчужиной: они вплавлены прямо в шинку на разной высоте. Шинка, как скол кристалла" },
  },
  {
    id: "skyline-ring",
    client: "moth",
    name: { en: "Skyline ring", ru: "Кольцо-город" },
    pose: { rotation: ring("y") },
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
    pose: { rotation: [0.22, -0.5, 0] },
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
    pose: { rotation: EARRINGS },
    worn: "satin",
    hasEnamel: false,
    size: [37.9, 37.1, 14.2],
    weight: 9.9,
    note: { en: "A pair of solid tapered plates with a slanted top, a raw rock crystal set differently on each, a small plus sunk into the face opposite the post", ru: "Пара цельных сужающихся пластин со скошенным верхом, на каждой природный кристалл горного хрусталя под своим углом, на лице напротив штифта утоплен маленький плюс" },
  },
  {
    id: "spider-eyes",
    client: "hkl",
    name: { en: "Spider Eyes", ru: "Spider Eyes" },
    pose: { rotation: ring("z") },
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
    client: "moth",
    name: { en: "Plate ring", ru: "Кольцо-пластина" },
    pose: { rotation: ring("y") },
    gems: plateRing.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [19.7, 30.2, 12.3],
    weight: 5.8,
    note: { en: "Square plate with three baguettes in a channel, 15 diamonds on prisms of different height, inner diameter 16 mm, made after a photo reference", ru: "Квадратная пластина, три багета в пазу, 15 бриллиантов на призмах разной высоты, внутренний диаметр 16 мм, по фото-референсу" },
  },
  {
    id: "skyline-earrings",
    client: "moth",
    name: { en: "Skyline earrings", ru: "Серьги-город" },
    pose: { rotation: EARRINGS },
    gems: skylineEarrings.map((seat) => ({ seat })),
    worn: true,
    hasEnamel: false,
    size: [24.7, 22.6, 15.4],
    weight: 4.4,
    note: { en: "A pair. Seven prisms of different height on each earring, six diamonds in claws, 1.4 to 2.6 mm, post with a square back. Weight of both", ru: "Пара. На каждой серьге семь призм разной высоты и шесть бриллиантов в крапанах, от 1,4 до 2,6 мм, штифт с квадратной застёжкой. Вес пары" },
  },
  {
    id: "gothic-bracelet",
    client: "hkl",
    name: { en: "Gothic bracelet", ru: "Готический браслет" },
    pose: { rotation: [0.34, -0.5, 0] },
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
    pose: { rotation: [0.12, -0.3, 0], detail: [0, -19.2, 51.2, 25], near: 0.87 },
    hasEnamel: false,
    size: [36.4, 50.2, 3.7],
    weight: 19.5,
    approx: true,
    note: { en: "Raised lettering, texture, size and weight without the chain", ru: "Название рельефом, фактура, размер и вес без цепи" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть подвеску" },
    photos: ["/jewelry/photos/rave-pendant-1.webp"],
  },
  {
    id: "openwork-ring",
    client: "hkl",
    name: { en: "Openwork ring", ru: "Ажурное кольцо" },
    pose: { rotation: ring("z") },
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
    pose: { rotation: ring("z") },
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
    pose: { rotation: ring("y") },
    hasEnamel: false,
    size: [39.1, 17.9, 40.2],
    weight: 57.3,
    approx: true,
    note: { en: "129 hands fused, inner diameter 17 mm", ru: "129 рук сплавлены, внутренний диаметр 17 мм" },
  },
  {
    id: "gothic-earring",
    client: "hkl",
    name: { en: "Gothic earrings", ru: "Готические серьги" },
    pose: { rotation: EARRINGS, pair: { gap: 34, mirror: true } },
    worn: true,
    hasEnamel: false,
    size: [28.1, 62.7, 13.7],
    weight: 5.5,
    note: { en: "A fragment of a cross with a long blade, a melted twig hangs beside it, the hook moves freely. Size and weight of one", ru: "Обломок креста с длинным клинком, рядом висит оплавленная веточка, крючок подвижный. Размер и вес одной серьги" },
  },
  {
    id: "cuff-trio",
    client: "copine",
    name: { en: "Cuff trio", ru: "Три каффы" },
    pose: { rotation: [0.35, 0.9, 0] },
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
    name: { en: "Openwork earrings", ru: "Ажурные серьги" },
    pose: { rotation: EARRINGS, pair: { gap: 24, mirror: true } },
    worn: true,
    hasEnamel: false,
    size: [16.2, 57.7, 15.9],
    weight: 4.1,
    note: { en: "Two cups with round pearls, 4.7 and 4.9 mm, the hook moves freely. Size and weight of one", ru: "Две чашечки с круглыми жемчужинами 4,7 и 4,9 мм, крючок подвижный. Размер и вес одной серьги" },
  },
  {
    id: "square-glass",
    client: "hkl",
    name: { en: "Rock crystal ring", ru: "Кольцо с горным хрусталём" },
    pose: { rotation: ring("z") },
    hasEnamel: false,
    size: [21.3, 18.3, 23.8],
    weight: 12.7,
    note: { en: "Rock crystal, bevelled on both sides, in four claws, made after a photo reference", ru: "Горный хрусталь с фаской с двух сторон в четырёх крапанах, по фото-референсу" },
  },
  {
    id: "pearl-bar",
    client: "hkl",
    name: { en: "Pearl bar ring", ru: "Кольцо с жемчужиной" },
    pose: { rotation: ring("z") },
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
    pose: { rotation: ring("y") },
    hasEnamel: true,
    size: [19.8, 10.2, 22.5],
    weight: 8.0,
    note: { en: "Stone 8 × 6 mm, enamel 0.2 mm", ru: "Камень 8 × 6 мм, эмаль 0,2 мм" },
  },
  {
    id: "bonbon",
    client: "copine",
    name: { en: "Bonbon ring", ru: "Кольцо Bonbon" },
    pose: { rotation: ring("y") },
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
    pose: { rotation: EARRINGS, pair: { gap: 14 } },
    hasEnamel: true,
    size: [9.6, 9.6, 14.7],
    weight: 1.8,
    note: { en: "Stone 7 mm, three prongs, enamel 0.2 mm. Size and weight of one", ru: "Камень 7 мм, три крапана, эмаль 0,2 мм. Размер и вес одной" },
  },
  {
    id: "choker",
    client: "copine",
    name: { en: "Choker", ru: "Чокер" },
    pose: { rotation: [-0.35, -0.3, 0] },
    hasEnamel: true,
    size: [122.8, 105.4],
    weight: 5.6,
    note: { en: "Rigid 1.5 mm wire, weight without the pendant", ru: "Жёсткая дуга 1,5 мм, вес без кулона" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть кулон" },
  },
  {
    id: "half-pendant",
    client: "secant",
    name: { en: "Split drop", ru: "Капля пополам" },
    pose: { rotation: [0.1, -0.25, 0], detail: [0, -31.1, 55.5, 17] },
    gems: halfPendant.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [125.8, 93.4, 125.4],
    weight: 20.6,
    note: { en: "A drop sawn lengthwise, the halves slid apart. A 1.4 mm stone sits on the open cut, box chain with a barrel clasp. Weight with the chain", ru: "Капля распилена вдоль, половины сдвинуты. На открытом срезе камень 1,4 мм, венецианская цепь с замком-бочонком. Вес с цепью" },
    closeUp: { en: "Look closer at the pendant", ru: "Рассмотреть кулон" },
  },
  {
    id: "cut-ring",
    client: "secant",
    name: { en: "Cut ring", ru: "Кольцо «Срез»" },
    pose: { rotation: ring("z") },
    gems: cutRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [27.7, 5.5, 27.7],
    weight: 16.3,
    note: { en: "A thick round ring, two parallel flat cuts, a large one with a 1.4 mm stone at its very end and a small one opposite, inner diameter 17 mm", ru: "Толстое круглое кольцо, два параллельных плоских среза: на большом у самого края камень 1,4 мм, напротив маленький, внутренний диаметр 17 мм" },
  },
  {
    id: "anchor-bracelet",
    client: "secant",
    name: { en: "Offset link bracelet", ru: "Браслет со сдвигом" },
    pose: { rotation: [0.5, -0.2, 0] },
    gems: anchorBracelet.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [66.0, 10.7, 66.0],
    weight: 40.8,
    note: { en: "Nineteen links, each cut across and shifted. The clasp is a larger link with a threaded sleeve and a 1.2 mm stone", ru: "Девятнадцать звеньев, каждое разрезано поперёк и сдвинуто. Замок это звено побольше с резьбовой муфтой и камнем 1,2 мм" },
  },
  {
    id: "slice-studs",
    client: "secant",
    name: { en: "Sliced ball studs", ru: "Пусеты-шары со срезом" },
    pose: { rotation: EARRINGS },
    gems: sliceStuds.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [26.2, 10.0, 17.5],
    weight: 7.4,
    note: { en: "A pair. The front half of the ball has slid aside, one 1.1 mm stone on the crescent it opened. Weight of both", ru: "Пара. Передняя половина шара съехала, на открывшемся полумесяце один камень 1,1 мм. Вес пары" },
  },
  {
    id: "step-signet",
    client: "secant",
    name: { en: "Small signet", ru: "Маленькая печатка" },
    pose: { rotation: ring("z", { back: true }) },
    gems: stepSignet.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [20.7, 9.2, 23.3],
    weight: 4.7,
    note: { en: "One shoulder is cut away: a slanted cut runs through the small round face, the band ends in a flat tip, so the ring stays open. One 1.15 mm stone, inner diameter 17 mm", ru: "Одно плечо вырезано: косой рез проходит через круглую площадку, шинка кончается ровным торцом, кольцо остаётся открытым. Один камень 1,15 мм, внутренний диаметр 17 мм" },
  },
  {
    id: "bolt-necklace",
    client: "secant",
    name: { en: "Bolt necklace", ru: "Колье-засов" },
    pose: { rotation: [0.1, -0.25, 0], detail: [-0.0, -32.6, 56.7, 12] },
    gems: boltNecklace.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [116.4, 85.1, 115.6],
    weight: 11.2,
    note: { en: "The clasp is at the front: a bar passes through a ring that is cut and shifted. One end of the chain pulls the ring, the other pulls the bar and locks it. A stone in each end of the bar. Weight with the chain", ru: "Замок спереди: стержень продевается в кольцо, разрезанное и сдвинутое. Один конец цепи тянет кольцо, другой стержень, и он запирается сам. В торцах стержня камни. Вес с цепью" },
    closeUp: { en: "Look closer at the clasp", ru: "Рассмотреть замок" },
  },
  {
    id: "shift-ring",
    client: "secant",
    name: { en: "Shift ring", ru: "Кольцо «Сдвиг»" },
    pose: { rotation: ring("z") },
    gems: shiftRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [27.1, 8.0, 27.1],
    weight: 15.0,
    note: { en: "A round ring cut once, the ends slid past each other, a 1.1 mm stone in each open end, inner diameter 17 mm", ru: "Круглое кольцо разрезано, концы разошлись вбок, в каждом открытом торце камень 1,1 мм, внутренний диаметр 17 мм" },
  },
  {
    id: "half-drops",
    client: "secant",
    name: { en: "Split disc earrings", ru: "Серьги «Полдиска»" },
    pose: { rotation: EARRINGS },
    gems: halfDrops.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [31.9, 17.5, 13.7],
    weight: 6.9,
    note: { en: "A pair. A domed disc sawn lengthwise, the halves slid along the cut, a 1.1 mm stone on the open bevel. Balanced to hang straight. Weight of both", ru: "Пара. Выпуклый диск распилен вдоль, половины съехали по резу, на открытом скосе камень 1,1 мм. Уравновешены, на ухе висят ровно. Вес пары" },
  },
  {
    id: "stack-ring",
    client: "secant",
    name: { en: "Slant ring", ru: "Кольцо «Косой рез»" },
    pose: { rotation: ring("z", { back: true, spin: -70 }) },
    gems: stackRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [23.8, 7.8, 23.4],
    weight: 10.9,
    note: { en: "A wide band sawn at an angle, the halves slid along the cut. One 1.2 mm stone on the ledge, inner diameter 17 mm", ru: "Широкий обод распилен наискось, половины съехали по резу. На уступе один камень 1,2 мм, внутренний диаметр 17 мм" },
  },
  {
    id: "lap-bangle",
    client: "secant",
    name: { en: "Click bangle", ru: "Браслет «Щелчок»" },
    pose: { rotation: [0.5, -0.3, 0] },
    gems: lapBangle.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [69.6, 6.6, 61.6],
    weight: 47.4,
    note: { en: "Hinged oval bangle, closes with one hand: a spring tongue clicks into the box, the button with a 2.1 mm stone releases it", ru: "Овальный браслет на шарнире, застёгивается одной рукой: пружинный язычок защёлкивается в коробочке, кнопка с камнем 2,1 мм его отпускает" },
  },
  {
    id: "shift-hoops",
    client: "secant",
    name: { en: "Shift hoops", ru: "Серьги «Сдвиг»" },
    pose: { rotation: EARRINGS },
    gems: shiftHoops.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [30.5, 17.0, 18.7],
    weight: 9.5,
    note: { en: "A pair. A round hoop in three parts, the middle one is shifted, a flat cut at the front with a 1.2 mm stone. The post is square to the back of the hoop. Weight of both", ru: "Пара. Круглое кольцо из трёх частей, средняя сдвинута, спереди плоский срез с камнем 1,2 мм. Штифт под прямым углом к торцу. Вес пары" },
  },
  {
    id: "sphere-ring",
    client: "secant",
    name: { en: "Cut sphere ring", ru: "Кольцо «Шар»" },
    pose: { rotation: ring("z", { back: true }) },
    gems: sphereRing.map((seat) => ({ seat })),
    hasEnamel: false,
    size: [21.9, 12.9, 30.1],
    weight: 14.5,
    note: { en: "A ball on a round band, with flat cuts of different sizes all around. One 1.5 mm stone sits on the side, right above the band, inner diameter 17 mm", ru: "Шар на круглом ободе, со всех сторон плоские срезы разного размера. Один камень 1,5 мм сбоку, над самым ободом, внутренний диаметр 17 мм" },
  },
];

/** Порядок карточек лежит в order.json: его выдаёт страница /jewelry/?edit. Чего в списке нет, становится в конец. Первое изделие открывается при входе. */
export const pieces: Piece[] = inOrder(order);

export function inOrder(ids: readonly string[]): Piece[] {
  const listed = [...new Set(ids)].flatMap((id) => catalog.find((p) => p.id === id) ?? []);
  return [...listed, ...catalog.filter((p) => !listed.includes(p))];
}

/** Группы миниатюр: вместе стоят только вещи одного приёма. Сложное впереди, простое в конце. */
const collections: { id: string; name: Text; pieces: string[] }[] = [
  { id: "openwork", name: { en: "Openwork", ru: "Ажур" }, pieces: ["openwork-pendant", "openwork-ring", "openwork-earring"] },
  { id: "cut", name: { en: "Cut", ru: "Срез" }, pieces: ["shift-hoops", "half-pendant", "cut-ring", "anchor-bracelet", "slice-studs", "step-signet", "bolt-necklace", "shift-ring", "half-drops", "stack-ring", "lap-bangle", "sphere-ring"] },
  { id: "merch", name: { en: "KCHN RAVE pendant", ru: "Подвеска KCHN RAVE" }, pieces: ["rave-pendant"] },
  { id: "gothic", name: { en: "Gothic", ru: "Готика" }, pieces: ["gothic-bracelet", "gothic-ring", "gothic-earring"] },
  { id: "skyline", name: { en: "Skyline", ru: "Город" }, pieces: ["skyline-ring", "plate-ring", "skyline-earrings"] },
  { id: "beam", name: { en: "Beam", ru: "Балка" }, pieces: ["beam-ring", "beam-cuff", "beam-earrings"] },
  { id: "necklaces", name: { en: "Stone necklaces", ru: "Колье с камнями" }, pieces: ["opal-necklace", "pink-necklace"] },
  { id: "pearls", name: { en: "Pearls in cups", ru: "Жемчуг в чашах" }, pieces: ["pearl-nest", "pearl-bar"] },
  { id: "rings", name: { en: "Single rings", ru: "Отдельные кольца" }, pieces: ["spider-eyes", "fang-crown", "hand-mill", "square-glass"] },
  { id: "sheet", name: { en: "Sheet and quartz", ru: "Лист и кварц" }, pieces: ["crystal-rings", "slab-earrings", "fold-pendant"] },
  { id: "copine", name: { en: "Copine Jewelry", ru: "Copine Jewelry" }, pieces: ["signet", "bonbon", "studs", "choker", "cuff-trio"] },
  { id: "singles", name: { en: "Single pieces", ru: "Отдельные вещи" }, pieces: [] },
];

const grouped = collections.flatMap((item) => item.pieces);

/** Порядок внутри группы из order.json. Чего нет ни в одной группе, стоит в последней. */
export const series: Series[] = collections.map(({ id, name, pieces: ids }) => ({
  id,
  name,
  pieces: pieces.filter((p) => (ids.length ? ids.includes(p.id) : !grouped.includes(p.id))),
}));

/** Что показывает просмотрщик: одна модель у обычного изделия, по модели на версию у остальных. */
export const modelsOf = ({ id, pose: { pair }, seats, gems, worn, versions }: Piece) =>
  versions?.map((v) => ({ id: `${id}-${v.id}`, seats, gems: v.gems, worn, pair })) ?? [{ id, seats, gems, worn, pair }];

/** Что листают стрелки после модели: сначала настоящие фото, потом рендеры из renders.json. */
export const shotsOf = ({ id, photos = [] }: Piece): Shot[] => [
  ...photos.map((src) => ({ src, kind: "photo" as const, width: 1086, height: 1448 })),
  ...((renders as Record<string, { src: string; width: number; height: number }[]>)[id] ?? []).map((shot) => ({ ...shot, kind: "render" as const })),
];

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
