"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const MENU = [
  { href: "/admin/panel", nombre: "Inicio", icono: "casa" },
  { href: "/admin/rifas", nombre: "Rifas", icono: "boleto" },
  { href: "/admin/cierre", nombre: "Cierre", icono: "candado" },
  { href: "/admin/ganador", nombre: "Ganador", icono: "trofeo" },
  { href: "/admin/clientes", nombre: "Clientes", icono: "personas" },
  { href: "/admin/resumen", nombre: "Resumen", icono: "grafica" },
  { href: "/admin/boletos", nombre: "Inspector", icono: "lupa" },
  { href: "/admin/exportar", nombre: "Exportar", icono: "descarga" },
  { href: "/admin/paginas", nombre: "Paginas", icono: "documento" },
  { href: "/admin/configuracion", nombre: "Ajustes", icono: "engrane" },
];

function Icono({ tipo, className = "h-5 w-5" }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
  };

  if (tipo === "casa")
    return (
      <svg {...props}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </svg>
    );
  if (tipo === "boleto")
    return (
      <svg {...props}>
        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
        <path d="M13 5v2M13 11v2M13 17v2" />
      </svg>
    );
  if (tipo === "candado")
    return (
      <svg {...props}>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </svg>
    );
  if (tipo === "trofeo")
    return (
      <svg {...props}>
        <path d="M7 4h10v6a5 5 0 0 1-10 0z" />
        <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        <path d="M10 20h4M12 15v5" />
      </svg>
    );
      if (tipo === "personas")
    return (
      <svg {...props}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
        <path d="M16 5.5a3.5 3.5 0 0 1 0 7M17.5 14.5A6.5 6.5 0 0 1 21.5 20" />
      </svg>
    );
  if (tipo === "grafica")
    return (
      <svg {...props}>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    );
  if (tipo === "lupa")
    return (
      <svg {...props}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
      if (tipo === "descarga")
    return (
      <svg {...props}>
        <path d="M12 3v12" />
        <path d="m7 11 5 5 5-5" />
        <path d="M4 20h16" />
      </svg>
    );
  if (tipo === "documento")
    return (
      <svg {...props}>
        <path d="M6 2h8l4 4v16H6z" />
        <path d="M14 2v4h4M9 12h6M9 16h6" />
      </svg>
    );
  if (tipo === "engrane")
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
      </svg>
    );
  if (tipo === "salir")
    return (
      <svg {...props}>
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
        <path d="M10 17l-5-5 5-5M5 12h12" />
      </svg>
    );
  if (tipo === "menu")
    return (
      <svg {...props}>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    );
  return null;
}

export default function MarcoAdmin({ children }) {
  const ruta = usePathname();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);

  async function salir() {
    await supabase.auth.signOut();
    router.push("/admin");
  }

  const activo = (href) => ruta === href || ruta?.startsWith(href + "/");

  return (
    <div className="marco-admin min-h-screen bg-pergamino">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-oro/20 bg-mezquite px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setAbierto(!abierto)}
            className="text-oro md:hidden"
            aria-label="Menu"
          >
            <Icono tipo="menu" className="h-6 w-6" />
          </button>
          <img src="/icono.png" alt="" className="h-9 w-9 rounded" />
          <span
            className="text-lg text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            RIFAS VAQUERAS
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden text-xs text-pergamino/60 hover:text-pergamino md:block"
          >
            Ver sitio
          </Link>
          <button
            onClick={salir}
            className="flex items-center gap-1 rounded-lg border border-pergamino/30 px-3 py-1.5 text-xs text-pergamino transition active:scale-95"
          >
            <Icono tipo="salir" className="h-4 w-4" />
            Salir
          </button>
        </div>
      </header>

      <div className="flex">
        <nav
          className={`fixed inset-y-0 left-0 z-40 w-56 shrink-0 border-r border-oro/20 bg-mezquite pt-20 transition-transform md:sticky md:top-[57px] md:z-0 md:h-[calc(100vh-57px)] md:translate-x-0 md:pt-4 ${
            abierto ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="space-y-1 px-3">
            {MENU.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                onClick={() => setAbierto(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  activo(m.href)
                    ? "bg-oro text-mezquite"
                    : "text-pergamino/70 hover:bg-pergamino/10 hover:text-pergamino"
                }`}
              >
                <Icono tipo={m.icono} />
                {m.nombre}
              </Link>
            ))}
          </div>

          <div className="mt-4 border-t border-pergamino/10 px-3 pt-4 md:hidden">
            <Link
              href="/"
              onClick={() => setAbierto(false)}
              className="block px-3 py-2 text-sm text-pergamino/60"
            >
              Ver sitio
            </Link>
          </div>
        </nav>

        {abierto && (
          <button
            onClick={() => setAbierto(false)}
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            aria-label="Cerrar menu"
          />
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}