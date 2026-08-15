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
  alQuitarOcupados,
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
const [numerosPerdidos, setNumerosPerdidos] = useState([]);
  const [numerosLogrados, setNumerosLogrados] = useState([]);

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
    setNumerosPerdidos([]);
    setNumerosLogrados([]);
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

const { data: libres } = await supabase
      .from("boletos")
      .select("numero")
      .eq("rifa_id", rifaId)
      .in("numero", seleccionados)
      .eq("estado", "disponible");

    const disponibles = (libres || []).map((b) => b.numero);
    const ocupados = seleccionados.filter((n) => !disponibles.includes(n));

    if (ocupados.length > 0) {
      setCargando(false);
      setNumerosPerdidos(ocupados);
      setPaso("ocupados");
      return;
    }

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
      setAviso("Hubo un problema. Intenta de nuevo.");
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
              Tu WhatsApp
            </label>
            <div className="flex gap-2">
              <span className="flex w-[70px] items-center justify-center rounded-xl border border-cuero/30 bg-white font-bold text-mezquite">
                +52
              </span>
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
                Estado
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value)}
                className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
              >
               <option value="">Selecciona tu estado</option>
                {ESTADOS_MEXICO.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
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
{paso === "ocupados" && (
          <div className="py-4">
            <div className="rounded-xl border-2 border-oxido bg-oxido/10 p-4">
              <p className="text-base font-bold text-oxido">
                Alguien se adelanto
              </p>
              <p className="mt-2 text-sm text-mezquite/80">
                Mientras llenabas tus datos, estos numeros los aparto otra
                persona:
              </p>
              <p className="mt-2 text-lg font-bold text-mezquite">
                {numerosPerdidos
                  .map((n) => String(n).padStart(digitos, "0"))
                  .join(" - ")}
              </p>
              <p className="mt-3 text-sm text-mezquite/70">
                No apartamos nada para que elijas otros numeros y conserves tu
                precio de paquete.
              </p>
            </div>

           <button
              onClick={() => {
                alQuitarOcupados?.(numerosPerdidos);
                cerrarTodo();
              }}
              className="mt-4 w-full rounded-xl bg-cuero py-4 font-bold text-white transition active:scale-95"
            >
              ELEGIR OTROS NUMEROS
            </button>
          </div>
        )}
     {paso === "exito" && (
          <div className="py-6 text-center">
            <p className="text-lg font-bold text-pagado">
              Listo, tus boletos quedaron apartados
            </p>

            {numerosPerdidos.length > 0 && (
              <div className="mt-3 rounded-xl border-2 border-apartado bg-apartado/10 p-3 text-left">
                <p className="text-sm font-bold text-mezquite">
                  Ojo: alguien se adelanto
                </p>
                <p className="mt-1 text-xs text-mezquite/70">
                  Estos numeros ya no alcanzaron:{" "}
                  <span className="font-bold">
                    {numerosPerdidos
                      .map((n) => String(n).padStart(digitos, "0"))
                      .join(", ")}
                  </span>
                </p>
                <p className="mt-2 text-xs text-mezquite/70">
                  Si apartamos:{" "}
                  <span className="font-bold text-pagado">
                    {numerosLogrados
                      .map((n) => String(n).padStart(digitos, "0"))
                      .join(", ")}
                  </span>
                </p>
              </div>
            )}

            <p className="mt-3 text-sm text-mezquite/70">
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