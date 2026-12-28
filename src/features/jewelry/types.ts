export type FinishId = "silver" | "gold" | "black" | "wax" | "zebra";
export type EnamelColor = "burgundy" | "navy" | "brown" | "white" | "grey";
export type EnamelId = EnamelColor | "none";

export type Lang = "en" | "ru";
/** Одна надпись на двух языках страницы. */
export type Text = Record<Lang, string>;

/** rotation — углы Эйлера в радианах, fit — масштаб: 1 вписывает изделие целиком. */
export type PiecePose = { rotation: [number, number, number]; fit: number };

export type ClientId = "copine" | "rave" | "hkl" | "moth";

export type Client = {
  id: ClientId;
  name: string;
  /** Кем был заказчик: бренд, мерч, свой проект, концепт. */
  role: Text;
  /** Что сделано, одной фразой. */
  work: Text;
  href?: string;
  linkLabel?: string;
};

/** tone — какая доля красного, зелёного и синего света проходит камень насквозь, от 0 до 1. Без tone камень белый, как бриллиант. */
export type SetStone = { seat: number[]; tone?: [number, number, number] };

/** Вариант изделия со своей моделью: public/jewelry/models/<изделие>-<версия>.glb. */
export type Version = { id: string; label: Text; gems?: SetStone[] };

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
  /** Матовый потёртый металл вместо полировки: на мелкой фактуре зеркало рябит. */
  worn?: boolean;
  /** Металл, в котором изделие показано, пока человек не выбрал свой. По умолчанию серебро. */
  finish?: FinishId;
  hasEnamel: boolean;
  /** Габарит, мм. */
  size: number[];
  /** Вес в серебре 925 без камней, г. */
  weight: number;
  /** Вес приблизительный: сетка модели не замкнута. */
  approx?: boolean;
  note: Text;
  /** Плюс рядом с подвеской: камера подходит к ней, и вращение идёт вокруг неё. Подвеска — это части с эмалью. */
  closeUp?: Text;
  /** Фото готового изделия 3:4, листаются стрелками после 3D-модели. */
  photos?: string[];
};
