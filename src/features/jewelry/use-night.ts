import { useSyncExternalStore } from "react";

const KEY = "jewelry-night";
/** Запасное значение, если браузер не даёт хранилище. */
let fallback = false;

function subscribe(notify: () => void): () => void {
  window.addEventListener(KEY, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(KEY, notify);
    window.removeEventListener("storage", notify);
  };
}

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return fallback;
  }
}

/** Ночной режим: выбор запоминает браузер, без выбора страница светлая. */
export function useNight(): [boolean, (night: boolean) => void] {
  const night = useSyncExternalStore(subscribe, read, () => false);
  const setNight = (next: boolean) => {
    fallback = next;
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
      /* Хранилище закрыто: режим живёт до перезагрузки. */
    }
    window.dispatchEvent(new Event(KEY));
  };
  return [night, setNight];
}
