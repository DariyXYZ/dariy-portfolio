import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { JewelryPage, modelUrls } from "@/features/jewelry";

const mono = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--font-jewelry",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dariy Nazarov: jewelry 3D models",
  description: "Rings, pendants and earrings modelled for production.",
  /** Ссылку даём сами, в поиск страницу не отдаём. */
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className={mono.variable}>
      <JewelryPage models={modelUrls()} />
    </div>
  );
}
