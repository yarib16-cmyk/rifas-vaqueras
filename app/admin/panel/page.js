"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

function calcularTotal(cantidad, precios) {
  if (!precios || precios.length === 0) return null;
  const exacto = precios.find((p) => p.cantidad === cantidad);
  if (exacto) return Number(exacto.precio_total);
  const unitario = precios.find((p) => p.cantidad === 1);
  return unitario ? Number(unitario.precio_total) * cantidad : null;
}

export default function PanelAdmin() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [rifaActiva, setRifaActiva] = useState("");
  const [pendientes, setPendientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/admin");
      } else {
        setAutorizado(true);
        cargarRifas();
      }
    });
  }, [router]);

  async function cargarRifas() {
    const { data } = await supabase
      .from("rifas")
      .select("id, titulo")
      .order("creada_en", { ascending: false });

    setRifas(data || []);
    if (data && data.length > 0) {
      setRifaActiva(data[0].id);
    }
    setCargando(false);
  }

  useEffect(() => {
    if (rifaActiva) cargarPendientes(rifaActiva);
  }, [rifaActiva]);

  async function cargarPendientes(rifaId) {
    setCargando(true);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, grupo_compra, comprobante_url, clientes(nombre, apellidos, estado, telefono)"
      )
      .eq("rifa_id", rifaId)
      .eq("estado", "apartado")
      .not("grupo_compra", "is", null)
      .order("numero");

    const { data: precios } = await supabase
      .from("precios_volumen")
      .select("cantidad, precio_total")
      .eq("rifa_id", rifaId);

    const porGrupo = {};
    (bols || []).forEach((b) => {
      if (!porGrupo[b.grupo_compra]) {
        porGrupo[b.grupo_compra] = {
          id: b.grupo_compra,
          cliente: b.clientes,
          comprobante: b.comprobante_url,
          numeros: [],
        };
      }
      porGrupo[b.grupo_compra].numeros.push(b.numero);
    });

    const lista = Object.values(porGrupo).map((g) => ({
      ...g,
      total: calcularTotal(g.numeros.length, precios),
    }));

    lista.sort((a, b) => (b.comprobante ? 1 : 0) - (a.comprobante ? 1 : 0));

    setPendientes(lista);
    setCargando(false);
  }

  async function confirmar(grupoId) {
    setProcesando(grupoId);

    await supabase
      .from("boletos")
      .update({ estado: "pagado", pagado_en: new Date().toISOString() })
      .eq("grupo_compra", grupoId);

    setProcesando(null);
    cargarPendientes(rifaActiva);
  }

  async function liberar(grupoId) {
    if (!confirm("Liberar estos boletos?")) return;

    setProcesando(grupoId);

    await supabase
      .from("boletos")
      .update({
        estado: "disponible",
        cliente_id: null,
        grupo_compra: null,
        comprobante_url: null,
        apartado_en: null,
      })
      .eq("grupo_compra", grupoId);

    setProcesando(null);
    cargarPendientes(rifaActiva);
  }

  async function salir() {
    await supabase.auth.signOut();
    router.push("/admin");
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const conComprobante = pendientes.filter((p) => p.comprobante).length;

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <div className="flex items-center justify-between">
          <h1
            className="text-xl text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            PANEL ADMIN
          </h1>
          <button
            onClick={salir}
            className="rounded-lg border border-pergamino/40 px-3 py-1 text-xs text-pergamino"
          >
            Salir
          </button>
        </div>
        <div className="mt-2 flex gap-3">
          <Link href="/admin/rifas" className="text-xs text-oro underline">
            Gestionar rifas
          </Link>
          <Link href="/admin/ganador" className="text-xs text-oro underline">
            Ganador
          </Link>
          <Link href="/" className="text-xs text-pergamino/60">
            Ver sitio publico
          </Link>
        </div>
      </header>

      <section className="px-4 pt-4">
        <label className="block text-sm font-semibold text-mezquite">
          Rifa
        </label>
        <select
          value={rifaActiva}
          onChange={(e) => setRifaActiva(e.target.value)}
          className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
        >
          {rifas.map((r) => (
            <option key={r.id} value={r.id}>
              {r.titulo}
            </option>
          ))}
        </select>
      </section>

      <section className="px-4 pt-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-mezquite">Pagos pendientes</h2>
          <span className="rounded-full bg-cuero px-3 py-1 text-xs font-bold text-white">
            {conComprobante} con comprobante
          </span>
        </div>

        {cargando && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Cargando...
          </p>
        )}

        {!cargando && pendientes.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            No hay boletos apartados en esta rifa.
          </p>
        )}

        {pendientes.map((p) => (
          <div key={p.id} className="mb-3 rounded-2xl bg-white p-4">
            {p.comprobante ? (
              <a
                href={p.comprobante}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-3 block overflow-hidden rounded-xl"
              >
                <img
                  src={p.comprobante}
                  alt="Comprobante"
                  className="h-40 w-full object-cover"
                />
              </a>
            ) : (
              <div className="mb-3 rounded-xl bg-oro/20 p-3 text-center text-sm text-mezquite">
                Sin comprobante todavia
              </div>
            )}

            <p className="font-bold text-mezquite">
              {p.cliente?.nombre} {p.cliente?.apellidos}
            </p>
            <p className="text-sm text-mezquite/60">{p.cliente?.estado}</p>
            <p className="text-sm text-mezquite/60">{p.cliente?.telefono}</p>

            <div className="mt-2 flex flex-wrap gap-1">
              {p.numeros.map((n) => (
                <span
                  key={n}
                  className="rounded bg-apartado px-2 py-1 text-xs font-bold text-white"
                >
                  {n}
                </span>
              ))}
            </div>

            {p.total !== null && (
              <p className="mt-2 text-lg font-bold text-cuero">
                Total: {p.total}
              </p>
            )}

            <div className="mt-3 flex gap-2">
              <button
                onClick={() => confirmar(p.id)}
                disabled={procesando === p.id}
                className="flex-1 rounded-xl bg-pagado py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {procesando === p.id ? "..." : "CONFIRMAR PAGO"}
              </button>
              <button
                onClick={() => liberar(p.id)}
                disabled={procesando === p.id}
                className="rounded-xl border border-oxido px-4 py-3 text-sm font-bold text-oxido disabled:opacity-50"
              >
                Liberar
              </button>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}