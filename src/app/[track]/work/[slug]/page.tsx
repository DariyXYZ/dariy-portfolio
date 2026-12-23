import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCase } from "@/features/cases";
import { tracks, getTrack } from "@/features/tracks";
import { CaseView } from "../../../work/[slug]/_components/case-view";

type PageProps = { params: Promise<{ track: string; slug: string }> };

export const dynamicParams = false;

/** Кейсы ветки внутри её адреса: перезагрузка и «Следующий кейс» остаются в ветке. */
export function generateStaticParams() {
  return tracks.flatMap((t) => t.cases.map((c) => ({ track: t.slug, slug: c.slug })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getCase(slug);
  if (!item) return {};
  return { title: item.title, description: item.summary, robots: { index: false, follow: false } };
}

export default async function TrackCasePage({ params }: PageProps) {
  const { track: trackSlug, slug } = await params;
  const track = getTrack(trackSlug);
  const item = getCase(slug);
  if (!track || !item || item.status === "draft") notFound();
  const order = track.cases.map((c) => c.slug);
  const next = getCase(order[(order.indexOf(slug) + 1) % order.length])!;
  return <CaseView item={item} next={next} base={"/" + track.slug} />;
}
