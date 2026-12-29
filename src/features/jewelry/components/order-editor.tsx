"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { pieces } from "../data";
import type { Lang } from "../types";
import { useDraft } from "../use-draft";
import { PieceCard } from "./piece-card";
import styles from "./jewelry.module.css";

const FILE = "https://github.com/DariyXYZ/dariy-portfolio/edit/main/src/features/jewelry/order.json";
const HOLD = 250; // мс: столько держать палец, чтобы взять карточку, а не листать страницу
const EDGE = 90; // px от края экрана: здесь страница едет сама

/** Перестановка карточек мышью, пальцем или стрелками. */
export function OrderEditor({ lang }: { lang: Lang }) {
  const [draft, save] = useDraft();
  const [held, setHeld] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const point = useRef({ x: 0, y: 0 });
  const ids = draft.map((p) => p.id);
  const changed = ids.some((id, i) => id !== pieces[i].id);

  const move = (id: string, to: number) => {
    if (to < 0 || to >= ids.length || ids[to] === id) return;
    const next = ids.filter((other) => other !== id);
    next.splice(to, 0, id);
    save(next);
    setMessage("");
  };

  /* Карточка встаёт на место той, что под курсором. */
  const follow = () => {
    if (!held) return;
    const under = document.elementFromPoint(point.current.x, point.current.y)?.closest<HTMLElement>("[data-piece]");
    if (under?.dataset.piece) move(held, ids.indexOf(under.dataset.piece));
  };
  const latest = useRef(follow);
  useEffect(() => {
    latest.current = follow;
  });

  useEffect(() => {
    if (!held) return;
    let frame = 0;
    const scroll = () => {
      const { y } = point.current;
      const speed = y < EDGE ? y - EDGE : y > innerHeight - EDGE ? y - innerHeight + EDGE : 0;
      if (speed) {
        window.scrollBy(0, speed / 5);
        latest.current();
      }
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [held]);

  /* Пока карточка в руке, палец не листает страницу. React вешает touchmove пассивно, поэтому сами. */
  useEffect(() => {
    const node = grid.current;
    if (!node || !held) return;
    const stop = (e: TouchEvent) => e.cancelable && e.preventDefault();
    node.addEventListener("touchmove", stop, { passive: false });
    return () => node.removeEventListener("touchmove", stop);
  }, [held]);
  useEffect(() => () => clearTimeout(hold.current), []);

  const take = (e: PointerEvent, id: string) => {
    if (!e.isPrimary || e.button !== 0) return;
    point.current = { x: e.clientX, y: e.clientY };
    clearTimeout(hold.current);
    if (e.pointerType === "touch") {
      hold.current = setTimeout(() => setHeld(id), HOLD);
      return;
    }
    grid.current?.setPointerCapture(e.pointerId);
    setHeld(id);
  };
  const drag = (e: PointerEvent) => {
    const { x, y } = point.current;
    if (!held && Math.hypot(e.clientX - x, e.clientY - y) > 8) clearTimeout(hold.current);
    if (!held) return;
    point.current = { x: e.clientX, y: e.clientY };
    follow();
  };
  const drop = () => {
    clearTimeout(hold.current);
    setHeld(null);
  };

  const onKeyDown = (e: KeyboardEvent, id: string) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    move(id, ids.indexOf(id) + step);
  };

  const publish = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(ids, null, 2) + "\n");
    } catch {
      setMessage("Браузер не дал скопировать порядок. Разрешите доступ к буферу обмена и нажмите ещё раз");
      return;
    }
    setMessage("Порядок скопирован. На GitHub: Ctrl+A, Ctrl+V, Commit changes. Сайт обновится через пару минут");
    window.open(FILE, "_blank", "noopener");
  };

  return (
    <>
      <div
        ref={grid}
        className={styles.thumbs}
        data-edit
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        onContextMenu={(e) => e.preventDefault()}
      >
        {draft.map((p) => (
          <a
            key={p.id}
            role="button"
            tabIndex={0}
            data-piece={p.id}
            data-held={held === p.id || undefined}
            onPointerDown={(e) => take(e, p.id)}
            onKeyDown={(e) => onKeyDown(e, p.id)}
          >
            <PieceCard piece={p} lang={lang} />
          </a>
        ))}
      </div>
      <div className={styles.editor}>
        <p role="status">{message || (changed ? "Порядок изменён, его видите только вы" : "Перетащите карточки в нужном порядке")}</p>
        <button type="button" disabled={!changed} onClick={() => { save(null); setMessage(""); }}>
          Сбросить
        </button>
        <button type="button" disabled={!changed} onClick={publish}>
          Опубликовать
        </button>
      </div>
    </>
  );
}
