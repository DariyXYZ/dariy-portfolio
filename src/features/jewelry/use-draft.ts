import { useSyncExternalStore } from "react";
import { inOrder, pieces } from "./data";
import type { Piece } from "./types";

const STORE = "jewelry-order";
const listeners = new Set<() => void>();

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

const isEdit = () => new URLSearchParams(location.search).has("edit");
const never = () => () => undefined;

/** Режим перестановки карточек: /jewelry/?edit. Ссылок на него на странице нет. */
export const useEdit = (): boolean => useSyncExternalStore(never, isEdit, () => false);

function read(): string {
  try {
    return localStorage.getItem(STORE) ?? "";
  } catch {
    return "";
  }
}

/** Черновик порядка хранится только в этом браузере, посетители видят order.json. */
export function useDraft(): [draft: Piece[], save: (ids: string[] | null) => void] {
  const saved = useSyncExternalStore(subscribe, read, () => "");
  const save = (ids: string[] | null) => {
    if (ids) localStorage.setItem(STORE, ids.join());
    else localStorage.removeItem(STORE);
    listeners.forEach((notify) => notify());
  };
  return [saved ? inOrder(saved.split(",")) : pieces, save];
}
