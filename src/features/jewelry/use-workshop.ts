import { useCallback, useEffect, useState } from "react";
import type { Workshop } from "./engine/workshop";
import type { JewelryViewer } from "./engine/viewer";
import { pieceModels } from "./data";

type Engine = { shop: Workshop; Viewer: typeof JewelryViewer };

/** Общий движок страницы: запуск, перезапуск после сброса видеокарты и загрузка всех моделей под полосой. */
export function useWorkshop(models: Record<string, string>, night: boolean) {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [first] = useState(night); // свет, с которым открыли страницу: второй набор карт до переключения не нужен
  const [failed, setFailed] = useState(false);
  const [epoch, setEpoch] = useState(0); // новая мастерская, если видеокарта сбросила старую
  const [warm, setWarm] = useState(false); // первое изделие готово, можно грузить остальные
  const [progress, setProgress] = useState(0); // доля загруженных изделий для полосы при входе

  useEffect(() => {
    let cancelled = false;
    let shop: Workshop | undefined;
    Promise.all([import("./engine/workshop"), import("./engine/viewer")])
      .then(([{ Workshop }, { JewelryViewer }]) => {
        if (cancelled) return;
        shop = new Workshop(() => {
          setEngine(null);
          setWarm(false);
          if (epoch < 3) setEpoch(epoch + 1);
          else setFailed(true);
        }, first);
        setEngine({ shop, Viewer: JewelryViewer });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      shop?.dispose();
    };
  }, [epoch, first]);

  /* Под полосой грузим остальные изделия, если человек не просил беречь трафик. */
  useEffect(() => {
    if (!warm || !engine) return;
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    const all = connection?.saveData ? [] : pieceModels.map(({ id, seats, gems, worn, pair }) => ({ url: models[id], seats, stones: gems, worn, pair }));
    const grow = (part: number) => setProgress((was) => Math.min(1, Math.max(was, part))); // сумма дробей бывает чуть больше 1
    void engine.shop.preload(all, grow).finally(() => grow(1));
  }, [warm, engine, models]);

  /* Слишком медленная сеть: через 7 секунд открываем то, что есть, остальное догружается в фоне. */
  const open = useCallback(() => setProgress(1), []);
  useEffect(() => {
    const timer = setTimeout(open, 7_000);
    return () => clearTimeout(timer);
  }, [open]);

  const start = useCallback(() => setWarm(true), []);
  return { engine, failed, warm, progress, opened: progress === 1 || failed, start, open };
}
