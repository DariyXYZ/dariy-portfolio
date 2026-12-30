"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { JewelryViewer } from "../engine/viewer";
import { clients, enamels, finishes, modelsOf } from "../data";
import { copy, pieceSize, pieceWeight, say } from "../copy";
import type { EnamelColor, FinishId, Lang, Series, Text } from "../types";
import type { useWorkshop } from "../use-workshop";
import styles from "./jewelry.module.css";

const coating: { id: "off" | "on"; label: Text }[] = [
  { id: "off", label: copy.coatingOff },
  { id: "on", label: copy.coatingOn },
];

/** Материал общий для всей страницы. */
export type Settings = { finish: FinishId; coated: boolean; enamel: EnamelColor };

type Props = {
  series: Series;
  /** Первый экран: с него начинается загрузка и на нём рассвет. */
  first: boolean;
  activeId: string;
  onSelect: (id: string) => void;
  settings: Settings;
  onSettings: (change: Partial<Settings>) => void;
  workshop: ReturnType<typeof useWorkshop>;
  lang: Lang;
  models: Record<string, string>;
};

/** Экран серии: слева название и миниатюры, в центре изделие, справа данные и материал. */
export function SeriesStage({ series, first, activeId, onSelect, settings, onSettings, workshop, lang, models }: Props) {
  const { engine, failed: broken, warm, opened, start, open } = workshop;
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const viewer = useRef<JewelryViewer | null>(null);
  const [view, setView] = useState({ id: "", at: 0 }); // 0 — модель, дальше фото
  const [closeId, setCloseId] = useState<string | null>(null); // к детали какого изделия подошла камера
  const [versionId, setVersionId] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [missed, setMissed] = useState<string | null>(null); // это изделие не загрузилось
  const [attempt, setAttempt] = useState(0);
  const { finish, coated, enamel } = settings;
  const piece = series.pieces.find((p) => p.id === activeId) ?? series.pieces[0];
  const client = clients.find((c) => c.id === piece.client);
  const versions = piece.versions ?? [];
  const version = Math.max(0, versions.findIndex((v) => v.id === versionId));
  const modelId = modelsOf(piece)[version].id;
  const shownPiece = useRef(""); // между версиями одного изделия поворот сохраняем
  const photos = piece.photos ?? [];
  const close = closeId === piece.id;
  const at = view.id === piece.id ? view.at : 0; // у нового изделия сначала модель
  const ready = engine !== null && (first || warm);

  useEffect(() => {
    if (!engine || !canvas.current) return;
    const screen = new engine.Viewer(canvas.current, engine.shop);
    viewer.current = screen;
    if (first && process.env.NODE_ENV === "development") Object.assign(window, { jewelryViewer: screen });
    return () => {
      screen.dispose();
      viewer.current = null;
      shownPiece.current = "";
      setShown(null);
    };
  }, [engine, first]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const { seats, gems, worn } = modelsOf(piece)[version];
    viewer.current
      ?.setPiece(models[modelId], piece.pose, seats, gems, worn, shownPiece.current === piece.id)
      .then(() => {
        if (cancelled) return;
        shownPiece.current = piece.id;
        setShown(modelId);
        setMissed(null);
        if (first) start();
      })
      .catch(() => {
        if (cancelled) return;
        setMissed(modelId);
        if (!first) return;
        start();
        open();
      });
    return () => {
      cancelled = true;
    };
  }, [ready, engine, first, start, open, models, piece, version, modelId, attempt]);

  useEffect(() => {
    if (first && opened) viewer.current?.appear();
  }, [first, opened]);
  useEffect(() => viewer.current?.setCloseUp(close), [engine, close, shown]);

  /* На телефоне миниатюры едут вбок: выбранную держим в кадре. */
  useEffect(() => {
    const list = strip.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    const shift = button.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + shift - (list.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [activeId]);

  const retry = (model: string) => {
    if (missed !== model) return;
    setMissed(null);
    setAttempt(attempt + 1);
  };

  const selectVersion = (id: string) => {
    setView({ id: piece.id, at: 0 });
    setVersionId(id);
    retry(`${piece.id}-${id}`);
  };

  const select = (id: string) => {
    setView({ id, at: 0 });
    setCloseId(null);
    onSelect(id);
    retry(id === piece.id ? modelId : id);
  };

  const flip = (step: number) => {
    const count = photos.length + 1;
    setView({ id: piece.id, at: (at + step + count) % count });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") setCloseId(null);
    const step = 0.2;
    const turn: Record<string, [number, number]> = {
      ArrowLeft: [0, -step],
      ArrowRight: [0, step],
      ArrowUp: [-step, 0],
      ArrowDown: [step, 0],
    };
    if (!turn[e.key]) return;
    e.preventDefault();
    viewer.current?.nudge(...turn[e.key]);
  };

  /* В воске и на проверке поверхности изделие показано до закрепки и эмали: их ряды бледнеют, но остаются на месте. */
  const model = at === 0;
  const cast = model && finish !== "wax" && finish !== "zebra";
  const failed = broken || missed === modelId;
  const busy = !failed && shown !== modelId;
  const rows = 1 + (versions.length > 0 ? 1 : 0) + (piece.hasEnamel ? 2 : 0); // сколько рядов настроек: на телефоне от этого зависит место под модель
  const owner = clients.find((c) => c.id === series.client);
  const specs = [
    [copy.size, pieceSize(piece, lang)],
    [copy.weight, pieceWeight(piece, lang)],
    ...(owner || !client ? [] : [[copy.client, client.name] as const]),
    [copy.model, say(piece.note, lang)],
  ] as const;

  return (
    <section id={series.id} className={styles.stage} aria-labelledby={`${series.id}-title`} style={{ "--rows": rows } as CSSProperties}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        data-shown={shown ?? undefined}
        data-busy={busy || failed || undefined}
        data-hidden={!model || undefined}
        aria-busy={busy}
        tabIndex={0}
        role="img"
        aria-label={`${say(piece.name, lang)}: ${say(copy.turn, lang)}`}
        onKeyDown={onKeyDown}
      />
      <p className={styles.status} role="status" data-busy={busy || undefined}>
        {!model ? "" : failed ? say(broken ? copy.failed : copy.missed, lang) : busy ? say(copy.loading, lang) : ""}
      </p>

      {piece.closeUp && !busy && !failed && (
        <button
          ref={(node) => viewer.current?.setMarker(node)}
          type="button"
          className={styles.plus}
          aria-label={say(close ? copy.wholePiece : piece.closeUp, lang)}
          onClick={() => setCloseId(close ? null : piece.id)}
        >
          <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" aria-hidden="true">
            <path d={close ? "M0 4.5h9" : "M0 4.5h9M4.5 0v9"} />
          </svg>
        </button>
      )}

      {photos.length > 0 && (
        <>
          {photos.map((src, i) => (
            <Image
              key={src}
              className={styles.photo}
              data-on={at === i + 1 || undefined}
              src={src}
              alt={at === i + 1 ? `${say(piece.name, lang)}, ${say(copy.photo, lang)} ${i + 1}` : ""}
              width={1086}
              height={1448}
              loading="eager"
              draggable={false}
            />
          ))}
          <button type="button" className={styles.arrow} data-side="left" aria-label={say(copy.previous, lang)} onClick={() => flip(-1)}>
            <Chevron />
          </button>
          <button type="button" className={styles.arrow} data-side="right" aria-label={say(copy.next, lang)} onClick={() => flip(1)}>
            <Chevron />
          </button>
        </>
      )}

      <div className={styles.side}>
        <div className={styles.title}>
          <h2 id={`${series.id}-title`}>{say(series.name, lang)}</h2>
          <p>{owner ? `${owner.name}, ${say(owner.role, lang).toLowerCase()}` : say(copy.mixed, lang)}</p>
        </div>
        <div ref={strip} className={styles.strip}>
          {series.pieces.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={say(item.name, lang)}
              title={say(item.name, lang)}
              aria-pressed={item.id === piece.id}
              onClick={() => select(item.id)}
            >
              <Image src={`/jewelry/thumbs/${item.id}.webp`} alt="" width={480} height={480} draggable={false} />
            </button>
          ))}
        </div>
      </div>

      <div className={styles.specs}>
        <h3>{say(piece.name, lang)}</h3>
        <dl>
          {specs.map(([term, value]) => (
            <div key={term.en}>
              <dt>{say(term, lang)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={styles.controls}>
        {versions.length > 0 && (
          <Options lang={lang} label={copy.texture} options={versions} value={versions[version].id} onSelect={selectVersion} />
        )}
        {piece.hasEnamel && (
          <>
            <Options
              lang={lang}
              label={copy.enamel}
              options={coating}
              value={coated ? "on" : "off"}
              disabled={!cast}
              onSelect={(id) => onSettings({ coated: id === "on" })}
            />
            <Options lang={lang} label={copy.color} options={enamels} value={enamel} disabled={!cast || !coated} onSelect={(id) => onSettings({ enamel: id })} />
          </>
        )}
        <Options lang={lang} label={copy.material} options={finishes} value={finish} disabled={!model} onSelect={(id) => onSettings({ finish: id })} />
      </div>
    </section>
  );
}

function Chevron() {
  return (
    <svg width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M1 1l6 6-6 6" />
    </svg>
  );
}

type OptionsProps<T extends string> = {
  lang: Lang;
  label: Text;
  options: { id: T; label: Text }[];
  value: T;
  disabled?: boolean;
  onSelect: (id: T) => void;
};

function Options<T extends string>({ lang, label, options, value, disabled = false, onSelect }: OptionsProps<T>) {
  return (
    <div role="group" aria-label={say(label, lang)} data-off={disabled || undefined}>
      <span aria-hidden="true">{say(label, lang)}</span>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          disabled={disabled}
          onClick={() => onSelect(option.id)}
        >
          {say(option.label, lang)}
        </button>
      ))}
    </div>
  );
}
