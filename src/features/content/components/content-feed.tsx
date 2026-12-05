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

/** Плавный 1D-шум: случайные узлы, косинусная интерполяция, две октавы. Значение −1…1. */
function makeNoise(seed: number) {
  const rand = rng(seed);
  const nodes = Array.from({ length: 256 }, () => rand() * 2 - 1);
  const at = (x: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const a = nodes[i & 255];
    const b = nodes[(i + 1) & 255];
    const k = (1 - Math.cos(f * Math.PI)) / 2;
    return a + (b - a) * k;
  };
  return (x: number) => at(x) * 0.7 + at(x * 2.3 + 17) * 0.3;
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

function Card({ item, niche }: { item: FeedItem; niche?: string }) {
  return (
    <article className={styles.card} data-feed-card>
      <div className={styles.inner}>
        <div
          className={styles.front}
          style={{ aspectRatio: RATIO[item.ratio], background: item.tone, color: inkFor(item.tone) }}
        >
          {item.hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- статический экспорт, превью уже ужаты
            <img
              src={asset(`/content/feed/sm/${item.id}.webp`)}
              alt={item.title}
              decoding="async"
              draggable={false}
            />
          ) : (
            <div className={styles.stub}>
              <span className={styles.stubBrand}>{item.brand}</span>
              <span className={styles.stubFormat}>{item.format}</span>
            </div>
          )}
        </div>
        <div className={styles.back}>
          <ul className={styles.tags}>
            {niche ? <li>{niche}</li> : null}
            <li>{item.format}</li>
          </ul>
          <h3 className={styles.backTitle}>{item.title}</h3>
          <p className={styles.backText}>{item.back}</p>
          <p className={styles.backBrand}>
            <span className={styles.brandDot} style={{ background: item.tone }} aria-hidden />
            {item.brand}
          </p>
        </div>
      </div>
    </article>
  );
}

export function ContentFeed({ items, niches, current }: Props) {
  const [cols, setCols] = useState(4);
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);

  const columns = useMemo(() => buildColumns(items, cols, 8), [items, cols]);
  const nicheLabel = useMemo(() => Object.fromEntries(niches.map((n) => [n.slug, n.label])), [niches]);

  // Число колонок по ширине окна.
  useEffect(() => {
    const update = () => setCols(columnsFor(window.innerWidth));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Страница не скроллится: двигается только лента.
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  // Колонки плывут сами: скорость и направление каждой задаёт свой плавный шум.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Высоту одной копии меряем только при изменении размера, не в каждом кадре.
    const heights = columns.map(() => 0);
    const ro = new ResizeObserver(() => {
      copyRefs.current.forEach((el, i) => {
        if (el) heights[i] = el.offsetHeight;
      });
    });
    copyRefs.current.forEach((el) => el && ro.observe(el));

    const rand = rng(cols * 31 + 7);
    const lanes = columns.map((_, i) => ({
      noise: makeNoise(1000 + i * 97),
      seed: rand() * 100,
      pos: rand() * 2000,
      // Узкие экраны — медленнее, иначе рябит.
      speed: (window.innerWidth < 640 ? 0.55 : 0.8) * (0.8 + rand() * 0.4),
    }));

    let raf = 0;
    let last = performance.now();
    let push = 0; // ручная прокрутка, затухает
    let dragging = false;
    let lastY = 0;

    const tick = (now: number) => {
      const dt = Math.min(48, now - last) / 16.67;
      last = now;
      const t = now / 1000;
      if (!dragging) push *= Math.pow(0.92, dt);
      lanes.forEach((lane, i) => {
        const track = trackRefs.current[i];
        const h = heights[i];
        if (!track || h <= 0) return;
        // Шум −1…1 → скорость px/кадр: колонка то едет вверх, то вниз, то замирает.
        const drift = reduce ? 0 : lane.noise(t * 0.09 + lane.seed) * 1.6 * lane.speed;
        lane.pos += (drift + push * lane.speed) * dt;
        const y = ((lane.pos % h) + h) % h;
        track.style.transform = `translate3d(0, ${-y}px, 0)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      push = Math.max(-40, Math.min(40, push + d * 0.06));
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      dragging = true;
      lastY = e.clientY;
      push = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      push = (lastY - e.clientY) * 0.9;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowDown: 6, ArrowUp: -6, PageDown: 30, PageUp: -30, " ": 30 }[e.key];
      if (step) {
        e.preventDefault();
        push += step;
      }
    };

    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("keydown", onKey);

    // Случайные перевороты карточек, у которых центр в экране.
    let flipTimer = 0;
    const timers: number[] = [];
    if (!reduce) {
      flipTimer = window.setInterval(() => {
        const vh = window.innerHeight;
        const visible = Array.from(root.querySelectorAll<HTMLElement>("[data-feed-card]")).filter((el) => {
          if (el.matches(":hover") || el.classList.contains(styles.flipped)) return false;
          const r = el.getBoundingClientRect();
          const mid = (r.top + r.bottom) / 2;
          return mid > 90 && mid < vh - 110;
        });
        const el = visible[Math.floor(Math.random() * visible.length)];
        if (!el) return;
        el.classList.add(styles.flipped);
        timers.push(window.setTimeout(() => el.classList.remove(styles.flipped), 3000 + Math.random() * 1500));
      }, 1800);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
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
                <div
                  className={styles.copy}
                  key={copy}
                  aria-hidden={copy === 1 || undefined}
                  ref={
                    copy === 0
                      ? (el) => {
                          copyRefs.current[i] = el;
                        }
                      : undefined
                  }
                >
                  {column.map((item, j) => (
                    <Card key={`${item.id}-${j}`} item={item} niche={nicheLabel[item.niche]} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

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
