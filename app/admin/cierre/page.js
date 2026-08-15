"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import {
  totalDeBoletos,
  porcentajePagado,
  alcanzoMinimo,
  ventasCerradas,
  sorteoPospuesto,
} from "@/lib/cierre";

export default function CierreVentas() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [conteos, setConteos] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/admin");
      } else {
        setAutorizado(true);
        cargar();
      }
    });
  }, [router]);

  async function cargar() {
    setCargando(true);

    const { data } = await supabase
      .from("rifas")
      .select(
       "id, titulo, folio, numero_inicial, numero_final, fecha_sorteo, activa, finalizada, ventas_cerradas, se_rifa_hoy, en_vivo, porcentaje_minimo, link_transmision"
      )
      .order("creada_en", { ascending: false });

    const lista = data || [];
    setRifas(lista);

    const nuevos = {};
    for (const r of lista) {
      const { count } = await supabase
        .from("boletos")
        .select("id", { count: "exact", head: true })
        .eq("rifa_id", r.id)
        .eq("estado", "pagado");
      nuevos[r.id] = count || 0;
    }

    setConteos(nuevos);
    setCargando(false);
  }

  async function cambiar(rifa, campo, valor) {
    setGuardando(rifa.id + campo);

    await supabase
      .from("rifas")
      .update({ [campo]: valor })
      .eq("id", rifa.id);

    setRifas((prev) =>
      prev.map((r) => (r.id === rifa.id ? { ...r, [campo]: valor } : r))
    );

    setGuardando(null);
  }

 function escribirMinimo(rifa, texto) {
    setRifas((prev) =>
      prev.map((r) =>
        r.id === rifa.id ? { ...r, porcentaje_minimo: texto } : r
      )
    );
  }

async function guardarMinimo(rifa) {
    const valor = parseInt(rifa.porcentaje_minimo, 10);

    if (isNaN(valor) || valor < 1 || valor > 100) {
      alert("Escribe un numero del 1 al 100.");
      return;
    }

    setGuardando(rifa.id + "min");

    await supabase
      .from("rifas")
      .update({ porcentaje_minimo: valor })
      .eq("id", rifa.id);

    setRifas((prev) =>
      prev.map((r) =>
        r.id === rifa.id ? { ...r, porcentaje_minimo: valor } : r
      )
    );

    setGuardando(null);
  }

  function escribirLink(rifa, texto) {
    setRifas((prev) =>
      prev.map((r) =>
        r.id === rifa.id ? { ...r, link_transmision: texto } : r
      )
    );
  }

  async function guardarLink(rifa) {
    const valor = (rifa.link_transmision || "").trim();

    if (valor && !valor.startsWith("https://")) {
      alert("El link debe empezar con https://");
      return;
    }

    setGuardando(rifa.id + "link");

    await supabase
      .from("rifas")
      .update({ link_transmision: valor || null })
      .eq("id", rifa.id);

    setGuardando(null);
    alert("Link guardado.");
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <div className="flex items-center justify-between">
          <h1
            className="text-xl text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            CIERRE DE VENTAS
          </h1>
          <Link
            href="/admin/panel"
            className="rounded-lg border border-pergamino/40 px-3 py-1 text-xs text-pergamino"
          >
            Volver
          </Link>
        </div>
      </header>

      <section className="px-4 pt-4">
        {cargando && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Cargando...
          </p>
        )}

        {!cargando && rifas.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            No hay rifas todavia.
          </p>
        )}

        {rifas.map((r) => {
          const pagados = conteos[r.id] || 0;
          const total = totalDeBoletos(r);
          const pct = porcentajePagado(total, pagados);
          const minimo = r.porcentaje_minimo ?? 90;
          const listo = alcanzoMinimo(r, pagados);
          const cerrada = ventasCerradas(r, pagados);
          const pospuesta = sorteoPospuesto(r, pagados);

          return (
            <div key={r.id} className="mb-4 rounded-2xl bg-white p-4">
              <p className="font-bold text-mezquite">
                {r.folio ? `No. ${String(r.folio).padStart(3, "0")} · ` : ""}
                {r.titulo}
              </p>

              <p className="mt-1 text-sm text-mezquite/60">
                {pagados} de {total} pagados
              </p>

              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-disponible">
                <div
                  className={`h-full ${listo ? "bg-pagado" : "bg-apartado"}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>

              <p className="mt-1 text-sm font-bold text-mezquite">
                {pct}% pagado · minimo {minimo}%
              </p>

              {pospuesta && (
                <p className="mt-2 rounded-lg bg-oxido/15 px-3 py-2 text-xs font-bold text-oxido">
                  Ya paso la fecha y no se junto el minimo. Cambia la fecha del
                  sorteo en Gestionar rifas.
                </p>
              )}

              {cerrada && (
                <p className="mt-2 rounded-lg bg-mezquite/10 px-3 py-2 text-xs font-bold text-mezquite">
                  Ventas cerradas
                </p>
              )}

              <div className="mt-3">
                <p className="text-xs font-semibold text-mezquite/70">
                  Porcentaje minimo para sortear
                </p>

                {pagados > 0 ? (
                  <div className="mt-1 rounded-xl bg-pergamino/60 p-3">
                    <p className="text-lg font-bold text-mezquite">{minimo}%</p>
                    <p className="mt-1 text-xs text-mezquite/60">
                      Ya hay boletos pagados, este porcentaje quedo fijo. Es la
                      regla que vieron tus clientes al comprar.
                    </p>
                  </div>
                ) : (
                  <div className="mt-1 flex gap-2">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={r.porcentaje_minimo ?? 90}
                      onChange={(e) => escribirMinimo(r, e.target.value)}
                      className="w-24 rounded-xl border border-cuero/30 px-3 py-2 text-center font-bold text-mezquite outline-none focus:border-cuero"
                    />
                    <button
                      onClick={() => guardarMinimo(r)}
                      disabled={guardando === r.id + "min"}
                      className="flex-1 rounded-xl bg-cuero py-2 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
                    >
                      {guardando === r.id + "min" ? "..." : "GUARDAR"}
                    </button>
                  </div>
                )}
              </div>
<div className="mt-3">
                <p className="text-xs font-semibold text-mezquite/70">
                  Link de la transmision en vivo
                </p>
                <div className="mt-1 flex gap-2">
                  <input
                    type="url"
                    value={r.link_transmision || ""}
                    onChange={(e) => escribirLink(r, e.target.value)}
                    placeholder="https://youtube.com/live/..."
                    className="flex-1 rounded-xl border border-cuero/30 px-3 py-2 text-sm text-mezquite outline-none focus:border-cuero"
                  />
                  <button
                    onClick={() => guardarLink(r)}
                    disabled={guardando === r.id + "link"}
                    className="rounded-xl bg-cuero px-4 py-2 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
                  >
                    {guardando === r.id + "link" ? "..." : "GUARDAR"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-mezquite/50">
                  Pega aqui el link de tu transmision antes de encender EN VIVO.
                </p>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <button
                  onClick={() =>
                    cambiar(r, "ventas_cerradas", !r.ventas_cerradas)
                  }
                  disabled={guardando === r.id + "ventas_cerradas"}
                  className={`rounded-xl py-3 text-xs font-bold transition active:scale-95 ${
                    r.ventas_cerradas
                      ? "bg-oxido text-white"
                      : "border border-oxido text-oxido"
                  }`}
                >
                  {r.ventas_cerradas ? "VENTAS CERRADAS" : "CERRAR VENTAS"}
                </button>

                <button
                  onClick={() => cambiar(r, "se_rifa_hoy", !r.se_rifa_hoy)}
                  disabled={guardando === r.id + "se_rifa_hoy"}
                  className={`rounded-xl py-3 text-xs font-bold transition active:scale-95 ${
                    r.se_rifa_hoy
                      ? "bg-oro text-mezquite"
                      : "border border-oro text-cuero"
                  }`}
                >
                  SE RIFA HOY
                </button>

                <button
                  onClick={() => cambiar(r, "en_vivo", !r.en_vivo)}
                  disabled={guardando === r.id + "en_vivo"}
                  className={`rounded-xl py-3 text-xs font-bold transition active:scale-95 ${
                    r.en_vivo
                      ? "bg-pagado text-white"
                      : "border border-pagado text-pagado"
                  }`}
                >
                  EN VIVO
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}