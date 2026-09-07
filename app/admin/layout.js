"use client";

import { usePathname } from "next/navigation";
import MarcoAdmin from "./MarcoAdmin";

export default function AdminLayout({ children }) {
  const ruta = usePathname();

  const sinMarco = ruta === "/admin" || ruta?.startsWith("/admin/anuncio");

  if (sinMarco) return <>{children}</>;

  return <MarcoAdmin>{children}</MarcoAdmin>;
}