import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCase, getPublishedCases } from "@/features/cases";
import { CaseView } from "./_components/case-view";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** Статический экспорт: собираем страницы только для опубликованных кейсов. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedCases().map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const item = getCase(slug);
  if (!item) return {};
  return {
    title: item.title,
    description: item.summary,
  };
}

export default async function CasePage({ params }: PageProps) {
  const { slug } = await params;
  const item = getCase(slug);

  if (!item || item.status === "draft") {
    notFound();
  }

  const published = getPublishedCases();
  const currentIndex = published.findIndex((entry) => entry.slug === item.slug);
  const next = published[(currentIndex + 1) % published.length];

  return <CaseView item={item} next={next} />;
}
