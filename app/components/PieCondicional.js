"use client";

import { usePathname } from "next/navigation";

export default function PieCondicional({ children }) {
  const ruta = usePathname();

  if (ruta && ruta.startsWith("/admin")) return null;

  return <>{children}</>;
}