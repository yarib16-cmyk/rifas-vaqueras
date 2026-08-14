"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BotonMisBoletos() {
  const ruta = usePathname();

  if (ruta && ruta.startsWith("/mis-boletos")) return null;

  return (
    <Link
      href="/mis-boletos"
      aria-label="Ver mis boletos"
      className="fixed bottom-24 right-5 z-50 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-cuero shadow-lg transition active:scale-95"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6"
        aria-hidden="true"
      >
        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
        <path d="M13 5v2" />
        <path d="M13 17v2" />
        <path d="M13 11v2" />
      </svg>
      <span className="text-[8px] font-bold leading-tight text-white">
        BOLETOS
      </span>
    </Link>
  );
}