import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pieceModels } from "./data";

/** Адреса моделей с отпечатком содержимого: новый файл не спутать со старым из кеша. Только для сборки. */
export function modelUrls(): Record<string, string> {
  return Object.fromEntries(
    pieceModels.map(({ id }) => {
      const path = `/jewelry/models/${id}.glb`;
      const hash = createHash("sha1").update(readFileSync(join(process.cwd(), "public", path))).digest("hex");
      return [id, `${path}?v=${hash.slice(0, 10)}`];
    }),
  );
}
