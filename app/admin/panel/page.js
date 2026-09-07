"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { calcularTotal } from "@/lib/precios";

function hace(iso) {
  if (!iso) return "";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const dias = Math.round(hrs / 24);
  if (dias < 30) return `hace ${dias} d`;
  return new Date(iso).toLocaleDateString("es-MX");
}
export default function PanelAdmin() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [rifaActiva, setRifaActiva] = useState("");
  const [pendientes, setPendientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(null);

  const [folioBusca, setFolioBusca] = useState("");
  const [resultado, setResultado] = useState(null);
  const [avisoBusca, setAvisoBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
 
  const [metricas, setMetricas] = useState(null);
  const [topRifas, setTopRifas] = useState([]);
  const [actividad, setActividad] = useState([]);
  const [ventasDia, setVentasDia] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.push("/admin");
      } else {
        setAutorizado(true);
        cargarRifas();
        cargarMetricas();
        cargarTablas();
      }
    });
  }, [router]);

  async function cargarRifas() {
    const { data } = await supabase
      .from("rifas")
      .select("id, titulo, folio")
      .order("creada_en", { ascending: false });

    setRifas(data || []);
    if (data && data.length > 0) setRifaActiva(data[0].id);
    setCargando(false);
  }

  useEffect(() => {
    if (rifaActiva) cargarPendientes(rifaActiva);
  }, [rifaActiva]);

  async function cargarMetricas() {
    const { data: activas } = await supabase
      .from("rifas")
      .select("id")
      .eq("finalizada", false);

    const ids = (activas || []).map((r) => r.id);

    if (ids.length === 0) {
      setMetricas({ cobrado: 0, pagados: 0, porRevisar: 0, clientes: 0 });
      return;
    }

    const { data: bols } = await supabase
      .from("boletos")
      .select("estado, grupo_compra, comprobante_url, rifa_id")
      .in("rifa_id", ids)
      .not("grupo_compra", "is", null);

    const { data: todosPrecios } = await supabase
      .from("precios_volumen")
      .select("rifa_id, cantidad, precio_total")
      .in("rifa_id", ids);

    const porGrupo = {};
    (bols || []).forEach((b) => {
      if (!porGrupo[b.grupo_compra]) {
        porGrupo[b.grupo_compra] = {
          estado: b.estado,
          comprobante: b.comprobante_url,
          rifaId: b.rifa_id,
          cantidad: 0,
        };
      }
      porGrupo[b.grupo_compra].cantidad++;
    });

    let cobrado = 0;
    let porRevisar = 0;

    Object.values(porGrupo).forEach((g) => {
      const preciosRifa = (todosPrecios || []).filter(
        (p) => p.rifa_id === g.rifaId
      );
      if (g.estado === "pagado") {
        cobrado += calcularTotal(g.cantidad, preciosRifa) || 0;
      } else if (g.comprobante) {
        porRevisar++;
      }
    });

    const pagados = (bols || []).filter((b) => b.estado === "pagado").length;

    const { count: clientes } = await supabase
      .from("clientes")
      .select("id", { count: "exact", head: true });

    setMetricas({ cobrado, pagados, porRevisar, clientes: clientes || 0 });
  }

    async function cargarTablas() {
    const { data: todasRifas } = await supabase
      .from("rifas")
      .select("id, titulo, folio, finalizada")
      .order("creada_en", { ascending: false });

    const ids = (todasRifas || []).map((r) => r.id);

    if (ids.length === 0) {
      setTopRifas([]);
      setActividad([]);
      return;
    }

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "estado, grupo_compra, folio_compra, rifa_id, apartado_en, pagado_en"
      )
      .in("rifa_id", ids)
      .not("grupo_compra", "is", null);

    const { data: todosPrecios } = await supabase
      .from("precios_volumen")
      .select("rifa_id, cantidad, precio_total")
      .in("rifa_id", ids);

    const porRifa = {};
    const porGrupo = {};

    (bols || []).forEach((b) => {
      if (!porRifa[b.rifa_id]) {
        porRifa[b.rifa_id] = { pagados: 0, ventas: 0 };
      }
      if (b.estado === "pagado") porRifa[b.rifa_id].pagados++;

      if (!porGrupo[b.grupo_compra]) {
        porGrupo[b.grupo_compra] = {
          estado: b.estado,
          rifaId: b.rifa_id,
          folio: b.folio_compra,
          apartadoEn: b.apartado_en,
          pagadoEn: b.pagado_en,
          cantidad: 0,
        };
      }
      porGrupo[b.grupo_compra].cantidad++;
    });

    Object.values(porGrupo).forEach((g) => {
      if (g.estado !== "pagado") return;
      const preciosRifa = (todosPrecios || []).filter(
        (p) => p.rifa_id === g.rifaId
      );
      porRifa[g.rifaId].ventas += calcularTotal(g.cantidad, preciosRifa) || 0;
    });

    const top = (todasRifas || [])
      .map((r) => ({
        titulo: r.titulo,
        folio: r.folio,
        finalizada: r.finalizada,
        pagados: porRifa[r.id]?.pagados || 0,
        ventas: porRifa[r.id]?.ventas || 0,
      }))
      .filter((r) => r.pagados > 0)
      .sort((a, b) => b.ventas - a.ventas)
      .slice(0, 5);

    setTopRifas(top);

    const eventos = [];
    const nombreRifa = {};
    (todasRifas || []).forEach((r) => (nombreRifa[r.id] = r.titulo));

    Object.values(porGrupo).forEach((g) => {
      if (g.apartadoEn) {
        eventos.push({
          tipo: "apartado",
          cuando: g.apartadoEn,
          folio: g.folio,
          rifa: nombreRifa[g.rifaId],
          cantidad: g.cantidad,
        });
      }
      if (g.pagadoEn) {
        eventos.push({
          tipo: "pagado",
          cuando: g.pagadoEn,
          folio: g.folio,
          rifa: nombreRifa[g.rifaId],
          cantidad: g.cantidad,
        });
      }
    });

    const { data: ultimosClientes } = await supabase
      .from("clientes")
      .select("nombre, apellidos, creado_en")
      .order("creado_en", { ascending: false })
      .limit(5);

    (ultimosClientes || []).forEach((c) => {
      eventos.push({
        tipo: "cliente",
        cuando: c.creado_en,
        nombre: `${c.nombre} ${c.apellidos}`,
      });
    });

       eventos.sort((a, b) => new Date(b.cuando) - new Date(a.cuando));
    setActividad(eventos.slice(0, 8));

    const dias = [];
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    for (let i = 13; i >= 0; i--) {
      const d = new Date(hoy);
      d.setDate(d.getDate() - i);
      dias.push({ fecha: d, monto: 0 });
    }

    Object.values(porGrupo).forEach((g) => {
      if (g.estado !== "pagado" || !g.pagadoEn) return;

      const cuando = new Date(g.pagadoEn);
      cuando.setHours(0, 0, 0, 0);

      const dia = dias.find((x) => x.fecha.getTime() === cuando.getTime());
      if (!dia) return;

      const preciosRifa = (todosPrecios || []).filter(
        (p) => p.rifa_id === g.rifaId
      );
      dia.monto += calcularTotal(g.cantidad, preciosRifa) || 0;
    });

    setVentasDia(dias);
  }

  async function cargarPendientes(rifaId) {
    setCargando(true);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, grupo_compra, folio_compra, comprobante_url, comprobante_en, clientes(nombre, apellidos, estado, telefono)"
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
          folioPago: b.folio_compra,
          cliente: b.clientes,
          comprobante: b.comprobante_url,
          comprobanteEn: b.comprobante_en,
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

  async function buscarFolio() {
    const f = parseInt(folioBusca, 10);

    if (!f) {
      setAvisoBusca("Escribe un folio valido.");
      return;
    }

    setBuscando(true);
    setAvisoBusca("");
    setResultado(null);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, estado, grupo_compra, folio_compra, comprobante_url, rifa_id, clientes(nombre, apellidos, estado, telefono), rifas(titulo, folio)"
      )
      .eq("folio_compra", f)
      .order("numero");

    setBuscando(false);

    if (!bols || bols.length === 0) {
      setAvisoBusca("No existe ninguna compra con ese folio.");
      return;
    }

    const { data: precios } = await supabase
      .from("precios_volumen")
      .select("cantidad, precio_total")
      .eq("rifa_id", bols[0].rifa_id);

    setResultado({
      id: bols[0].grupo_compra,
      folioPago: f,
      cliente: bols[0].clientes,
      rifaTitulo: bols[0].rifas?.titulo ?? "Rifa",
      rifaFolio: bols[0].rifas?.folio ?? null,
      comprobante: bols[0].comprobante_url,
      estado: bols[0].estado,
      numeros: bols.map((b) => b.numero),
      total: calcularTotal(bols.length, precios),
    });
  }

  async function confirmar(grupoId) {
    const g =
      pendientes.find((p) => p.id === grupoId) ||
      (resultado && resultado.id === grupoId ? resultado : null);

    const nombre = g?.cliente
      ? `${g.cliente.nombre} ${g.cliente.apellidos}`
      : "este cliente";
    const monto = g?.total != null ? `$${g.total}` : "";
    const folio = g?.folioPago ? `folio ${g.folioPago}` : "";

    if (
      !confirm(
        `Confirmar el pago de ${nombre}?\n${folio} ${monto}\n\nRevisa que el deposito ya este en tu cuenta. Esto no se puede deshacer.`
      )
    )
      return;

    setProcesando(grupoId);

    await supabase
      .from("boletos")
      .update({ estado: "pagado", pagado_en: new Date().toISOString() })
      .eq("grupo_compra", grupoId);

        setProcesando(null);
    cargarPendientes(rifaActiva);
    cargarMetricas();
    cargarTablas();
    if (resultado && resultado.id === grupoId) buscarFolio();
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
        folio_compra: null,
        comprobante_url: null,
        apartado_en: null,
        expira_en: null,
      })
      .eq("grupo_compra", grupoId);

    setProcesando(null);
    setResultado(null);
    cargarPendientes(rifaActiva);
    cargarMetricas();
  }

  async function revertirPago(grupoId) {
    const g = resultado && resultado.id === grupoId ? resultado : null;

    const nombre = g?.cliente
      ? `${g.cliente.nombre} ${g.cliente.apellidos}`
      : "este cliente";

    if (
      !confirm(
        `Revertir el pago de ${nombre}?\n\nLos boletos regresan a APARTADO. Usalo solo si confirmaste por error.`
      )
    )
      return;

    setProcesando(grupoId);

    await supabase
      .from("boletos")
      .update({ estado: "apartado", pagado_en: null })
      .eq("grupo_compra", grupoId);

    setProcesando(null);
    cargarPendientes(rifaActiva);
    cargarMetricas();
    if (resultado && resultado.id === grupoId) buscarFolio();
  }

  function abrirComprobante(url) {
    window.open(url, "_blank");
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const conComprobante = pendientes.filter((p) => p.comprobante).length;

  function TarjetaCompra({ p, mostrarEstado }) {
    return (
      <div className="mb-3 rounded-2xl bg-white p-4">
        {p.comprobante ? (
          <button
            onClick={() => abrirComprobante(p.comprobante)}
            className="mb-3 block w-full overflow-hidden rounded-xl"
          >
            <img
              src={p.comprobante}
              alt="Comprobante"
              className="h-40 w-full object-cover"
            />
          </button>
        ) : (
          <div className="mb-3 rounded-xl bg-oro/20 p-3 text-center text-sm text-mezquite">
            Sin comprobante todavia
          </div>
        )}

        {p.comprobanteEn && (
          <p className="mb-2 text-xs text-mezquite/60">
            Comprobante recibido:{" "}
            {new Date(p.comprobanteEn).toLocaleString("es-MX")}
          </p>
        )}

        <div className="mb-2 flex items-start justify-between">
          <div>
            <p className="font-bold text-mezquite">
              {p.cliente?.nombre} {p.cliente?.apellidos}
            </p>
            <p className="text-sm text-mezquite/60">{p.cliente?.estado}</p>
            <p className="font-mono text-sm text-mezquite/60">
              {p.cliente?.telefono}
            </p>
          </div>

          {p.folioPago && (
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wide text-mezquite/40">
                Folio
              </p>
              <p className="font-mono text-lg font-bold text-cuero">
                {p.folioPago}
              </p>
            </div>
          )}
        </div>

        {p.rifaTitulo && (
          <p className="mb-2 text-sm text-mezquite/70">
            {p.rifaFolio ? `No. ${String(p.rifaFolio).padStart(3, "0")} · ` : ""}
            {p.rifaTitulo}
          </p>
        )}

        <div className="flex flex-wrap gap-1">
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
          <p className="mt-2 text-lg font-bold text-cuero">Total: ${p.total}</p>
        )}

        {mostrarEstado && (
          <p
            className={`mt-2 text-sm font-bold ${
              p.estado === "pagado" ? "text-pagado" : "text-apartado"
            }`}
          >
            {p.estado === "pagado" ? "Ya confirmado" : "Pendiente de pago"}
          </p>
        )}

        {p.estado === "pagado" && (
          <button
            onClick={() => revertirPago(p.id)}
            disabled={procesando === p.id}
            className="mt-3 w-full rounded-xl border border-oxido py-2 text-xs font-bold text-oxido transition active:scale-95 disabled:opacity-50"
          >
            {procesando === p.id ? "..." : "REVERTIR PAGO (confirme por error)"}
          </button>
        )}

        {p.estado !== "pagado" && (
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => confirmar(p.id)}
              disabled={procesando === p.id}
              className="flex-1 rounded-xl bg-pagado py-3 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {procesando === p.id ? "..." : "CONFIRMAR PAGO"}
            </button>
            <button
              onClick={() => liberar(p.id)}
              disabled={procesando === p.id}
              className="rounded-xl border border-oxido px-4 py-3 text-sm font-bold text-oxido transition active:scale-95 disabled:opacity-50"
            >
              Liberar
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="px-4 pt-5">
        <h1 className="text-2xl font-bold text-mezquite">Inicio</h1>
        <p className="mt-1 text-sm text-mezquite/60">
          Tus numeros del dia y los pagos por revisar
        </p>
      </header>

      {metricas && (
        <section className="px-4 pt-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-pagado/20 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-mezquite/50">
                Cobrado
              </p>
              <p className="mt-1 text-2xl font-bold text-pagado">
                ${metricas.cobrado.toLocaleString("es-MX")}
              </p>
              <p className="mt-1 text-xs text-mezquite/50">Rifas activas</p>
            </div>

            <div className="rounded-2xl border border-cuero/20 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-mezquite/50">
                Boletos pagados
              </p>
              <p className="mt-1 text-2xl font-bold text-cuero">
                {metricas.pagados.toLocaleString("es-MX")}
              </p>
              <p className="mt-1 text-xs text-mezquite/50">Rifas activas</p>
            </div>

            <div
              className={`rounded-2xl border bg-white p-4 ${
                metricas.porRevisar > 0 ? "border-oro" : "border-mezquite/10"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-mezquite/50">
                Por revisar
              </p>
              <p
                className={`mt-1 text-2xl font-bold ${
                  metricas.porRevisar > 0 ? "text-oxido" : "text-mezquite/40"
                }`}
              >
                {metricas.porRevisar}
              </p>
              <p className="mt-1 text-xs text-mezquite/50">Comprobantes</p>
            </div>

            <div className="rounded-2xl border border-mezquite/10 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-mezquite/50">
                Clientes
              </p>
              <p className="mt-1 text-2xl font-bold text-mezquite">
                {metricas.clientes.toLocaleString("es-MX")}
              </p>
              <p className="mt-1 text-xs text-mezquite/50">Registrados</p>
            </div>
          </div>

          <Link
            href="/admin/rifas"
            className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-cuero py-4 text-sm font-bold text-white transition active:scale-95 lg:w-64"
          >
            + NUEVA RIFA
          </Link>
        </section>
      )}

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4 lg:max-w-md">
          <label className="block text-sm font-semibold text-mezquite">
            Buscar por folio de pago
          </label>
          <div className="mt-2 flex gap-2">
            <input
              type="number"
              value={folioBusca}
              onChange={(e) => setFolioBusca(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && buscarFolio()}
              placeholder="Ej. 1042"
              className="flex-1 rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <button
              onClick={buscarFolio}
              disabled={buscando}
              className="rounded-xl bg-cuero px-5 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {buscando ? "..." : "Buscar"}
            </button>
          </div>

          {avisoBusca && (
            <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
              {avisoBusca}
            </p>
          )}
        </div>
      </section>

      {resultado && (
        <section className="px-4 pt-4 lg:max-w-md">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold text-mezquite">Resultado</h2>
            <button
              onClick={() => {
                setResultado(null);
                setFolioBusca("");
              }}
              className="text-xs text-mezquite/60 underline"
            >
              Limpiar
            </button>
          </div>
          <TarjetaCompra p={resultado} mostrarEstado />
        </section>
      )}

      <section className="px-4 pt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-mezquite">Pagos pendientes</h2>
          <div className="flex items-center gap-2">
            <select
              value={rifaActiva}
              onChange={(e) => setRifaActiva(e.target.value)}
              className="rounded-xl border border-cuero/30 bg-white px-3 py-2 text-sm text-mezquite outline-none focus:border-cuero"
            >
              {rifas.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.folio ? `No. ${String(r.folio).padStart(3, "0")} · ` : ""}
                  {r.titulo}
                </option>
              ))}
            </select>
            <span className="rounded-full bg-cuero px-3 py-1.5 text-xs font-bold text-white">
              {conComprobante} con comprobante
            </span>
          </div>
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

               <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {pendientes.map((p) => (
            <TarjetaCompra key={p.id} p={p} />
          ))}
        </div>
      </section>

      {ventasDia.length > 0 && (
        <section className="px-4 pt-6">
          <div className="rounded-2xl bg-white p-4">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-mezquite">
                Ventas por dia
              </h2>
              <span className="text-xs text-mezquite/50">
                Ultimos 14 dias · $
                {ventasDia
                  .reduce((s, d) => s + d.monto, 0)
                  .toLocaleString("es-MX")}
              </span>
            </div>

            <div className="flex h-40 items-end gap-1">
              {ventasDia.map((d, i) => {
                const maximo = Math.max(...ventasDia.map((x) => x.monto), 1);
                const alto = Math.round((d.monto / maximo) * 100);
                const esHoy = i === ventasDia.length - 1;

                return (
                  <div
                    key={i}
                    className="group relative flex flex-1 flex-col items-center justify-end"
                  >
                    {d.monto > 0 && (
                      <span className="mb-1 hidden text-[10px] font-bold text-cuero lg:block">
                        ${d.monto >= 1000 ? Math.round(d.monto / 1000) + "k" : d.monto}
                      </span>
                    )}
                    <div
                      className={`w-full rounded-t transition-all ${
                        esHoy ? "bg-oro" : "bg-cuero/70"
                      }`}
                      style={{ height: `${Math.max(alto, 2)}%` }}
                      title={`$${d.monto.toLocaleString("es-MX")}`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-2 flex gap-1">
              {ventasDia.map((d, i) => (
                <span
                  key={i}
                  className="flex-1 text-center text-[9px] text-mezquite/40"
                >
                  {d.fecha.getDate()}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-4 px-4 pt-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 text-lg font-bold text-mezquite">Top rifas</h2>

          {topRifas.length === 0 ? (
            <p className="text-sm text-mezquite/50">
              Todavia no hay ventas registradas.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-pergamino text-left text-xs uppercase tracking-wide text-mezquite/50">
                  <th className="pb-2 font-semibold">Rifa</th>
                  <th className="pb-2 text-right font-semibold">Boletos</th>
                  <th className="pb-2 text-right font-semibold">Ventas</th>
                </tr>
              </thead>
              <tbody>
                {topRifas.map((r, i) => (
                  <tr key={i} className="border-b border-pergamino/50">
                    <td className="py-2 pr-2">
                      <span className="font-semibold text-mezquite">
                        {r.folio
                          ? `No. ${String(r.folio).padStart(3, "0")} · `
                          : ""}
                        {r.titulo}
                      </span>
                      {r.finalizada && (
                        <span className="ml-1 text-xs text-mezquite/40">
                          (sorteada)
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right text-mezquite/70">
                      {r.pagados}
                    </td>
                    <td className="py-2 text-right font-bold text-cuero">
                      ${r.ventas.toLocaleString("es-MX")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 text-lg font-bold text-mezquite">
            Actividad reciente
          </h2>

          {actividad.length === 0 ? (
            <p className="text-sm text-mezquite/50">
              Todavia no hay movimientos.
            </p>
          ) : (
            <div className="space-y-3">
              {actividad.map((a, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between gap-3 border-b border-pergamino/50 pb-2 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-mezquite">
                      {a.tipo === "pagado" && "Pago confirmado"}
                      {a.tipo === "apartado" && "Boletos apartados"}
                      {a.tipo === "cliente" && "Cliente registrado"}
                    </p>
                    <p className="truncate text-xs text-mezquite/60">
                      {a.tipo === "cliente"
                        ? a.nombre
                        : `${a.folio ? "Folio " + a.folio + " · " : ""}${
                            a.cantidad
                          } ${a.cantidad === 1 ? "boleto" : "boletos"}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-mezquite/40">
                    {hace(a.cuando)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}