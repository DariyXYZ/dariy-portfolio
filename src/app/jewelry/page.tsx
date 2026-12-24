import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { JewelryPage } from "@/features/jewelry";

const mono = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--font-jewelry",
  display: "swap",
});

export const metadata: Metadata = {
  title: "3D-модели украшений",
  description: "Моделирую кольца, кулоны и серьги под производство.",
  /** Ссылку даём сами, в поиск страницу не отдаём. */
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className={mono.variable}>
      <JewelryPage />
    </div>
  );
}
