"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import SubirComprobante from "@/app/components/SubirComprobante";

const PAGOS = [
  {
    tipo: "Transferencia bancaria",
    titular: "Yarib Avila",
    banco: "CAMBIAR POR TU BANCO",
    numero: "0000 0000 0000 0000",
    etiqueta: "CLABE",
  },
  {
    tipo: "Deposito en tienda",
    titular: "Gustavo Avila",
    banco: "CAMBIAR POR TU BANCO",
    numero: "0000 0000 0000 0000",
    etiqueta: "Tarjeta",
  },
];

function calcularTotal(cantidad, precios) {
  if (!precios || precios.length === 0) return null;

  const exacto = precios.find((p) => p.cantidad === cantidad);
  if (exacto) return Number(exacto.precio_total);

  const unitario = precios.find((p) => p.cantidad === 1);
  return unitario ? Number(unitario.precio_total) * cantidad : null;
}

function Contenido() {
  const params = useSearchParams();
  const telInicial = params.get("tel") || "";

  const [telefono, setTelefono] = useState(telInicial);
  const [cliente, setCliente] = useState(null);
  const [compras, setCompras] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");

  async function buscar(numero) {
    const limpio = (numero ?? telefono).replace(/\D/g, "");

    if (limpio.length !== 10) {
      setAviso("Escribe los 10 digitos de tu WhatsApp.");
      return;
    }

    setCargando(true);
    setAviso("");

    const { data: cli } = await supabase
      .from("clientes")
      .select("*")
      .eq("telefono", limpio)
      .maybeSingle();

    if (!cli) {
      setCliente(null);
      setCompras([]);
      setAviso("No encontramos boletos con ese numero.");
      setCargando(false);
      return;
    }

    setCliente(cli);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, estado, grupo_compra, comprobante_url, rifa_id, rifas(titulo, numero_final)"
      )
      .eq("cliente_id", cli.id)
      .order("numero");

    const rifaIds = [...new Set((bols || []).map((b) => b.rifa_id))];

    const { data: todosPrecios } = await supabase
      .from("precios_volumen")
      .select("rifa_id, cantidad, precio_total")
      .in("rifa_id", rifaIds.length > 0 ? rifaIds : [""]);

    const porGrupo = {};
    (bols || []).forEach((b) => {
      const clave = b.grupo_compra || "sin-grupo";
      if (!porGrupo[clave]) {
        porGrupo[clave] = {
          id: b.grupo_compra,
          rifaId: b.rifa_id,
          titulo: b.rifas?.titulo ?? "Rifa",
          digitos: String(b.rifas?.numero_final ?? 999).length,
          comprobante: b.comprobante_url,
          boletos: [],
        };
      }
      porGrupo[clave].boletos.push(b);
    });

    const lista = Object.values(porGrupo).map((g) => {
      const preciosRifa = (todosPrecios || []).filter(
        (p) => p.rifa_id === g.rifaId
      );
      return {
        ...g,
        total: calcularTotal(g.boletos.length, preciosRifa),
      };
    });

    setCompras(lista);
    setCargando(false);
  }

  useEffect(() => {
    if (telInicial.length === 10) buscar(telInicial);
  }, [telInicial]);

  const hayPendientes = compras.some((c) =>
    c.boletos.some((b) => b.estado === "apartado")
  );

  const totalPendiente = compras
    .filter((c) => c.boletos.some((b) => b.estado === "apartado"))
    .reduce((suma, c) => suma + (c.total || 0), 0);

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <Link href="/" className="text-sm text-pergamino/70">
          Volver
        </Link>
        <h1
          className="mt-1 text-2xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          MIS BOLETOS
        </h1>
      </header>

      <section className="px-4 pt-5">
        <label className="block text-sm font-semibold text-mezquite">
          Tu numero de WhatsApp
        </label>
        <div className="mt-2 flex gap-2">
          <input
            type="tel"
            inputMode="numeric"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="10 digitos"
            className="flex-1 rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
          <button
            onClick={() => buscar()}
            disabled={cargando}
            className="rounded-xl bg-cuero px-5 font-bold text-white disabled:opacity-50"
          >
            {cargando ? "..." : "Buscar"}
          </button>
        </div>

        {aviso && (
          <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
            {aviso}
          </p>
        )}
      </section>

      {cliente && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl bg-white p-4">
            <p className="text-xs text-mezquite/60">Comprador</p>
            <p className="text-lg font-bold text-mezquite">
              {cliente.nombre} {cliente.apellidos}
            </p>
            <p className="text-sm text-mezquite/70">{cliente.estado}</p>
          </div>
        </section>
      )}

      {hayPendientes && totalPendiente > 0 && (
        <section className="px-4 pt-4">
          <div className="rounded-2xl bg-mezquite p-4 text-center">
            <p className="text-sm text-pergamino/70">Total por pagar</p>
            <p className="text-3xl font-bold text-oro">${totalPendiente}</p>
          </div>
        </section>
      )}

      {compras.map((c, i) => {
        const pendiente = c.boletos.some((b) => b.estado === "apartado");

        return (
          <section key={i} className="px-4 pt-4">
            <div className="rounded-2xl bg-white p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-bold text-mezquite">{c.titulo}</h2>
                <span className="text-xs text-mezquite/50">
                  Compra {i + 1}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {c.boletos.map((b) => (
                  <span
                    key={b.numero}
                    className={`rounded-lg px-3 py-2 text-sm font-bold ${
                      b.estado === "pagado"
                        ? "bg-pagado text-white"
                        : "bg-apartado text-white"
                    }`}
                  >
                    {String(b.numero).padStart(c.digitos, "0")}
                  </span>
                ))}
              </div>

              {c.total !== null && (
                <div className="mt-3 flex items-center justify-between border-t border-pergamino pt-3">
                  <span className="text-sm text-mezquite/70">
                    {c.boletos.length}{" "}
                    {c.boletos.length === 1 ? "boleto" : "boletos"}
                  </span>
                  <span className="text-xl font-bold text-cuero">
                    ${c.total}
                  </span>
                </div>
              )}

              {pendiente && c.id && (
                <div className="mt-3">
                  <SubirComprobante
                    grupo={c}
                    alSubir={() => buscar(cliente.telefono)}
                  />
                </div>
              )}

              {!pendiente && (
                <p className="mt-3 text-sm font-bold text-pagado">
                  Boletos confirmados
                </p>
              )}
            </div>
          </section>
        );
      })}

      {hayPendientes && (
        <section className="px-4 pt-6">
          <h2 className="mb-2 text-lg font-bold text-mezquite">
            Metodos de pago
          </h2>

          {PAGOS.map((p, i) => (
            <div key={i} className="mb-3 rounded-2xl bg-white p-4">
              <p className="font-bold text-cuero">{p.tipo}</p>
              <div className="mt-2 space-y-1 text-sm text-mezquite">
                <p>
                  <span className="text-mezquite/60">Titular: </span>
                  {p.titular}
                </p>
                <p>
                  <span className="text-mezquite/60">Banco: </span>
                  {p.banco}
                </p>
                <p>
                  <span className="text-mezquite/60">{p.etiqueta}: </span>
                  <span className="font-bold">{p.numero}</span>
                </p>
              </div>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

export default function MisBoletos() {
  return (
    <Suspense fallback={<div className="p-6">Cargando...</div>}>
      <Contenido />
    </Suspense>
  );
}