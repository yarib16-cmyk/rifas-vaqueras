"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ESTADOS_MEXICO } from "@/lib/estados";

export default function ModalCompra({
  abierto,
  cerrar,
  seleccionados,
  total,
  rifaId,
  digitos,
  alConfirmar,
}) {
  const router = useRouter();

  const [paso, setPaso] = useState("telefono");
  const [lada, setLada] = useState("52");
  const [telefono, setTelefono] = useState("");
  const [nombre, setNombre] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [estado, setEstado] = useState("");
  const [clienteId, setClienteId] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");
const [horasPlazo, setHorasPlazo] = useState(24);

  useEffect(() => {
    if (!abierto || !rifaId) return;
    supabase
      .from("rifas")
      .select("horas_para_pagar")
      .eq("id", rifaId)
      .single()
      .then(({ data }) => {
        if (data?.horas_para_pagar) setHorasPlazo(data.horas_para_pagar);
      });
  }, [abierto, rifaId]);
  if (!abierto) return null;

  function reiniciar() {
    setPaso("telefono");
    setLada("52");
    setTelefono("");
    setNombre("");
    setApellidos("");
    setEstado("");
    setClienteId(null);
    setAviso("");
  }

  function cerrarTodo() {
    reiniciar();
    cerrar();
  }

  async function buscarCliente() {
    const limpio = telefono.replace(/\D/g, "");

    if (lada === "52" && limpio.length !== 10) {
      setAviso("Para Mexico, escribe los 10 digitos de tu WhatsApp.");
      return;
    }
    if (lada !== "52" && limpio.length < 8) {
      setAviso("Escribe un numero de WhatsApp valido.");
      return;
    }

    setCargando(true);
    setAviso("");

    // AQUI ESTA LA MAGIA: Ahora enviamos el numero limpio Y LA LADA para evitar cruces
    const { data } = await supabase.rpc("buscar_cliente", { 
      tel: limpio, 
      p_lada: lada 
    });
    
    const encontrado = data?.[0];

    if (encontrado) {
      setClienteId(encontrado.id);
      setNombre(encontrado.nombre);
      setApellidos(encontrado.apellidos);
      setEstado(encontrado.estado);
      setAviso("Ya te tenemos registrado.");
    } else {
      if (lada !== "52") setEstado("Otro pais");
    }

    setTelefono(limpio);
    setPaso("datos");
    setCargando(false);
  }

  async function confirmar() {
    if (!nombre.trim() || !apellidos.trim() || !estado) {
      setAviso("Completa todos los campos.");
      return;
    }

    setCargando(true);
    setAviso("");

    let id = clienteId;
    const limpio = telefono.replace(/\D/g, "");

    if (!id) {
      const paisStr = lada === "52" ? "Mexico" : "Extranjero";

      const { data, error } = await supabase.rpc("registrar_cliente", {
        tel: limpio,
        p_nombre: nombre.trim(),
        p_apellidos: apellidos.trim(),
        p_estado: estado,
        p_lada: lada,
        p_pais: paisStr
      });

      if (error || !data) {
        console.error(error);
        setAviso("No se pudo registrar. Intenta de nuevo.");
        setCargando(false);
        return;
      }

      id = data;
    }

    const grupo = crypto.randomUUID();

    const { data: rifaInfo } = await supabase
      .from("rifas")
      .select("horas_para_pagar")
      .eq("id", rifaId)
      .single();

    const horas = rifaInfo?.horas_para_pagar ?? 24;
    const vence = new Date(Date.now() + horas * 60 * 60 * 1000);

    const { data: folioData } = await supabase.rpc("siguiente_folio");
    const folio = folioData ?? null;

    const { error: errorBoletos } = await supabase
      .from("boletos")
      .update({
        estado: "apartado",
        cliente_id: id,
        grupo_compra: grupo,
        folio_compra: folio,
        apartado_en: new Date().toISOString(),
        expira_en: vence.toISOString(),
      })
      .eq("rifa_id", rifaId)
      .in("numero", seleccionados)
      .eq("estado", "disponible");

    setCargando(false);

    if (errorBoletos) {
      setAviso("Algunos boletos ya no estan disponibles.");
      return;
    }

    setPaso("exito");
    alConfirmar?.();

    setTimeout(() => {
      // Mandamos la lada y el telefono a la URL para que Mis Boletos los lea bien
      router.push(`/mis-boletos?tel=${limpio}&lada=${lada}`);
    }, 1800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-pergamino p-5">
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-xl font-bold text-mezquite">
            {paso === "exito" ? "Boletos apartados" : "Apartar boletos"}
          </h3>
          {paso !== "exito" && (
            <button
              onClick={cerrarTodo}
              className="rounded-full bg-mezquite/10 px-3 py-1 text-mezquite"
            >
              Cerrar
            </button>
          )}
        </div>

        <div className="mb-4 rounded-xl bg-white p-3">
          <p className="text-xs text-mezquite/60">Tus numeros</p>
          <p className="mt-1 text-sm font-bold text-mezquite">
            {seleccionados
              .map((n) => String(n).padStart(digitos, "0"))
              .join(" - ")}
          </p>
          <p className="mt-2 text-lg font-bold text-cuero">Total: ${total}</p>
        </div>

        {aviso && (
          <p className="mb-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
            {aviso}
          </p>
        )}

        {paso === "telefono" && (
          <div>
            <label className="block text-sm font-semibold text-mezquite mb-2">
              Tu pais y WhatsApp
            </label>
            <div className="flex gap-2">
              <select
                value={lada}
                onChange={(e) => setLada(e.target.value)}
                className="w-[110px] rounded-xl border border-cuero/30 bg-white px-2 py-3 text-mezquite outline-none focus:border-cuero font-bold"
              >
                <option value="52">🇲🇽 +52</option>
                <option value="1">🇺🇸 +1</option>
                <option value="502">🇬🇹 +502</option>
              </select>
              <input
                type="tel"
                inputMode="numeric"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Tu numero"
                className="flex-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-lg text-mezquite outline-none focus:border-cuero"
              />
            </div>
            <button
              onClick={buscarCliente}
              disabled={cargando}
              className="mt-4 w-full rounded-xl bg-cuero py-4 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {cargando ? "Buscando..." : "CONTINUAR"}
            </button>
          </div>
        )}

        {paso === "datos" && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-semibold text-mezquite">
                Nombre
              </label>
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-mezquite">
                Apellidos
              </label>
              <input
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-mezquite">
                Estado / Pais
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
              >
                <option value="">Selecciona tu ubicacion</option>
                {ESTADOS_MEXICO.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
                {!ESTADOS_MEXICO.includes("Otro pais") && (
                  <option value="Otro pais">Otro pais</option>
                )}
              </select>
            </div>
<div className="rounded-xl border-2 border-apartado bg-apartado/10 p-3">
              <p className="text-sm font-bold text-mezquite">
                Tienes {horasPlazo} horas para pagar
              </p>
              <p className="mt-1 text-xs leading-relaxed text-mezquite/70">
                Al apartar, tus numeros se guardan solo por {horasPlazo} horas.
                Haz tu transferencia y sube la foto del comprobante dentro de
                ese plazo. Si no lo haces, los numeros se liberan para otras
                personas.
              </p>
            </div>
            <button
              onClick={confirmar}
              disabled={cargando}
              className="w-full rounded-xl bg-oro py-4 font-bold text-mezquite transition active:scale-95 disabled:opacity-50"
            >
              {cargando ? "Apartando..." : "APARTAR MIS BOLETOS"}
            </button>
          </div>
        )}

        {paso === "exito" && (
          <div className="py-6 text-center">
            <p className="text-lg font-bold text-pagado">
              Listo, tus boletos quedaron apartados
            </p>
          <p className="mt-2 text-sm text-mezquite/70">
              Tienes {horasPlazo} horas para pagar y subir tu comprobante.
            </p>
            <p className="mt-1 text-xs text-mezquite/50">
              Te llevamos a tus boletos...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}