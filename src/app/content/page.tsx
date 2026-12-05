import type { Metadata } from "next";
import { ContentFeed, contentNiches, getFeedItems } from "@/features/content";

/** Раздел для откликов на подработки: не в меню и не в поиске, ссылку даём сами. */
export const metadata: Metadata = {
  title: "Визуал для соцсетей и маркетплейсов",
  description: "Карточки, посты, сторис, рилсы, обложки, креативы и презентации.",
  robots: { index: false, follow: false },
};

export default function ContentPage() {
  return <ContentFeed items={getFeedItems()} niches={contentNiches} />;
}
