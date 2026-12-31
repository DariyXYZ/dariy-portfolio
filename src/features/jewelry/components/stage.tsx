"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { JewelryViewer } from "../engine/viewer";
import { clients, enamels, finishes, modelsOf, pieceModels, pieces, series, shotsOf } from "../data";
import { copy, pieceSize, pieceWeight, say } from "../copy";
import type { EnamelColor, FinishId, Lang, Text } from "../types";
import type { useWorkshop } from "../use-workshop";
import styles from "./jewelry.module.css";

const coating: { id: "off" | "on"; label: Text }[] = [
  { id: "off", label: copy.coatingOff },
  { id: "on", label: copy.coatingOn },
];

const PAGE = 6; // столько миниатюр в столбце, остальные на P2, P3

/** Материал общий для всей страницы. */
export type Settings = { finish: FinishId; coated: boolean; enamel: EnamelColor };

type Props = {
  activeId: string;
  onSelect: (id: string) => void;
  settings: Settings;
  onSettings: (change: Partial<Settings>) => void;
  workshop: ReturnType<typeof useWorkshop>;
  lang: Lang;
  night: boolean;
  models: Record<string, string>;
};

/** Главный экран: слева названия коллекций и миниатюры открытой (на телефоне одна линия миниатюр), в центре выбранная модель, справа данные и материал. */
export function Stage({ activeId, onSelect, settings, onSettings, workshop, lang, night, models }: Props) {
  const { engine, failed: broken, opened, start, open } = workshop;
  const canvas = useRef<HTMLCanvasElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const viewer = useRef<JewelryViewer | null>(null);
  const browsing = useRef<number | undefined>(undefined);
  const pointer = useRef({ x: Infinity, y: 0 }); // где курсор был на названиях в прошлый раз
  const [browsed, setBrowsed] = useState<{ piece: string; group: string; page?: number }>({ piece: "", group: "" }); // коллекция под курсором; новое изделие открывает свою
  const [view, setView] = useState({ id: "", at: 0 }); // 0 — модель, дальше фото и рендеры
  const [closeId, setCloseId] = useState<string | null>(null); // к детали какого изделия подошла камера
  const [versionId, setVersionId] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [missed, setMissed] = useState<string | null>(null); // это изделие не загрузилось
  const [attempt, setAttempt] = useState(0);
  const { finish, coated, enamel } = settings;
  const piece = pieces.find((p) => p.id === activeId) ?? pieces[0];
  const own = browsed.piece !== piece.id;
  const openGroup = own ? series.find((group) => group.pieces.includes(piece))?.id : browsed.group;
  const openPieces = series.find((group) => group.id === openGroup)?.pieces ?? [];
  const openPage = (own ? undefined : browsed.page) ?? Math.max(0, Math.floor(openPieces.indexOf(piece) / PAGE)); // сначала страница, где лежит выбранное изделие
  const client = clients.find((c) => c.id === piece.client);
  const versions = piece.versions ?? [];
  const version = Math.max(0, versions.findIndex((v) => v.id === versionId));
  const modelId = modelsOf(piece)[version].id;
  const shownPiece = useRef(""); // между версиями одного изделия поворот сохраняем
  const shots = shotsOf(piece);
  const close = closeId === piece.id;
  const at = view.id === piece.id ? view.at : 0; // у нового изделия сначала модель

  useEffect(() => {
    if (!engine || !canvas.current) return;
    const screen = new engine.Viewer(canvas.current, engine.shop);
    viewer.current = screen;
    if (process.env.NODE_ENV === "development") Object.assign(window, { jewelryViewer: screen, jewelryModels: pieceModels, jewelryPieces: pieces });
    return () => {
      screen.dispose();
      viewer.current = null;
      shownPiece.current = "";
      setShown(null);
    };
  }, [engine]);

  useEffect(() => {
    if (!engine) return;
    let cancelled = false;
    const { seats, gems, worn } = modelsOf(piece)[version];
    viewer.current
      ?.setPiece(models[modelId], piece.pose, seats, gems, worn, shownPiece.current === piece.id)
      .then(() => {
        if (cancelled) return;
        shownPiece.current = piece.id;
        setShown(modelId);
        setMissed(null);
        start();
      })
      .catch(() => {
        if (cancelled) return;
        setMissed(modelId);
        start();
        open();
      });
    return () => {
      cancelled = true;
    };
  }, [engine, start, open, models, piece, version, modelId, attempt]);

  useEffect(() => {
    if (opened) viewer.current?.appear();
  }, [opened]);
  useEffect(() => viewer.current?.setCloseUp(close), [engine, close, shown]);

  /* Список едет вбок на телефоне и вниз на низком экране: выбранную миниатюру держим в кадре. */
  useEffect(() => {
    const list = strip.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button) return;
    const box = list.getBoundingClientRect();
    const own = button.getBoundingClientRect();
    list.scrollBy({
      left: own.left + own.width / 2 - box.left - box.width / 2,
      top: own.top + own.height / 2 - box.top - box.height / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [activeId]);

  useEffect(() => () => window.clearTimeout(browsing.current), []);

  const browse = (group: string, page?: number) => {
    window.clearTimeout(browsing.current);
    if (group !== openGroup || (page !== undefined && page !== openPage)) setBrowsed({ piece: piece.id, group, page });
  };
  /* Курсор идёт вправо, к миниатюрам, и задевает соседние названия и номера страниц: их открываем, только если он там задержался. */
  const onName = (e: PointerEvent, group: string, page?: number) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(browsing.current);
    const dx = e.clientX - pointer.current.x;
    if (dx > 1 && dx > Math.abs(e.clientY - pointer.current.y) * 0.35) browsing.current = window.setTimeout(() => browse(group, page), 160);
    else browse(group, page);
  };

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
    const count = shots.length + 1;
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
  const specs = [
    [copy.size, pieceSize(piece, lang)],
    [copy.weight, pieceWeight(piece, lang)],
    ...(client ? [[client.role ? copy.client : copy.brand, client.role ? `${client.name}, ${say(client.role, lang).toLowerCase()}` : client.name] as const] : []),
    [copy.model, say(piece.note, lang)],
  ] as const;

  return (
    <section className={styles.stage} aria-label={say(copy.pieces, lang)} style={{ "--rows": rows } as CSSProperties}>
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

      {shots.length > 0 && (
        <>
          {shots.map(({ src, kind, width, height }, i) => (
            <Image
              key={src}
              className={styles.photo}
              data-on={at === i + 1 || undefined}
              src={src}
              alt={at === i + 1 ? `${say(piece.name, lang)}, ${say(copy[kind], lang)} ${i + 1}` : ""}
              width={width}
              height={height}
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

      <div
        className={styles.names}
        role="group"
        aria-label={say(copy.collections, lang)}
        onPointerMove={(e) => (pointer.current = { x: e.clientX, y: e.clientY })}
        onPointerLeave={() => {
          window.clearTimeout(browsing.current);
          pointer.current = { x: Infinity, y: 0 };
        }}
      >
        {series.map((group) => (
          <div key={group.id} onPointerEnter={(e) => onName(e, group.id)}>
            <button type="button" aria-pressed={group.id === openGroup} onFocus={() => browse(group.id)} onClick={() => browse(group.id)}>
              {say(group.name, lang)}
            </button>
            {group.pieces.length > PAGE && (
              <div className={styles.pages} role="group" aria-label={say(copy.page, lang)}>
                {inPages(group.pieces).map((_, page) => (
                  <button
                    key={page}
                    type="button"
                    aria-label={`${say(copy.page, lang)} ${page + 1}`}
                    aria-pressed={group.id === openGroup && page === openPage}
                    onPointerEnter={(e) => onName(e, group.id, page)}
                    onClick={() => browse(group.id, page)}
                  >
                    P{page + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div ref={strip} className={styles.strip}>
        {series.map((group) => (
          <div key={group.id} role="group" aria-label={say(group.name, lang)}>
            {inPages(group.pieces).map((items, page) => (
              <div key={page} data-open={(group.id === openGroup && page === openPage) || undefined} style={{ "--n": Math.min(PAGE, group.pieces.length) } as CSSProperties}>
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={say(item.name, lang)}
                    title={say(item.name, lang)}
                    aria-pressed={item.id === piece.id}
                    onClick={() => select(item.id)}
                  >
                    {/* Оба набора лежат в странице сразу, поэтому при смене дня и ночи ничего не догружается. */}
                    {(["night", "day"] as const).map((light) => (
                      <Image
                        key={light}
                        data-on={(light === "night") === night || undefined}
                        src={`/jewelry/thumbs-small/${light}/${item.id}.webp`}
                        alt=""
                        width={192}
                        height={192}
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        draggable={false}
                      />
                    ))}
                  </button>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className={styles.specs}>
        <h2>{say(piece.name, lang)}</h2>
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

function inPages<T>(items: T[]) {
  return Array.from({ length: Math.ceil(items.length / PAGE) }, (_, page) => items.slice(page * PAGE, (page + 1) * PAGE));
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
