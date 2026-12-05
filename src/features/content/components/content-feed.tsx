"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { asset } from "@/config/site";
import type { ContentNiche, FeedCase } from "../types";
import styles from "./content-feed.module.css";

export type FeedItem = FeedCase & { hasImage: boolean };

type Props = {
  items: FeedItem[];
  niches: ContentNiche[];
  current?: string;
};

const RATIO: Record<FeedCase["ratio"], string> = {
  "9:16": "9 / 16",
  "3:4": "3 / 4",
  "4:5": "4 / 5",
  "1:1": "1 / 1",
  "4:3": "4 / 3",
  "16:9": "16 / 9",
};

/** Детерминированный ГСЧ: одинаковая раскладка на сервере и в браузере. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function columnsFor(width: number) {
  if (width < 640) return 2;
  if (width < 960) return 3;
  if (width < 1280) return 4;
  if (width < 1700) return 5;
  return 6;
}

/** Раскладывает кейсы по колонкам, повторяя их, чтобы ленты хватило на петлю. */
function buildColumns(items: FeedItem[], cols: number, perCol: number) {
  if (items.length === 0) return [];
  const rand = rng(items.length * 7919 + cols);
  const pool: FeedItem[] = [];
  while (pool.length < cols * perCol) {
    const batch = [...items];
    for (let i = batch.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [batch[i], batch[j]] = [batch[j], batch[i]];
    }
    pool.push(...batch);
  }
  const columns: FeedItem[][] = Array.from({ length: cols }, () => []);
  pool.slice(0, cols * perCol).forEach((item, i) => columns[i % cols].push(item));
  return columns;
}

function inkFor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return lum > 150 ? "#1b1a18" : "#f5f4f0";
}

function Card({ item }: { item: FeedItem }) {
  return (
    <article className={styles.card} data-feed-card>
      <div className={styles.inner}>
        <div
          className={styles.front}
          style={{ aspectRatio: RATIO[item.ratio], background: item.tone, color: inkFor(item.tone) }}
        >
          {item.hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- статический экспорт, лента из сотни картинок
            <img src={asset(`/content/feed/${item.id}.webp`)} alt={item.title} loading="lazy" decoding="async" />
          ) : (
            <div className={styles.stub}>
              <span className={styles.stubBrand}>{item.brand}</span>
              <span className={styles.stubFormat}>{item.format}</span>
            </div>
          )}
        </div>
        <div className={styles.back}>
          <p className={styles.backBrand}>{item.brand}</p>
          <h3 className={styles.backTitle}>{item.title}</h3>
          <p className={styles.backText}>{item.back}</p>
          <p className={styles.backFormat}>{item.format}</p>
        </div>
      </div>
    </article>
  );
}

export function ContentFeed({ items, niches, current }: Props) {
  const [cols, setCols] = useState(4);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);

  const columns = useMemo(() => {
    const perCol = Math.max(10, Math.ceil(28 / cols));
    return buildColumns(items, cols, perCol);
  }, [items, cols]);

  // Число колонок по ширине окна.
  useEffect(() => {
    const update = () => setCols(columnsFor(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Страница не скроллится: прокручивается только лента.
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  // Петля прокрутки, плавание колонок, ввод.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = rng(cols * 31 + 7);
    const params = columns.map(() => ({
      speed: 0.86 + rand() * 0.28,
      offset: rand() * 1200,
      a1: 14 + rand() * 22,
      f1: 0.00025 + rand() * 0.00035,
      p1: rand() * Math.PI * 2,
      a2: 6 + rand() * 12,
      f2: 0.0007 + rand() * 0.0009,
      p2: rand() * Math.PI * 2,
    }));

    let pos = 0;
    let vel = 0;
    let raf = 0;
    let dragging = false;
    let lastY = 0;
    let lastT = 0;
    const idle = reduce ? 0 : 0.22;

    const tick = (t: number) => {
      if (!dragging) {
        pos += vel + idle;
        vel *= 0.93;
        if (Math.abs(vel) < 0.01) vel = 0;
      }
      trackRefs.current.forEach((track, i) => {
        const p = params[i];
        if (!track || !p) return;
        const h = track.scrollHeight / 2;
        if (h <= 0) return;
        const drift = reduce ? 0 : p.a1 * Math.sin(t * p.f1 + p.p1) + p.a2 * Math.sin(t * p.f2 + p.p2);
        const y = (((pos * p.speed + p.offset + drift) % h) + h) % h;
        track.style.transform = `translate3d(0, ${-y}px, 0)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      vel = Math.max(-60, Math.min(60, vel + d * 0.12));
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      dragging = true;
      lastY = e.clientY;
      lastT = performance.now();
      vel = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dy = lastY - e.clientY;
      const now = performance.now();
      pos += dy;
      vel = (dy / Math.max(1, now - lastT)) * 16;
      lastY = e.clientY;
      lastT = now;
    };
    const onUp = () => {
      dragging = false;
    };
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowDown: 8, ArrowUp: -8, PageDown: 40, PageUp: -40, " ": 40 }[e.key];
      if (step) {
        e.preventDefault();
        vel += step;
      }
    };

    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);

    // Случайные перевороты видимых карточек.
    let flipTimer = 0;
    const timers: number[] = [];
    if (!reduce) {
      flipTimer = window.setInterval(() => {
        const vh = window.innerHeight;
        const visible = Array.from(root.querySelectorAll<HTMLElement>("[data-feed-card]")).filter((el) => {
          const r = el.getBoundingClientRect();
          const mid = (r.top + r.bottom) / 2;
          return mid > 90 && mid < vh - 120 && !el.matches(":hover") && !el.classList.contains(styles.flipped);
        });
        const el = visible[Math.floor(Math.random() * visible.length)];
        if (!el) return;
        el.classList.add(styles.flipped);
        timers.push(window.setTimeout(() => el.classList.remove(styles.flipped), 2800 + Math.random() * 1400));
      }, 1700);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(flipTimer);
      timers.forEach(clearTimeout);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [columns, cols]);

  // Касание переворачивает карточку (на телефоне нет наведения).
  const onClick = (e: React.MouseEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>("[data-feed-card]");
    if (card && window.matchMedia("(hover: none)").matches) card.classList.toggle(styles.flipped);
  };

  return (
    <div className={styles.root} ref={rootRef} onClick={onClick}>
      <h1 className="visually-hidden">Визуал для соцсетей и маркетплейсов</h1>
      <div className={styles.columns} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {columns.map((column, i) => (
          <div className={styles.column} key={i}>
            <div
              className={styles.track}
              ref={(el) => {
                trackRefs.current[i] = el;
              }}
            >
              {[0, 1].map((copy) => (
                <div className={styles.copy} key={copy} aria-hidden={copy === 1 || undefined}>
                  {column.map((item, j) => (
                    <Card key={`${item.id}-${j}`} item={item} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.fadeTop} aria-hidden />
      <div className={styles.fadeBottom} aria-hidden />

      <nav className={styles.chips} aria-label="Разделы">
        <Link href="/content/" className={!current ? styles.chipActive : undefined}>
          Все
        </Link>
        {niches.map((niche) => (
          <Link
            key={niche.slug}
            href={`/content/${niche.slug}/`}
            className={niche.slug === current ? styles.chipActive : undefined}
          >
            {niche.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
