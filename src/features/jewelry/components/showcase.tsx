"use client";

import { useEffect, useState } from "react";
import { copy, say } from "../copy";
import { pieces, series } from "../data";
import type { Lang } from "../types";
import { useWorkshop } from "../use-workshop";
import { Stage, type Settings } from "./stage";
import styles from "./jewelry.module.css";

/** Прежние адреса изделий, которые уже могли кому-то отправить. */
const MOVED: Record<string, string> = { "ten-stones": "spider-eyes", pendant: "choker", "claw-drops": "half-drops", hkl: "gothic", rave: "rave-pendant" };

/** Якорь: #signet открывает изделие, #cut первое изделие группы. */
function fromHash(): { id: string; group: boolean } | undefined {
  const raw = decodeURIComponent(location.hash.slice(1));
  const hash = raw.startsWith("cuff-") ? "cuff-trio" : (MOVED[raw] ?? raw);
  const group = series.find((s) => s.id === hash);
  if (group) return { id: group.pieces[0].id, group: true };
  return pieces.some((p) => p.id === hash) ? { id: hash, group: false } : undefined;
}

/** Один экран на все изделия: миниатюры переключают модель в центре. */
export function Showcase({ lang, night, models }: { lang: Lang; night: boolean; models: Record<string, string> }) {
  const workshop = useWorkshop(models, night);
  const { engine, progress, opened } = workshop;
  const [activeId, setActiveId] = useState(pieces[0].id);
  const [settings, setSettings] = useState<Settings>({ finish: "silver", coated: true, enamel: "burgundy" });
  const { finish, coated, enamel } = settings;

  useEffect(() => {
    const follow = () => {
      const link = fromHash();
      if (link) setActiveId(link.id);
    };
    /* Показ начинается с первого изделия: якорь изделия остался от прошлого просмотра, его убираем. Якорь группы это ссылка. */
    if (fromHash()?.group) follow();
    else if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);

  useEffect(() => engine?.shop.setNight(night), [engine, night]);
  useEffect(() => engine?.shop.setFinish(finish), [engine, finish]);
  useEffect(() => engine?.shop.setEnamel(coated ? enamel : "none"), [engine, coated, enamel]);

  const select = (id: string) => {
    setActiveId(id);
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
      <Stage
        activeId={activeId}
        onSelect={select}
        settings={settings}
        onSettings={(change) => setSettings((was) => ({ ...was, ...change }))}
        workshop={workshop}
        lang={lang}
        night={night}
        models={models}
      />
    </>
  );
}
