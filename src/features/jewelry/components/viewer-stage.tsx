"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { JewelryViewer } from "../engine/viewer";
import { enamels, finishes, modelsOf, pieceModels, pieces } from "../data";
import { copy, pieceSize, pieceWeight, say } from "../copy";
import type { EnamelColor, FinishId, Lang, Piece, Text } from "../types";
import styles from "./jewelry.module.css";

const coating: { id: "off" | "on"; label: Text }[] = [
  { id: "off", label: copy.coatingOff },
  { id: "on", label: copy.coatingOn },
];

/** Ссылка внутри страницы: #signet открывает изделие, #copine — первое изделие заказчика. */
function pieceFromHash(): string | undefined {
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash.startsWith("cuff-")) return "cuff-trio"; // прежние ссылки на отдельные каффы
  if (hash === "ten-stones") return "spider-eyes"; // прежнее имя печатки
  if (hash === "pendant") return "choker"; // и на отдельный кулон
  return pieces.find((p) => p.id === hash || p.client === hash)?.id;
}

export function ViewerStage({ lang, models, order }: { lang: Lang; order: Piece[]; models: Record<string, string> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRef<HTMLDivElement>(null);
  const viewer = useRef<JewelryViewer | null>(null);
  const [activeId, setActiveId] = useState(pieces[0].id);
  const [view, setView] = useState({ id: "", at: 0 }); // 0 — модель, дальше фото
  const [closeId, setCloseId] = useState<string | null>(null); // к детали какого изделия подошла камера
  const [picked, setPicked] = useState<FinishId | null>(null); // пока человек не выбрал металл, у изделия свой
  const [coated, setCoated] = useState(true);
  const [enamel, setEnamel] = useState<EnamelColor>("burgundy");
  const [versionId, setVersionId] = useState("");
  const [engine, setEngine] = useState<"loading" | "ready" | "failed">("loading");
  const [shown, setShown] = useState<string | null>(null);
  const [missed, setMissed] = useState<string | null>(null); // это изделие не загрузилось
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState(0); // доля загруженных изделий для полосы при входе
  const [epoch, setEpoch] = useState(0); // новый холст, если видеокарта сбросила старый
  const piece = pieces.find((p) => p.id === activeId) ?? pieces[0];
  const finish = picked ?? piece.finish ?? "silver";
  const versions = piece.versions ?? [];
  const version = Math.max(0, versions.findIndex((v) => v.id === versionId));
  const modelId = modelsOf(piece)[version].id;
  const shownPiece = useRef(""); // между версиями одного изделия поворот сохраняем
  const photos = piece.photos ?? [];
  const close = closeId === piece.id;
  const at = view.id === piece.id ? view.at : 0; // у нового изделия сначала модель

  /* Показ всегда начинается с первого изделия. Якорь прошлого просмотра убираем, чтобы адрес не расходился с экраном. */
  useEffect(() => {
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
  }, []);

  useEffect(() => {
    let cancelled = false;
    import("../engine/viewer")
      .then(({ JewelryViewer }) => {
        if (cancelled || !canvas.current) return;
        viewer.current = new JewelryViewer(canvas.current, () => {
          setShown(null);
          setEngine(epoch < 3 ? "loading" : "failed");
          if (epoch < 3) setEpoch(epoch + 1);
        });
        if (process.env.NODE_ENV === "development") Object.assign(window, { jewelryViewer: viewer.current });
        setEngine("ready");
      })
      .catch(() => !cancelled && setEngine("failed"));

    const onHash = () => {
      const linked = pieceFromHash();
      if (!linked) return;
      setActiveId(linked);
      setCloseId(null);
      setCoated(true);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    };
    /* Ссылка на уже открытое изделие адрес не меняет, но к просмотру поднять всё равно должна. */
    const onLink = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (link && link.hash === location.hash) onHash();
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("click", onLink);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onLink);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [epoch]);

  useEffect(() => {
    if (engine !== "ready") return;
    let cancelled = false;
    const { seats, gems, worn, own } = modelsOf(piece)[version];
    viewer.current
      ?.setPiece(models[modelId], piece.pose, seats, gems, worn, own, shownPiece.current === piece.id)
      .then(() => {
        if (cancelled) return;
        shownPiece.current = piece.id;
        setShown(modelId);
        setMissed(null);
      })
      .catch(() => !cancelled && setMissed(modelId));
    return () => {
      cancelled = true;
    };
  }, [engine, models, piece, version, modelId, attempt]);

  /* Первое изделие готово: под полосой грузим остальные, если человек не просил беречь трафик. */
  const warm = shown !== null;
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!warm) return;
    const all = connection?.saveData ? [] : pieceModels.map(({ id, seats, gems, worn, own }) => ({ url: models[id], seats, stones: gems, worn, own }));
    const grow = (part: number) => setProgress((was) => Math.max(was, part));
    void viewer.current?.preload(all, grow).finally(() => grow(1));
  }, [warm, models, epoch]);

  /* Слишком медленная сеть: через 25 секунд показываем то, что есть. */
  useEffect(() => {
    const timer = setTimeout(() => setProgress(1), 25_000);
    return () => clearTimeout(timer);
  }, []);
  const opened = progress === 1 || engine === "failed" || missed !== null;
  useEffect(() => {
    if (opened) viewer.current?.appear();
  }, [opened]);

  useEffect(() => viewer.current?.setFinish(picked), [engine, picked]);
  useEffect(() => viewer.current?.setEnamel(coated ? enamel : "none"), [engine, coated, enamel]);
  useEffect(() => viewer.current?.setCloseUp(close), [engine, close, shown]);

  /* На телефоне список едет вбок: выбранное изделие держим в кадре. */
  useEffect(() => {
    const list = index.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    const shift = button.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + shift - (list.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [activeId, lang, order]);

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

  /* Каждое изделие сначала показываем с эмалью. */
  const select = (id: string) => {
    setView({ id, at: 0 });
    setCloseId(null);
    setActiveId(id);
    setCoated(true);
    retry(id === piece.id ? modelId : id);
    history.replaceState(history.state, "", "#" + id);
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
  const failed = engine === "failed" || missed === modelId;
  const busy = !failed && shown !== modelId;
  const rows = 1 + (versions.length > 0 ? 1 : 0) + (piece.hasEnamel ? 2 : 0); // сколько рядов настроек: на телефоне от этого зависит место под модель
  const specs = [
    [copy.size, pieceSize(piece, lang)],
    [copy.weight, pieceWeight(piece, lang)],
    [copy.model, say(piece.note, lang)],
  ] as const;

  return (
    <div className={styles.stage} style={{ "--rows": rows } as CSSProperties}>
      <div className={styles.loader} data-done={opened || undefined}>
        <div role="progressbar" aria-label={say(copy.loadingAll, lang)} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ transform: `scaleX(${Math.max(progress, 0.03)})` }} />
        </div>
      </div>
      <canvas
        key={epoch}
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
        {!model ? "" : failed ? say(engine === "failed" ? copy.failed : copy.missed, lang) : busy ? say(copy.loading, lang) : ""}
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

      {/* До перемешивания список скрыт, чтобы строки не прыгали. */}
      <div ref={index} className={styles.index} data-wait={order === pieces || undefined}>
        {order.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === piece.id} onClick={() => select(item.id)}>
            {say(item.name, lang)}
          </button>
        ))}
      </div>

      <dl className={styles.specs}>
        {specs.map(([term, value]) => (
          <div key={term.en}>
            <dt>{say(term, lang)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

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
              onSelect={(id) => setCoated(id === "on")}
            />
            <Options lang={lang} label={copy.color} options={enamels} value={enamel} disabled={!cast || !coated} onSelect={setEnamel} />
          </>
        )}
        <Options lang={lang} label={copy.material} options={finishes} value={finish} disabled={!model} onSelect={setPicked} />
      </div>
    </div>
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
