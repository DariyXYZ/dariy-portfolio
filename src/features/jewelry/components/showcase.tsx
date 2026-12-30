"use client";

import { useEffect, useState } from "react";
import { copy, say } from "../copy";
import { series } from "../data";
import type { Lang } from "../types";
import { useWorkshop } from "../use-workshop";
import { SeriesStage, type Settings } from "./series-stage";
import styles from "./jewelry.module.css";

/** Прежние адреса изделий, которые уже могли кому-то отправить. */
const MOVED: Record<string, string> = { "ten-stones": "spider-eyes", pendant: "choker", "claw-drops": "half-drops", hkl: "gothic", rave: "rave-pendant" };

/** Якорь: #cut ведёт к серии, #signet открывает изделие в его серии. */
function fromHash(): { screen: string; piece?: string } | undefined {
  const raw = decodeURIComponent(location.hash.slice(1));
  const hash = raw.startsWith("cuff-") ? "cuff-trio" : (MOVED[raw] ?? raw);
  const home = series.find((s) => s.id === hash || s.pieces.some((p) => p.id === hash));
  return home && { screen: home.id, piece: home.id === hash ? undefined : hash };
}

/** Длинная лента серий: у каждой свой экран, движок и материал общие. */
export function Showcase({ lang, models }: { lang: Lang; models: Record<string, string> }) {
  const workshop = useWorkshop(models);
  const { engine, progress, opened } = workshop;
  const [active, setActive] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<Settings>({ finish: "silver", coated: true, enamel: "burgundy" });
  const { finish, coated, enamel } = settings;

  /* Показ начинается с первого изделия. Якорь изделия остался от прошлого просмотра, его убираем. Якорь серии это ссылка, по ней браузер открывает нужный экран. */
  useEffect(() => {
    if (fromHash()?.piece) {
      history.replaceState(history.state, "", location.pathname + location.search);
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    const onHash = () => {
      const link = fromHash();
      if (!link) return;
      if (link.piece) setActive((was) => ({ ...was, [link.screen]: link.piece! }));
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(link.screen)?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => engine?.shop.setFinish(finish), [engine, finish]);
  useEffect(() => engine?.shop.setEnamel(coated ? enamel : "none"), [engine, coated, enamel]);

  const select = (screen: string, id: string) => {
    setActive((was) => ({ ...was, [screen]: id }));
    setSettings((was) => ({ ...was, coated: true })); // каждое изделие сначала показываем с эмалью
    history.replaceState(history.state, "", "#" + id);
  };

  return (
    <>
      <div className={styles.loader} data-done={opened || undefined}>
        <div role="progressbar" aria-label={say(copy.loadingAll, lang)} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ transform: `scaleX(${Math.max(progress, 0.03)})` }} />
        </div>
      </div>
      {series.map((item, i) => (
        <SeriesStage
          key={item.id}
          series={item}
          first={i === 0}
          activeId={active[item.id] ?? item.pieces[0].id}
          onSelect={(id) => select(item.id, id)}
          settings={settings}
          onSettings={(change) => setSettings((was) => ({ ...was, ...change }))}
          workshop={workshop}
          lang={lang}
          models={models}
        />
      ))}
    </>
  );
}
