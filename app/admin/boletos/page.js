"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const ETIQUETAS = {
  disponible: { texto: "Disponible", clase: "text-mezquite/60" },
  apartado: { texto: "Apartado", clase: "text-apartado" },
  pagado: { texto: "Pagado", clase: "text-pagado" },
};

export default function InspectorBoletos() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [rifaActiva, setRifaActiva] = useState("");
  const [numero, setNumero] = useState("");
  const [boleto, setBoleto] = useState(null);
  const [verTelefono, setVerTelefono] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push("/admin");
      else {
        setAutorizado(true);
        cargarRifas();
      }
    });
  }, [router]);

  async function cargarRifas() {
    const { data } = await supabase
      .from("rifas")
      .select("id, titulo, folio, numero_final")
      .order("creada_en", { ascending: false });

    setRifas(data || []);
    if (data && data.length > 0) setRifaActiva(data[0].id);
  }

  async function buscar() {
    if (numero === "") {
      setAviso("Escribe un numero de boleto.");
      return;
    }

    setCargando(true);
    setAviso("");
    setBoleto(null);
    setVerTelefono(false);

    const { data } = await supabase
      .from("boletos")
      .select(
        "id, numero, estado, grupo_compra, folio_compra, comprobante_url, apartado_en, pagado_en, expira_en, clientes(nombre, apellidos, estado, telefono)"
      )
      .eq("rifa_id", rifaActiva)
      .eq("numero", Number(numero))
      .maybeSingle();

    setCargando(false);

    if (!data) {
      setAviso("Ese numero no existe en esta rifa.");
      return;
    }

    setBoleto(data);
  }

  async function corregir(nuevoEstado) {
    const textos = {
      disponible:
        "Liberar este boleto? Se borrara el cliente, folio y comprobante.",
      apartado: "Marcar como apartado? Se quitara la confirmacion de pago.",
      pagado: "Marcar como pagado?",
    };

    if (!confirm(textos[nuevoEstado])) return;

    setCargando(true);

    const { error } = await supabase.rpc("corregir_boleto", {
      p_boleto_id: boleto.id,
      p_nuevo_estado: nuevoEstado,
    });

    setCargando(false);

    if (error) {
      setAviso("No se pudo corregir: " + error.message);
      return;
    }

    setAviso("Boleto actualizado.");
    buscar();
  }

  function ocultarTelefono(tel) {
    if (!tel) return "";
    return "***-***-" + tel.slice(-4);
  }

  function fechaHora(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const rifa = rifas.find((r) => r.id === rifaActiva);
  const digitos = String(rifa?.numero_final ?? 999).length;
  const etiqueta = boleto ? ETIQUETAS[boleto.estado] : null;

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <h1
          className="text-xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          INSPECTOR DE BOLETOS
        </h1>
        <Link
          href="/admin/panel"
          className="mt-1 block text-xs text-pergamino/60"
        >
          Volver al panel
        </Link>
      </header>

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4">
          <label className="block text-sm font-semibold text-mezquite">
            Rifa
          </label>
          <select
            value={rifaActiva}
            onChange={(e) => {
              setRifaActiva(e.target.value);
              setBoleto(null);
              setAviso("");
            }}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          >
            {rifas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.folio ? `No. ${String(r.folio).padStart(3, "0")} · ` : ""}
                {r.titulo}
              </option>
            ))}
          </select>

          <label className="block text-sm font-semibold text-mezquite">
            Numero de boleto
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && buscar()}
              placeholder="Ej. 345"
              className="flex-1 rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <button
              onClick={buscar}
              disabled={cargando}
              className="rounded-xl bg-cuero px-5 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {cargando ? "..." : "Buscar"}
            </button>
          </div>

          {aviso && (
            <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
              {aviso}
            </p>
          )}
        </div>
      </section>

      {boleto && (
        <section className="px-4 pt-4">
          <div className="rounded-2xl bg-white p-5">
            <p className="text-center text-xs text-mezquite/60">Boleto</p>
            <p
              className="text-center text-4xl text-cuero"
              style={{ fontFamily: "var(--font-rye)" }}
            >
              {String(boleto.numero).padStart(digitos, "0")}
            </p>
            <p className={`mt-1 text-center font-bold ${etiqueta.clase}`}>
              {etiqueta.texto}
            </p>

            {boleto.clientes ? (
              <div className="mt-4 space-y-2 border-t border-pergamino pt-4">
                <div>
                  <p className="text-xs text-mezquite/60">Comprador</p>
                  <p className="font-bold text-mezquite">
                    {boleto.clientes.nombre} {boleto.clientes.apellidos}
                  </p>
                  <p className="text-sm text-mezquite/70">
                    {boleto.clientes.estado}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-mezquite/60">Telefono</p>
                  <div className="flex items-center gap-3">
                    <p className="font-mono text-mezquite">
                      {verTelefono
                        ? boleto.clientes.telefono
                        : ocultarTelefono(boleto.clientes.telefono)}
                    </p>
                    <button
                      onClick={() => setVerTelefono(!verTelefono)}
                      className="rounded-lg border border-cuero px-3 py-1 text-xs font-bold text-cuero"
                    >
                      {verTelefono ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>
                </div>

                {boleto.folio_compra && (
                  <div>
                    <p className="text-xs text-mezquite/60">Folio de pago</p>
                    <p className="font-mono text-lg font-bold text-cuero">
                      {boleto.folio_compra}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs text-mezquite/60">Apartado el</p>
                  <p className="text-sm text-mezquite">
                    {fechaHora(boleto.apartado_en)}
                  </p>
                </div>

                {boleto.pagado_en && (
                  <div>
                    <p className="text-xs text-mezquite/60">Confirmado el</p>
                    <p className="text-sm text-mezquite">
                      {fechaHora(boleto.pagado_en)}
                    </p>
                  </div>
                )}

                {boleto.estado === "apartado" && boleto.expira_en && (
                  <div>
                    <p className="text-xs text-mezquite/60">Vence el</p>
                    <p className="text-sm text-mezquite">
                      {fechaHora(boleto.expira_en)}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs text-mezquite/60">Comprobante</p>
                  {boleto.comprobante_url ? (
                    <button
                      onClick={() =>
                        window.open(boleto.comprobante_url, "_blank")
                      }
                      className="mt-1 block w-full overflow-hidden rounded-xl"
                    >
                      <img
                        src={boleto.comprobante_url}
                        alt="Comprobante"
                        className="h-40 w-full object-cover"
                      />
                    </button>
                  ) : (
                    <p className="text-sm font-semibold text-oxido">
                      Sin comprobante
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 border-t border-pergamino pt-4 text-center text-sm text-mezquite/60">
                Este boleto no ha sido comprado.
              </p>
            )}

            <div className="mt-5 border-t border-pergamino pt-4">
              <p className="mb-2 text-sm font-semibold text-mezquite">
                Corregir estado
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => corregir("disponible")}
                  disabled={cargando || boleto.estado === "disponible"}
                  className="rounded-xl border-2 border-gray-300 bg-disponible py-3 text-xs font-bold text-mezquite transition active:scale-95 disabled:opacity-40"
                >
                  Disponible
                </button>
                <button
                  onClick={() => corregir("apartado")}
                  disabled={
                    cargando ||
                    boleto.estado === "apartado" ||
                    !boleto.clientes
                  }
                  className="rounded-xl bg-apartado py-3 text-xs font-bold text-white transition active:scale-95 disabled:opacity-40"
                >
                  Apartado
                </button>
                <button
                  onClick={() => corregir("pagado")}
                  disabled={
                    cargando || boleto.estado === "pagado" || !boleto.clientes
                  }
                  className="rounded-xl bg-pagado py-3 text-xs font-bold text-white transition active:scale-95 disabled:opacity-40"
                >
                  Pagado
                </button>
              </div>
              <p className="mt-2 text-xs text-mezquite/50">
                Liberar borra el cliente, folio y comprobante de este boleto.
              </p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}