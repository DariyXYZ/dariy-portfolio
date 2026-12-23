"use client";

import { usePathname } from "next/navigation";
import { getTrack } from "./data";

/** Ветка определяется первым сегментом адреса: /ux-writer/... */
export function useTrack() {
  const pathname = usePathname() ?? "/";
  return getTrack(pathname.split("/")[1]);
}
