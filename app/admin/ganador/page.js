"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ModuloGanador() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [rifaActiva, setRifaActiva] = useState("");
  const [numero, setNumero] = useState("");
  const [fechaResultado, setFechaResultado] = useState("");
  const [referencia, setReferencia] = useState("");
  const [numeroCompleto, setNumeroCompleto] = useState("");
  const [resultado, setResultado] = useState(null);
  const [verTelefono, setVerTelefono] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [modoLimpio, setModoLimpio] = useState(false);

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
    const { data } = await supabase
      .from("rifas")
      .select("*")
      .order("creada_en", { ascending: false });

    setRifas(data || []);
    if (data && data.length > 0) setRifaActiva(data[0].id);
  }

  async function buscar() {
    if (numero === "") {
      setAviso("Escribe el numero ganador.");
      return;
    }

    setCargando(true);
    setAviso("");
    setResultado(null);
    setVerTelefono(false);

    const { data } = await supabase
      .from("boletos")
      .select("numero, estado, clientes(id, nombre, apellidos, estado, telefono)")
      .eq("rifa_id", rifaActiva)
      .eq("numero", Number(numero))
      .maybeSingle();

    setCargando(false);

    if (!data) {
      setAviso("Ese numero no existe en esta rifa.");
      return;
    }

       if (!data.clientes) {
      const regla = rifa?.regla_no_vendido || "nueva_fecha";
      setAviso(
        regla === "siguiente_premio"
          ? "BOLETO NO VENDIDO. La regla de esta rifa es pasar al siguiente premio del sorteo. Busca el numero del segundo lugar."
          : "BOLETO NO VENDIDO. La regla de esta rifa es hacer un nuevo sorteo en otra fecha. Anuncia la nueva fecha a tus participantes."
      );
      return;
    }

    setResultado(data);
  }

  async function registrarGanador() {
    if (!fechaResultado) {
      setAviso("Escribe la fecha en que se realizo el sorteo.");
      return;
    }

    if (!confirm("Registrar este ganador y finalizar la rifa?")) return;

    setCargando(true);

    const nombrePublico = `${enmascarar(resultado.clientes.nombre)} ${enmascarar(
      resultado.clientes.apellidos
    )}`;

    const { error } = await supabase
      .from("rifas")
      .update({
        boleto_ganador: Number(numero),
        cliente_ganador_id: resultado.clientes.id,
        ganador_nombre: nombrePublico,
        fecha_resultado: fechaResultado,
        sorteo_referencia: referencia.trim() || null,
        numero_completo: numeroCompleto.trim() || null,
        finalizada: true,
        activa: false,
        en_vivo: false,
        se_rifa_hoy: false,
      })
      .eq("id", rifaActiva);

    setCargando(false);

    if (error) {
      setAviso("No se pudo registrar: " + error.message);
      return;
    }

    setAviso("Ganador registrado. La rifa quedo finalizada.");
    cargar();
  }

  async function borrarRifa(id, titulo) {
    if (
      !confirm(
        `Eliminar "${titulo}" y todos sus boletos? Esto no se puede deshacer.`
      )
    )
      return;

    const { error } = await supabase.from("rifas").delete().eq("id", id);

    if (error) {
      setAviso("No se pudo eliminar: " + error.message);
      return;
    }

    setAviso("Rifa eliminada.");
    setResultado(null);
    cargar();
  }

  function enmascarar(texto) {
    if (!texto) return "";
    return texto
      .split(" ")
      .map((p) => p.charAt(0).toUpperCase() + "***")
      .join(" ");
  }

  function ocultarTelefono(tel) {
    if (!tel) return "";
    return "***-***-" + tel.slice(-4);
  }

  function soloDigitos(tel) {
    return (tel || "").replace(/\D/g, "");
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const rifa = rifas.find((r) => r.id === rifaActiva);
  const finalizadas = rifas.filter((r) => r.finalizada);
  const oculto = modoLimpio || !!rifa?.en_vivo;

  return (
    <main
      className={`min-h-screen pb-12 ${
        modoLimpio ? "fixed inset-0 z-50 overflow-y-auto bg-pergamino" : ""
      }`}
    >
      {!modoLimpio && (
        <header className="px-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-mezquite">Ganador</h1>
              <p className="mt-1 text-sm text-mezquite/60">
                Registra el resultado y finaliza la rifa
              </p>
            </div>
            <button
              onClick={() => setModoLimpio(true)}
              className="rounded-xl border-2 border-oxido px-4 py-2 text-sm font-bold text-oxido transition active:scale-95"
            >
              MODO TRANSMISION
            </button>
          </div>
        </header>
      )}

      {modoLimpio && (
        <div className="flex items-center justify-between bg-oxido px-4 py-2">
          <span className="text-xs font-bold text-white">
            MODO TRANSMISION · datos personales ocultos
          </span>
          <button
            onClick={() => setModoLimpio(false)}
            className="rounded-lg border border-white/40 px-3 py-1 text-xs font-bold text-white"
          >
            Salir
          </button>
        </div>
      )}

      {!modoLimpio && rifa?.en_vivo && (
        <div className="mt-3 bg-oxido px-4 py-2 text-center text-xs font-bold text-white">
          EN VIVO ACTIVO · datos personales ocultos
        </div>
      )}

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4 lg:max-w-2xl">
          <label className="block text-sm font-semibold text-mezquite">
            Rifa
          </label>
          <select
            value={rifaActiva}
            onChange={(e) => {
              setRifaActiva(e.target.value);
              setResultado(null);
              setAviso("");
            }}
            className="mb-4 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          >
            {rifas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.titulo} {r.finalizada ? "(finalizada)" : ""}
              </option>
            ))}
          </select>

          {rifa?.finalizada && (
            <div className="mb-4 rounded-xl bg-pagado/15 p-3 text-sm text-mezquite">
              <p className="font-bold text-pagado">Ya finalizada</p>
              <p className="mt-1">Boleto ganador: {rifa.boleto_ganador}</p>
              {rifa.ganador_nombre && <p>Ganador: {rifa.ganador_nombre}</p>}
              {rifa.sorteo_referencia && <p>{rifa.sorteo_referencia}</p>}
              {rifa.numero_completo && (
                <p>Numero completo: {rifa.numero_completo}</p>
              )}
              {rifa.fecha_resultado && <p>Fecha: {rifa.fecha_resultado}</p>}
            </div>
          )}

          <h3 className="mb-2 font-bold text-mezquite">Datos del sorteo</h3>

          <label className="block text-sm font-semibold text-mezquite">
            Referencia del sorteo
          </label>
          <input
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            placeholder="Sorteo Mayor No. 3856 - Loteria Nacional"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Numero completo que salio
          </label>
          <input
            value={numeroCompleto}
            onChange={(e) => setNumeroCompleto(e.target.value)}
            placeholder="45678"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Fecha en que se realizo
          </label>
          <input
            type="date"
            value={fechaResultado}
            onChange={(e) => setFechaResultado(e.target.value)}
            className="mb-4 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Boleto ganador de tu rifa
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type="number"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="Ej. 678"
              className="flex-1 rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <button
              onClick={buscar}
              disabled={cargando}
              className="rounded-xl bg-cuero px-5 font-bold text-white disabled:opacity-50"
            >
              {cargando ? "..." : "Buscar"}
            </button>
          </div>

          {aviso && (
            <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm font-semibold text-mezquite">
              {aviso}
            </p>
          )}
        </div>
      </section>

      {resultado && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl bg-white p-5 lg:max-w-2xl">
            <p className="text-center text-xs text-mezquite/60">
              Boleto ganador
            </p>
            <p
              className="text-center text-4xl font-bold text-oro"
              style={{ fontFamily: "var(--font-rye)" }}
            >
              {resultado.numero}
            </p>

            <div className="mt-4 space-y-2 border-t border-pergamino pt-4">
              <div>
                <p className="text-xs text-mezquite/60">Nombre completo</p>
                <p className="font-bold text-mezquite">
                  {oculto
                    ? `${enmascarar(resultado.clientes.nombre)} ${enmascarar(
                        resultado.clientes.apellidos
                      )}`
                    : `${resultado.clientes.nombre} ${resultado.clientes.apellidos}`}
                </p>
              </div>

              <div>
                <p className="text-xs text-mezquite/60">Estado</p>
                <p className="text-mezquite">{resultado.clientes.estado}</p>
              </div>

              {!oculto && (
                <div>
                  <p className="text-xs text-mezquite/60">Telefono</p>
                  <div className="flex items-center gap-3">
                    <p className="font-mono text-mezquite">
                      {verTelefono
                        ? resultado.clientes.telefono
                        : ocultarTelefono(resultado.clientes.telefono)}
                    </p>
                    <button
                      onClick={() => setVerTelefono(!verTelefono)}
                      className="rounded-lg border border-cuero px-3 py-1 text-xs font-bold text-cuero"
                    >
                      {verTelefono ? "Ocultar" : "Mostrar"}
                    </button>
                  </div>

                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() =>
                        window.open(
                          `https://wa.me/${soloDigitos(
                            resultado.clientes.telefono
                          )}`,
                          "_blank"
                        )
                      }
                      className="flex-1 rounded-xl bg-pagado py-3 text-sm font-bold text-white transition active:scale-95"
                    >
                      WHATSAPP
                    </button>
                    <button
                      onClick={() =>
                        window.open(
                          `tel:${soloDigitos(resultado.clientes.telefono)}`,
                          "_self"
                        )
                      }
                      className="flex-1 rounded-xl border-2 border-cuero py-3 text-sm font-bold text-cuero transition active:scale-95"
                    >
                      LLAMAR
                    </button>
                  </div>
                </div>
              )}

              {oculto && (
                <p className="rounded-lg bg-oxido/15 px-3 py-2 text-xs font-bold text-oxido">
                  Datos personales ocultos. Sal del modo transmision (y apaga EN
                  VIVO) para ver el telefono y contactar al ganador.
                </p>
              )}

              <div>
                <p className="text-xs text-mezquite/60">Estado del boleto</p>
                <p
                  className={`font-bold ${
                    resultado.estado === "pagado"
                      ? "text-pagado"
                      : "text-apartado"
                  }`}
                >
                  {resultado.estado === "pagado"
                    ? "Pagado"
                    : "Apartado (sin pagar)"}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-pergamino/60 p-3">
              <p className="text-xs text-mezquite/60">
                Se mostrara al publico:
              </p>
              <p className="mt-1 font-bold text-mezquite">
                {enmascarar(resultado.clientes.nombre)}{" "}
                {enmascarar(resultado.clientes.apellidos)} · Boleto{" "}
                {resultado.numero}
              </p>
            </div>

            {!rifa?.finalizada && (
              <button
                onClick={registrarGanador}
                disabled={cargando}
                className="mt-4 w-full rounded-xl bg-pagado py-4 font-bold text-white disabled:opacity-50"
              >
                REGISTRAR GANADOR Y FINALIZAR
              </button>
            )}
          </div>
        </section>
      )}

      {!modoLimpio && finalizadas.length > 0 && (
        <section className="px-4 pt-6">
          <h2 className="mb-3 text-lg font-bold text-mezquite">
            Rifas finalizadas
          </h2>

          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {finalizadas.map((r) => (
              <div key={r.id} className="rounded-2xl bg-white p-4">
                <p className="font-bold text-mezquite">{r.titulo}</p>
                <p className="text-sm text-mezquite/60">
                  Boleto ganador: {r.boleto_ganador ?? "sin registrar"}
                </p>
                {r.ganador_nombre && (
                  <p className="text-sm text-mezquite/60">{r.ganador_nombre}</p>
                )}
                <button
                  onClick={() => borrarRifa(r.id, r.titulo)}
                  className="mt-3 w-full rounded-xl border border-oxido py-2 text-sm font-bold text-oxido"
                >
                  Eliminar rifa del historial
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}