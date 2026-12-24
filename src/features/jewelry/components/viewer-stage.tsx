"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { JewelryViewer } from "../engine/viewer";
import { clients, enamels, finishes, pieces, stones } from "../data";
import { copy, pieceSize, pieceWeight, say } from "../copy";
import type { Lang, Look, Text } from "../types";
import styles from "./jewelry.module.css";

const groups = clients
  .map((client) => ({ client, items: pieces.filter((p) => p.client === client.id) }))
  .filter((g) => g.items.length > 0);

const plain: Look = { finish: "silver", enamel: "burgundy", stone: "clear" };

const coating: { id: "off" | "on"; label: Text }[] = [
  { id: "off", label: copy.coatingOff },
  { id: "on", label: copy.coatingOn },
];

/** #signet открывает изделие, #copine — первое изделие заказчика. */
function pieceFromHash(): string | undefined {
  const hash = decodeURIComponent(location.hash.slice(1));
  return pieces.find((p) => p.id === hash || p.client === hash)?.id;
}

export function ViewerStage({ lang, models }: { lang: Lang; models: Record<string, string> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRef<HTMLDivElement>(null);
  const viewer = useRef<JewelryViewer | null>(null);
  const [activeId, setActiveId] = useState(pieces[0].id);
  const [coated, setCoated] = useState(true);
  const [picked, setPicked] = useState<Partial<Look>>({});
  const [engine, setEngine] = useState<"loading" | "ready" | "failed">("loading");
  const [shown, setShown] = useState<string | null>(null);
  const piece = pieces.find((p) => p.id === activeId) ?? pieces[0];
  /* Выбор человека важнее вида, заданного изделию. */
  const { finish, enamel, stone }: Look = { ...plain, ...piece.look, ...picked };

  useEffect(() => {
    let cancelled = false;
    import("../engine/viewer")
      .then(({ JewelryViewer }) => {
        if (cancelled || !canvas.current) return;
        viewer.current = new JewelryViewer(canvas.current);
        if (process.env.NODE_ENV === "development") Object.assign(window, { jewelryViewer: viewer.current });
        const linked = pieceFromHash();
        if (linked) setActiveId(linked);
        setEngine("ready");
      })
      .catch(() => !cancelled && setEngine("failed"));

    const onHash = () => {
      const linked = pieceFromHash();
      if (!linked) return;
      setActiveId(linked);
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", onHash);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);

  useEffect(() => {
    if (engine !== "ready") return;
    let cancelled = false;
    viewer.current
      ?.setPiece(models[piece.id], piece.pose, piece.seats)
      .then(() => !cancelled && setShown(piece.id))
      .catch(() => !cancelled && setEngine("failed"));
    return () => {
      cancelled = true;
    };
  }, [engine, models, piece]);

  /* Первое изделие показано: остальные грузим в фоне, если человек не просил беречь трафик. */
  const warm = shown !== null;
  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (!warm || connection?.saveData) return;
    void viewer.current?.preload(pieces.map(({ id, seats }) => ({ url: models[id], seats })));
  }, [warm, models]);

  useEffect(() => viewer.current?.setFinish(finish), [engine, finish]);
  useEffect(() => viewer.current?.setEnamel(coated ? enamel : "none"), [engine, coated, enamel]);
  useEffect(() => viewer.current?.setStone(stone), [engine, stone]);

  /* На телефоне список едет вбок: выбранное изделие держим в кадре. */
  useEffect(() => {
    const list = index.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    const shift = button.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollTo({ left: list.scrollLeft + shift - (list.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [activeId, lang]);

  /* Каждое изделие сначала показываем с эмалью. */
  const select = (id: string) => {
    setActiveId(id);
    setCoated(true);
    history.replaceState(history.state, "", "#" + id);
  };

  const onKeyDown = (e: KeyboardEvent) => {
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
  const cast = finish !== "wax" && finish !== "zebra";
  const specs = [
    [copy.size, pieceSize(piece, lang)],
    [copy.weight, pieceWeight(piece, lang)],
    [copy.model, say(piece.note, lang)],
  ] as const;

  return (
    <div className={styles.stage}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        data-shown={shown ?? undefined}
        tabIndex={0}
        role="img"
        aria-label={`${say(piece.name, lang)}: ${say(copy.turn, lang)}`}
        onKeyDown={onKeyDown}
      />
      <p className={styles.status} role="status">
        {engine === "failed" ? say(copy.failed, lang) : shown !== piece.id ? say(copy.loading, lang) : ""}
      </p>

      <div ref={index} className={styles.index}>
        {groups.map(({ client, items }) => (
          <div key={client.id} role="group" aria-label={client.name}>
            <p>{client.name}</p>
            {items.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === piece.id} onClick={() => select(item.id)}>
                {say(item.name, lang)}
              </button>
            ))}
          </div>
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
            <Options lang={lang} label={copy.color} options={enamels} value={enamel} disabled={!cast || !coated} onSelect={(id) => setPicked({ ...picked, enamel: id })} />
          </>
        )}
        {piece.hasStone && <Options lang={lang} label={copy.stone} options={stones} value={stone} disabled={!cast} onSelect={(id) => setPicked({ ...picked, stone: id })} />}
        <Options lang={lang} label={copy.material} options={finishes} value={finish} onSelect={(id) => setPicked({ ...picked, finish: id })} />
      </div>
    </div>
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
