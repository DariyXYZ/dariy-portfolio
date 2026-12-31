export type FinishId = "silver" | "gold" | "black" | "wax" | "zebra";
export type EnamelColor = "burgundy" | "navy" | "brown" | "white" | "grey";
export type EnamelId = EnamelColor | "none";

export type Lang = "en" | "ru";
/** Одна надпись на двух языках страницы. */
export type Text = Record<Lang, string>;

/** rotation — углы Эйлера в радианах, fit — увеличение для съёмки, без него изделие вписано целиком при любом повороте, detail — сфера вокруг детали для плюса: [x, y, z, радиус], мм, near — какую часть кадра деталь занимает вблизи (обычно 0.6). pair — в файле одна серьга, показываем две: расстояние между ними в мм, mirror отражает вторую. */
/** center — точка изделия, вокруг которой оно вращается и которая стоит в середине экрана, мм. fit больше 1 — крупнее обычного: камера сама отходит, если край не помещается. */
export type PiecePose = { rotation: [number, number, number]; fit?: number; center?: [number, number, number]; detail?: [number, number, number, number]; near?: number; pair?: Pair };
export type Pair = { gap: number; mirror?: boolean };

export type ClientId = "copine" | "rave" | "hkl" | "moth" | "secant";

export type Client = {
  id: ClientId;
  name: string;
  /** Кем был заказчик: бренд, мерч, свой проект. */
  role?: Text;
  /** Что сделано, одной фразой. */
  work: Text;
  href?: string;
  linkLabel?: string;
};

/** tone — какая доля красного, зелёного и синего света проходит камень насквозь, от 0 до 1. Без tone камень белый, как бриллиант. */
export type SetStone = { seat: number[]; tone?: [number, number, number] };

/** Вариант изделия со своей моделью: public/jewelry/models/<изделие>-<версия>.glb. */
export type Version = { id: string; label: Text; gems?: SetStone[] };

export type Wear = boolean | "satin";

export type Piece = {
  /** Он же якорь миниатюры: #signet */
  id: string;
  client: ClientId;
  name: Text;
  pose: PiecePose;
  /** Россыпь одинаковых камней: центр рундиста и направление площадки, [x, y, z, nx, ny, nz]. */
  seats?: number[][];
  /** Разные камни: место как в seats, седьмое число — диаметр в мм, и свой цвет у каждого. */
  gems?: SetStone[];
  /** Версии одного изделия, переключаются кнопками. Первая открывается сразу, габарит и вес у всех близкие. */
  versions?: Version[];
  /** Металл вместо полировки: true — потёртый литой (на мелкой фактуре зеркало рябит), "satin" — плоский лист в тонкой штриховке. */
  worn?: Wear;
  hasEnamel: boolean;
  /** Габарит, мм. */
  size: number[];
  /** Вес в серебре 925 без камней, г. */
  weight: number;
  /** Вес приблизительный: сетка модели не замкнута. */
  approx?: boolean;
  note: Text;
  /** Плюс рядом с подвеской: камера подходит к ней, и вращение идёт вокруг неё. Подвеска — это pose.detail или части с эмалью. */
  closeUp?: Text;
  /** Фото готового изделия 3:4, листаются стрелками после 3D-модели. */
  photos?: string[];
};

/** Кадр после 3D-модели: фото готового изделия или рендер в сцене. Размер в пикселях. */
export type Shot = { src: string; kind: "photo" | "render"; width: number; height: number };

/** Группа миниатюр: вещи в одном стиле. */
export type Series = { id: string; name: Text; pieces: Piece[] };
