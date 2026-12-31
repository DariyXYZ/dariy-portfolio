import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { preload } from "react-dom";
import { JewelryPage, modelUrls } from "@/features/jewelry";

const mono = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--font-jewelry",
  display: "swap",
});

export const jewelryMetadata: Metadata = {
  title: "Dariy Nazarov: jewelry 3D models",
  description: "Rings, pendants and earrings modelled for production.",
  /** Ссылку даём сами, в поиск страницу не отдаём. */
  robots: { index: false, follow: false },
};

/** Общий экран трёх адресов: /jewelry/, ночной /jewelry/b/ (black) и дневной /jewelry/w/ (white). */
export function JewelryScreen({ light }: { light?: "night" | "day" }) {
  const models = modelUrls();
  /* Первое изделие качаем вместе со страницей, не дожидаясь движка. */
  preload(Object.values(models)[0], { as: "fetch", crossOrigin: "anonymous", fetchPriority: "high" });
  return (
    <div className={mono.variable}>
      <JewelryPage models={models} light={light} />
    </div>
  );
}
