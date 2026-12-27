import { useSyncExternalStore } from "react";
import { pieces } from "./data";
import type { Piece } from "./types";

let mixed: Piece[] | null = null;

/** Из многих случайных порядков берём тот, где рядом меньше всего изделий одного заказчика. */
function mix(): Piece[] {
  let best = pieces;
  let least = Infinity;
  for (let attempt = 0; attempt < 300 && least > 0; attempt++) {
    const order = [...pieces];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const pairs = order.filter((p, i) => i > 0 && p.client === order[i - 1].client).length;
    if (pairs < least) {
      best = order;
      least = pairs;
    }
  }
  return best;
}

const subscribe = () => () => undefined;

/** Порядок изделий случайный при каждом заходе. В готовом HTML его ещё нет: там порядок из data.ts. */
export function useOrder(): Piece[] {
  return useSyncExternalStore(subscribe, () => (mixed ??= mix()), () => pieces);
}
