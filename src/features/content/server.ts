import { existsSync } from "node:fs";
import path from "node:path";
import { contentNiches, feedCases } from "./data";
import type { FeedItem } from "./components/content-feed";

/** Кейсы ленты с отметкой, сгенерирована ли уже картинка в public/content/feed. */
export function getFeedItems(niche?: string): FeedItem[] {
  const dir = path.join(process.cwd(), "public", "content", "feed");
  return feedCases
    .filter((item) => !niche || item.niche === niche)
    .map((item) => ({ ...item, hasImage: existsSync(path.join(dir, `${item.id}.webp`)) }));
}

export function getNiche(slug: string) {
  return contentNiches.find((niche) => niche.slug === slug);
}
