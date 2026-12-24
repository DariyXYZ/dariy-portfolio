import { useSyncExternalStore } from "react";
import type { Lang } from "./types";

const CHANGE = "jewelry-lang";

function subscribe(notify: () => void): () => void {
  window.addEventListener(CHANGE, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener("popstate", notify);
  };
}

const read = (): Lang => (new URLSearchParams(location.search).get("lang") === "ru" ? "ru" : "en");

/** Язык живёт в адресе: /jewelry/ по-английски, /jewelry/?lang=ru по-русски. */
export function useLang(): [Lang, (lang: Lang) => void] {
  const lang = useSyncExternalStore<Lang>(subscribe, read, () => "en");
  const setLang = (next: Lang) => {
    const url = new URL(location.href);
    if (next === "ru") url.searchParams.set("lang", "ru");
    else url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
    window.dispatchEvent(new Event(CHANGE));
  };
  return [lang, setLang];
}
