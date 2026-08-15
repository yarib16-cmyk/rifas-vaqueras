"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { calcularTotal } from "@/lib/precios";

export default function ResumenVentas() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push("/admin");
      else {
        setAutorizado(true);
        cargar();
      }
    });
  }, [router]);

  async function cargar() {
    setCargando(true);

    const { data: rifas } = await supabase
      .from("rifas")
      .select(
        "id, titulo, folio, numero_inicial, numero_final, porcentaje_minimo, finalizada"
      )
      .eq("finalizada", false)
      .order("creada_en", { ascending: false });

    const lista = [];

    for (const r of rifas || []) {
      const { data: bols } = await supabase
        .from("boletos")
        .select("numero, estado, grupo_compra, comprobante_url")
        .eq("rifa_id", r.id)
        .not("grupo_compra", "is", null);

      const { data: precios } = await supabase
        .from("precios_volumen")
        .select("cantidad, precio_total")
        .eq("rifa_id", r.id);

      const porGrupo = {};
      (bols || []).forEach((b) => {
        if (!porGrupo[b.grupo_compra]) {
          porGrupo[b.grupo_compra] = {
            estado: b.estado,
            comprobante: b.comprobante_url,
            cantidad: 0,
          };
        }
        porGrupo[b.grupo_compra].cantidad++;
      });

      let cobrado = 0;
      let pendiente = 0;
      let comprobantesPorRevisar = 0;

      Object.values(porGrupo).forEach((g) => {
        const monto = calcularTotal(g.cantidad, precios) || 0;
        if (g.estado === "pagado") {
          cobrado += monto;
        } else {
          pendiente += monto;
          if (g.comprobante) comprobantesPorRevisar++;
        }
      });

      const total = r.numero_final - r.numero_inicial + 1;
      const pagados = (bols || []).filter((b) => b.estado === "pagado").length;
      const apartados = (bols || []).filter(
        (b) => b.estado === "apartado"
      ).length;

      const minimo = r.porcentaje_minimo ?? 90;
      const metaBoletos = Math.ceil((total * minimo) / 100);
      const faltan = Math.max(0, metaBoletos - pagados);

      lista.push({
        ...r,
        total,
        pagados,
        apartados,
        cobrado,
        pendiente,
        comprobantesPorRevisar,
        minimo,
        metaBoletos,
        faltan,
        pct: total > 0 ? Math.round((pagados / total) * 100) : 0,
      });
    }

    setDatos(lista);
    setCargando(false);
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const dinero = (n) => `$${Number(n).toLocaleString("es-MX")}`;

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <div className="flex items-center justify-between">
          <h1
            className="text-xl text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            RESUMEN DE VENTAS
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
            Calculando...
          </p>
        )}

        {!cargando && datos.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            No hay rifas activas.
          </p>
        )}

        {datos.map((r) => (
          <div key={r.id} className="mb-4 rounded-2xl bg-white p-4">
            <p className="font-bold text-mezquite">
              {r.folio ? `No. ${String(r.folio).padStart(3, "0")} · ` : ""}
              {r.titulo}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-pagado/10 p-3 text-center">
                <p className="text-[10px] uppercase tracking-wide text-mezquite/50">
                  Cobrado
                </p>
                <p className="text-xl font-bold text-pagado">
                  {dinero(r.cobrado)}
                </p>
              </div>
              <div className="rounded-xl bg-apartado/10 p-3 text-center">
                <p className="text-[10px] uppercase tracking-wide text-mezquite/50">
                  Por cobrar
                </p>
                <p className="text-xl font-bold text-apartado">
                  {dinero(r.pendiente)}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-1 text-sm text-mezquite/70">
              <div className="flex justify-between">
                <span>Boletos pagados</span>
                <span className="font-bold text-mezquite">
                  {r.pagados} de {r.total} ({r.pct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span>Apartados sin pagar</span>
                <span className="font-bold text-apartado">{r.apartados}</span>
              </div>
              <div className="flex justify-between">
                <span>Meta para sortear ({r.minimo}%)</span>
                <span className="font-bold text-mezquite">
                  {r.metaBoletos} boletos
                </span>
              </div>
            </div>

            {r.faltan > 0 ? (
              <p className="mt-3 rounded-xl bg-oro/20 px-3 py-2 text-center text-sm font-bold text-mezquite">
                Faltan {r.faltan} boletos pagados para alcanzar la meta
              </p>
            ) : (
              <p className="mt-3 rounded-xl bg-pagado/20 px-3 py-2 text-center text-sm font-bold text-pagado">
                Meta alcanzada, ya se puede sortear
              </p>
            )}

            {r.comprobantesPorRevisar > 0 && (
              <Link
                href="/admin/panel"
                className="mt-2 block rounded-xl bg-cuero py-3 text-center text-sm font-bold text-white transition active:scale-95"
              >
                {r.comprobantesPorRevisar}{" "}
                {r.comprobantesPorRevisar === 1
                  ? "comprobante espera"
                  : "comprobantes esperan"}{" "}
                revision
              </Link>
            )}
          </div>
        ))}

        {!cargando && datos.length > 0 && (
          <p className="mt-2 px-2 text-center text-xs text-mezquite/50">
            Los montos son estimados con los precios de paquete. Para tu
            contabilidad usa los depositos reales de tu banco.
          </p>
        )}
      </section>
    </main>
  );
}