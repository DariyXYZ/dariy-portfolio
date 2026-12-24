export type FinishId = "silver" | "gold" | "black" | "wax" | "zebra";
export type EnamelColor = "burgundy" | "navy" | "brown" | "white" | "grey";
export type EnamelId = EnamelColor | "none";
export type StoneId = "clear" | "garnet" | "peridot";

/** rotation — углы Эйлера в радианах, fit — масштаб: 1 вписывает изделие целиком. */
export type PiecePose = { rotation: [number, number, number]; fit: number };

export type ClientId = "copine" | "rave" | "hkl" | "moth";

export type Client = {
  id: ClientId;
  name: string;
  /** Кем был заказчик: бренд, мерч, свой проект, концепт. */
  role: string;
  /** Что сделано, одной фразой. */
  work: string;
  href?: string;
  linkLabel?: string;
};

export type Piece = {
  /** Он же якорь ссылки: /jewelry/#signet */
  id: string;
  client: ClientId;
  name: string;
  model: string;
  pose: PiecePose;
  hasStone: boolean;
  /** Россыпь одинаковых камней: центр рундиста и направление площадки, [x, y, z, nx, ny, nz]. */
  seats?: number[][];
  hasEnamel: boolean;
  size?: string;
  weight?: string;
  note: string;
};
