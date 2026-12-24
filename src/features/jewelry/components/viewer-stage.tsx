"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { typo } from "@/lib/typo";
import type { JewelryViewer } from "../engine/viewer";
import { clients, enamels, finishes, pieces, stones } from "../data";
import type { EnamelColor, FinishId, StoneId } from "../types";
import styles from "./jewelry.module.css";

const groups = clients
  .map((client) => ({ client, items: pieces.filter((p) => p.client === client.id) }))
  .filter((g) => g.items.length > 0);

const coating: { id: "off" | "on"; label: string }[] = [
  { id: "off", label: "Без эмали" },
  { id: "on", label: "С эмалью" },
];

/** #signet открывает изделие, #copine — первое изделие заказчика. */
function pieceFromHash(): string | undefined {
  const hash = decodeURIComponent(location.hash.slice(1));
  return pieces.find((p) => p.id === hash || p.client === hash)?.id;
}

export function ViewerStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRef<HTMLDivElement>(null);
  const viewer = useRef<JewelryViewer | null>(null);
  const [activeId, setActiveId] = useState(pieces[0].id);
  const [finish, setFinish] = useState<FinishId>("silver");
  const [coated, setCoated] = useState(true);
  const [enamel, setEnamel] = useState<EnamelColor>("burgundy");
  const [stone, setStone] = useState<StoneId>("clear");
  const [engine, setEngine] = useState<"loading" | "ready" | "failed">("loading");
  const [shown, setShown] = useState<string | null>(null);
  const piece = pieces.find((p) => p.id === activeId) ?? pieces[0];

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
      ?.setPiece(piece.model, piece.pose, piece.seats)
      .then(() => !cancelled && setShown(piece.id))
      .catch(() => !cancelled && setEngine("failed"));
    return () => {
      cancelled = true;
    };
  }, [engine, piece]);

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
  }, [activeId]);

  const select = (id: string) => {
    setActiveId(id);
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
    ["Габарит", piece.size],
    ["Серебро 925", piece.weight],
    ["Модель", piece.note],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <div className={styles.stage}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        data-shown={shown ?? undefined}
        tabIndex={0}
        role="img"
        aria-label={`${piece.name}: 3D-модель. Крутите мышью, пальцем или стрелками`}
        onKeyDown={onKeyDown}
      />
      <p className={styles.status} role="status">
        {engine === "failed" ? "3D не запустилось в этом браузере" : shown !== piece.id ? "Загружаю модель" : ""}
      </p>

      <div ref={index} className={styles.index}>
        {groups.map(({ client, items }) => (
          <div key={client.id} role="group" aria-label={client.name}>
            <p>{client.name}</p>
            {items.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === piece.id} onClick={() => select(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      <dl className={styles.specs}>
        {specs.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{typo(value)}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.controls}>
        {piece.hasEnamel && (
          <>
            <Options
              label="Эмаль"
              options={coating}
              value={coated ? "on" : "off"}
              disabled={!cast}
              onSelect={(id) => setCoated(id === "on")}
            />
            <Options label="Цвет" options={enamels} value={enamel} disabled={!cast || !coated} onSelect={setEnamel} />
          </>
        )}
        {piece.hasStone && <Options label="Камень" options={stones} value={stone} disabled={!cast} onSelect={setStone} />}
        <Options label="Материал" options={finishes} value={finish} onSelect={setFinish} />
      </div>
    </div>
  );
}

type OptionsProps<T extends string> = {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  disabled?: boolean;
  onSelect: (id: T) => void;
};

function Options<T extends string>({ label, options, value, disabled = false, onSelect }: OptionsProps<T>) {
  return (
    <div role="group" aria-label={label} data-off={disabled || undefined}>
      <span aria-hidden="true">{label}</span>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          disabled={disabled}
          onClick={() => onSelect(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
