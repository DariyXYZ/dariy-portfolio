import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentFeed, contentNiches, getFeedItems, getNiche } from "@/features/content";

type PageProps = {
  params: Promise<{ niche: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return contentNiches.map((niche) => ({ niche: niche.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const niche = getNiche((await params).niche);
  if (!niche) return {};
  return { title: niche.title, robots: { index: false, follow: false } };
}

export default async function NichePage({ params }: PageProps) {
  const niche = getNiche((await params).niche);
  if (!niche) notFound();
  return <ContentFeed items={getFeedItems(niche.slug)} niches={contentNiches} current={niche.slug} />;
}
