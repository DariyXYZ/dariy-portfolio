import { useSyncExternalStore } from "react";

/** Страница всегда открывается чёрной, поэтому дневной режим живёт только до перезагрузки. */
let current = true;
const listeners = new Set<() => void>();

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

function setNight(next: boolean): void {
  current = next;
  listeners.forEach((notify) => notify());
}

/** Ночной режим. */
export function useNight(): [boolean, (night: boolean) => void] {
  return [useSyncExternalStore(subscribe, () => current, () => true), setNight];
}
