"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import SubirComprobante from "@/app/components/SubirComprobante";
import Contador from "@/app/components/Contador";
import { calcularTotal } from "@/lib/precios";

function folioTexto(folio) {
  return folio ? `No. ${String(folio).padStart(3, "0")}` : "";
}

function fechaBonita(fecha) {
  if (!fecha) return "";
  const meses = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic",
  ];
  const d = new Date(fecha + "T00:00:00");
  if (isNaN(d)) return fecha;
  return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`;
}

function Contenido() {
  const params = useSearchParams();
  const telInicial = params.get("tel") || "";
  const ladaInicial = params.get("lada") || "52";
  const rifaFiltro = params.get("rifa") || "";

  const [lada, setLada] = useState(ladaInicial);
  const [telefono, setTelefono] = useState(telInicial);

  const [paso, setPaso] = useState("telefono");
  const [telOk, setTelOk] = useState("");
  const [ladaOk, setLadaOk] = useState("52");
  const [pass1, setPass1] = useState("");
  const [pass2, setPass2] = useState("");

  const [cliente, setCliente] = useState(null);
  const [compras, setCompras] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [soloEstaRifa, setSoloEstaRifa] = useState(!!rifaFiltro);
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [copiado, setCopiado] = useState("");
const [mostrarBorrar, setMostrarBorrar] = useState(false);
  const [passBorrar, setPassBorrar] = useState("");
  const [borrando, setBorrando] = useState(false);

  useEffect(() => {
    supabase
      .from("configuracion")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (!data) return;
        const lista = [];
        if (data.pago1_numero) {
          lista.push({
            tipo: data.pago1_tipo,
            titular: data.pago1_titular,
            banco: data.pago1_banco,
            numero: data.pago1_numero,
            etiqueta: data.pago1_etiqueta,
          });
        }
        if (data.pago2_numero) {
          lista.push({
            tipo: data.pago2_tipo,
            titular: data.pago2_titular,
            banco: data.pago2_banco,
            numero: data.pago2_numero,
            etiqueta: data.pago2_etiqueta,
          });
        }
        setPagos(lista);
      });
  }, []);

  async function copiar(texto, clave) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(clave);
      setTimeout(() => setCopiado(""), 2000);
    } catch {
      setCopiado("");
    }
  }

 function reiniciar() {
    setPaso("telefono");
    setPass1("");
    setPass2("");
    setCliente(null);
    setCompras([]);
    setAviso("");
    setMostrarBorrar(false);
    setPassBorrar("");
  }

  async function borrarCuenta() {
    if (!cliente) return;

    if (
      !confirm(
        "Seguro que quieres borrar tu cuenta? Esta accion no se puede deshacer."
      )
    )
      return;

    setBorrando(true);
    setAviso("");

    const { data: res } = await supabase.rpc("borrar_mi_cuenta", {
      p_cliente_id: cliente.id,
      p_password: passBorrar,
    });

    setBorrando(false);

    if (res === "password") {
      setAviso("Contrasena incorrecta.");
      return;
    }

    if (res === "activos") {
      setAviso(
        "Tienes boletos pagados en una rifa que aun no se sortea. Espera al sorteo para poder borrar tu cuenta."
      );
      return;
    }

    if (res !== "ok") {
      setAviso("No se pudo borrar la cuenta. Intenta de nuevo.");
      return;
    }

    reiniciar();
    setAviso("Tu cuenta fue borrada. Gracias por participar.");
  }

  async function buscar(numeroDirecto, ladaDirecta) {
    const numBusqueda = (numeroDirecto ?? telefono).replace(/\D/g, "");
    const ladaBusqueda = ladaDirecta ?? lada;

    if (ladaBusqueda === "52" && numBusqueda.length !== 10) {
      setAviso("Para Mexico, escribe los 10 digitos.");
      return;
    }
    if (ladaBusqueda !== "52" && numBusqueda.length < 8) {
      setAviso("Escribe un numero valido.");
      return;
    }

    setCargando(true);
    setAviso("");
    setCliente(null);
    setCompras([]);

    await supabase.rpc("liberar_boletos_vencidos");

    const { data: tiene } = await supabase.rpc("tiene_password", {
      tel: numBusqueda,
      p_lada: ladaBusqueda,
    });

    setCargando(false);

    if (tiene === null || tiene === undefined) {
      setAviso("No encontramos boletos con ese numero.");
      return;
    }

    setTelOk(numBusqueda);
    setLadaOk(ladaBusqueda);
    setPass1("");
    setPass2("");
    setPaso(tiene ? "entrar" : "crear");
  }

  async function crearPassword() {
    if (pass1.length < 6) {
      setAviso("La contrasena debe tener al menos 6 caracteres.");
      return;
    }
    if (pass1 !== pass2) {
      setAviso("Las contrasenas no coinciden.");
      return;
    }

    setCargando(true);
    setAviso("");

    const { data: ok } = await supabase.rpc("crear_password", {
      tel: telOk,
      p_password: pass1,
      p_lada: ladaOk,
    });

    if (!ok) {
      setCargando(false);
      setAviso("No se pudo crear la contrasena. Intenta de nuevo.");
      return;
    }

    await entrarCon(pass1);
  }

  async function entrarCon(clave) {
    setCargando(true);
    setAviso("");

    const { data: filas } = await supabase.rpc("verificar_password", {
      tel: telOk,
      p_password: clave,
      p_lada: ladaOk,
    });

    const cli = filas?.[0];

    if (!cli) {
      setCargando(false);
      setAviso("Contrasena incorrecta.");
      return;
    }

    setPass1("");
    setPass2("");
    setPaso("listo");
    await cargarBoletos(cli);
  }

  async function cargarBoletos(cli) {
    setCargando(true);
    setCliente(cli);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, estado, grupo_compra, folio_compra, comprobante_url, expira_en, rifa_id, rifas(titulo, premio, folio, numero_final, finalizada, boleto_ganador, fecha_sorteo, fecha_resultado, sorteo_referencia, numero_completo)"
      )
      .eq("cliente_id", cli.id)
      .order("numero");

    if (!bols || bols.length === 0) {
      setCompras([]);
      setAviso(
        `Hola ${cli.nombre}, todavia no tienes boletos apartados. Elige una rifa y aparta los tuyos.`
      );
      setCargando(false);
      return;
    }

    setAviso("");

    const rifaIds = [...new Set(bols.map((b) => b.rifa_id))];

    const { data: todosPrecios } = await supabase
      .from("precios_volumen")
      .select("rifa_id, cantidad, precio_total")
      .in("rifa_id", rifaIds);

    const porGrupo = {};
    bols.forEach((b) => {
      const clave = b.grupo_compra || "sin-grupo";
      if (!porGrupo[clave]) {
        porGrupo[clave] = {
          id: b.grupo_compra,
          folioPago: b.folio_compra ?? null,
          rifaId: b.rifa_id,
          titulo: b.rifas?.titulo ?? "Rifa",
          premio: b.rifas?.premio ?? "",
          folio: b.rifas?.folio ?? null,
          digitos: String(b.rifas?.numero_final ?? 999).length,
          finalizada: b.rifas?.finalizada ?? false,
          boletoGanador: b.rifas?.boleto_ganador ?? null,
          fechaSorteo: b.rifas?.fecha_sorteo ?? null,
          fechaResultado: b.rifas?.fecha_resultado ?? null,
          sorteoReferencia: b.rifas?.sorteo_referencia ?? null,
          numeroCompleto: b.rifas?.numero_completo ?? null,
          comprobante: b.comprobante_url,
          expira: b.expira_en,
          boletos: [],
        };
      }
      porGrupo[clave].boletos.push(b);
    });

    const lista = Object.values(porGrupo).map((g) => {
      const preciosRifa = (todosPrecios || []).filter(
        (p) => p.rifa_id === g.rifaId
      );
      return { ...g, total: calcularTotal(g.boletos.length, preciosRifa) };
    });

    setCompras(lista);
    setCargando(false);
  }

  useEffect(() => {
    if (telInicial.length >= 8) buscar(telInicial, ladaInicial);
  }, [telInicial, ladaInicial]);

  const visibles =
    soloEstaRifa && rifaFiltro
      ? compras.filter((c) => c.rifaId === rifaFiltro)
      : compras;

  const activas = visibles.filter((c) => !c.finalizada);
  const sorteadas = visibles.filter((c) => c.finalizada);

  const conPendiente = activas.filter((c) =>
    c.boletos.some((b) => b.estado === "apartado")
  );

  const hayPendientes = conPendiente.length > 0;

  const totalPendiente = conPendiente.reduce(
    (suma, c) => suma + (c.total || 0),
    0
  );

  const BotonCopiar = ({ texto, clave }) => (
    <button
      onClick={() => copiar(texto, clave)}
      className="ml-2 rounded-lg border border-cuero px-2 py-1 text-xs font-bold text-cuero transition active:scale-95"
    >
      {copiado === clave ? "Copiado" : "Copiar"}
    </button>
  );

  function TarjetaCompra({ c, i, historica }) {
    const pendiente = c.boletos.some((b) => b.estado === "apartado");
    const gano =
      c.boletoGanador !== null &&
      c.boletos.some((b) => b.numero === c.boletoGanador);
      let estadoTitulo = "";
    let estadoTexto = "";
    let estadoClase = "";

    if (!historica) {
      if (!pendiente) {
        estadoTitulo = "PAGO CONFIRMADO";
        estadoTexto =
          "Ya estas participando. Tus numeros estan asegurados, no tienes que hacer nada mas.";
        estadoClase = "border-pagado bg-pagado/10 text-pagado";
      } else if (c.comprobante) {
        estadoTitulo = "COMPROBANTE RECIBIDO";
        estadoTexto =
          "Estamos revisando tu pago. En cuanto lo confirmemos veras el aviso aqui mismo. Tus numeros siguen apartados mientras tanto.";
        estadoClase = "border-oro bg-oro/15 text-mezquite";
      } else {
        estadoTitulo = "FALTA TU PAGO";
        estadoTexto =
          "Haz tu transferencia y sube la foto del comprobante aqui abajo. Si no lo haces a tiempo, tus numeros se liberan.";
        estadoClase = "border-apartado bg-apartado/10 text-mezquite";
      }
    }

    return (
      <div className="mb-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-start justify-between">
          <div>
            {c.folio && (
              <p className="text-xs font-bold tracking-wide text-cuero">
                RIFA {folioTexto(c.folio)}
              </p>
            )}
            <h2 className="font-bold text-mezquite">{c.titulo}</h2>
          </div>

          <div className="text-right">
            {c.folioPago ? (
              <>
                <p className="text-[10px] uppercase tracking-wide text-mezquite/40">
                  Folio de pago
                </p>
                <p className="font-mono text-sm font-bold text-mezquite">
                  {c.folioPago}
                </p>
              </>
            ) : (
              <span className="text-xs text-mezquite/50">Compra {i + 1}</span>
            )}
          </div>
        </div>

        {!historica && c.fechaSorteo && (
          <p className="mb-2 text-xs text-mezquite/60">
            Fecha tentativa del sorteo:{" "}
            <span className="font-bold text-cuero">
              {fechaBonita(c.fechaSorteo)}
            </span>
          </p>
        )}
        {estadoTitulo && (
          <div className={`mb-3 rounded-xl border-2 p-3 ${estadoClase}`}>
            <p className="text-sm font-bold">{estadoTitulo}</p>
            <p className="mt-1 text-xs leading-relaxed opacity-90">
              {estadoTexto}
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {c.boletos.map((b) => {
            const esGanador = b.numero === c.boletoGanador;
            return (
              <span
                key={b.numero}
                className={`rounded-lg px-3 py-2 text-sm font-bold ${
                  esGanador
                    ? "bg-oro text-mezquite ring-2 ring-mezquite"
                    : b.estado === "pagado"
                    ? "bg-pagado text-white"
                    : "bg-apartado text-white"
                }`}
              >
                {String(b.numero).padStart(c.digitos, "0")}
              </span>
            );
          })}
        </div>

        {gano && (
          <p className="mt-3 rounded-lg bg-oro/25 px-3 py-2 text-center text-sm font-bold text-mezquite">
            Este boleto gano la rifa. Contactanos para tu premio.
          </p>
        )}

        {historica && (
          <div className="mt-3 rounded-xl bg-pergamino/60 p-3">
            {c.premio && (
              <p className="mb-2 text-sm font-semibold text-mezquite">
                {c.premio}
              </p>
            )}

            <div className="space-y-1 text-xs text-mezquite/70">
              {c.sorteoReferencia && (
                <p>
                  <span className="text-mezquite/50">Sorteo: </span>
                  {c.sorteoReferencia}
                </p>
              )}
              {c.fechaResultado && (
                <p>
                  <span className="text-mezquite/50">Fecha: </span>
                  {c.fechaResultado}
                </p>
              )}
              {c.numeroCompleto && (
                <p>
                  <span className="text-mezquite/50">Numero completo: </span>
                  <span className="font-mono font-bold text-mezquite">
                    {c.numeroCompleto}
                  </span>
                </p>
              )}
              {c.boletoGanador !== null && (
                <p>
                  <span className="text-mezquite/50">Boleto ganador: </span>
                  <span className="font-bold text-cuero">
                    {String(c.boletoGanador).padStart(c.digitos, "0")}
                  </span>
                </p>
              )}
            </div>

            {!gano && c.boletoGanador !== null && (
              <p className="mt-2 text-center text-xs text-mezquite/50">
                Esta vez no fue. Mucha suerte en la siguiente.
              </p>
            )}
          </div>
        )}

        {c.total !== null && !historica && (
          <div className="mt-3 flex items-center justify-between border-t border-pergamino pt-3">
            <span className="text-sm text-mezquite/70">
              {c.boletos.length}{" "}
              {c.boletos.length === 1 ? "boleto" : "boletos"}
            </span>
            <span className="text-xl font-bold text-cuero">${c.total}</span>
          </div>
        )}

        {!historica && pendiente && c.id && (
          <div className="mt-3 space-y-2">
            {!c.comprobante && <Contador expira={c.expira} />}
            <SubirComprobante
              grupo={c}
              alSubir={() => cliente && cargarBoletos(cliente)}
            />
          </div>
        )}
      </div>
    );
  }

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

      {paso === "telefono" && (
        <section className="px-4 pt-5">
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
              className="flex-1 rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
          </div>
          <button
            onClick={() => buscar()}
            disabled={cargando}
            className="mt-3 w-full rounded-xl bg-cuero px-5 py-3 font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            {cargando ? "Buscando..." : "Continuar"}
          </button>
        </section>
      )}

      {paso === "crear" && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl border-2 border-oro bg-white p-4 shadow-sm">
            <h2 className="text-lg font-bold text-mezquite">
              Crea tu contrasena
            </h2>
            <p className="mt-2 text-sm text-mezquite/70">
              Es la primera vez que entras. Crea una contrasena para proteger tu
              historial: asi nadie mas puede ver tus boletos con solo conocer tu
              numero. La usaras cada vez que entres aqui.
            </p>

            <input
              type="password"
              value={pass1}
              onChange={(e) => setPass1(e.target.value)}
              placeholder="Contrasena (minimo 6)"
              className="mt-4 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <input
              type="password"
              value={pass2}
              onChange={(e) => setPass2(e.target.value)}
              placeholder="Repite la contrasena"
              className="mt-2 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />

            <button
              onClick={crearPassword}
              disabled={cargando}
              className="mt-3 w-full rounded-xl bg-cuero px-5 py-3 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {cargando ? "Guardando..." : "Guardar y entrar"}
            </button>

            <p className="mt-3 text-xs text-mezquite/50">
              Guardala bien. Si la olvidas, escribenos por WhatsApp y te
              ayudamos.
            </p>

            <button
              onClick={reiniciar}
              className="mt-3 w-full text-sm font-bold text-cuero underline"
            >
              Usar otro numero
            </button>
          </div>
        </section>
      )}

      {paso === "entrar" && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-bold text-mezquite">Escribe tu contrasena</h2>
            <p className="mt-1 text-sm text-mezquite/60">
              Numero +{ladaOk} {telOk}
            </p>

            <input
              type="password"
              value={pass1}
              onChange={(e) => setPass1(e.target.value)}
              placeholder="Tu contrasena"
              className="mt-4 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />

            <button
              onClick={() => entrarCon(pass1)}
              disabled={cargando}
              className="mt-3 w-full rounded-xl bg-cuero px-5 py-3 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {cargando ? "Entrando..." : "Entrar"}
            </button>

            <p className="mt-3 text-xs text-mezquite/50">
              Olvidaste tu contrasena? Escribenos por WhatsApp y te ayudamos.
            </p>

            <button
              onClick={reiniciar}
              className="mt-3 w-full text-sm font-bold text-cuero underline"
            >
              Usar otro numero
            </button>
          </div>
        </section>
      )}

      {aviso && (
        <section className="px-4 pt-3">
          <div className="rounded-xl bg-oro/20 px-4 py-3">
            <p className="text-sm text-mezquite">{aviso}</p>
            <Link
              href="/"
              className="mt-2 inline-block text-sm font-bold text-cuero underline"
            >
              Ver rifas activas
            </Link>
          </div>
        </section>
      )}

      {paso === "listo" && cliente && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-mezquite/60">Comprador</p>
                <p className="text-lg font-bold text-mezquite">
                  {cliente.nombre} {cliente.apellidos}
                </p>
                <p className="text-sm text-mezquite/70">{cliente.estado}</p>
              </div>
              <button
                onClick={reiniciar}
                className="rounded-lg border border-cuero px-3 py-1 text-xs font-bold text-cuero transition active:scale-95"
              >
                Salir
              </button>
            </div>
          </div>
        </section>
      )}

      {paso === "listo" && cliente && rifaFiltro && compras.length > 0 && (
        <section className="px-4 pt-3">
          <button
            onClick={() => setSoloEstaRifa(!soloEstaRifa)}
            className="w-full rounded-xl border border-cuero py-3 text-sm font-bold text-cuero transition active:scale-95"
          >
            {soloEstaRifa ? "Ver todas mis compras" : "Ver solo esta rifa"}
          </button>
        </section>
      )}

      {hayPendientes && totalPendiente > 0 && (
        <section className="px-4 pt-4">
          <div className="rounded-2xl border border-oro/20 bg-mezquite p-4 shadow-lg">
            <p className="text-center text-sm text-pergamino/70">
              Total por pagar
            </p>
            <p className="text-center text-3xl font-bold text-oro">
              ${totalPendiente}
            </p>

            {conPendiente.length > 1 && (
              <div className="mt-3 space-y-1 border-t border-pergamino/20 pt-3">
                {conPendiente.map((c, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-xs text-pergamino/80"
                  >
                    <span>
                      {c.folioPago ? `Folio ${c.folioPago} · ` : ""}
                      {c.titulo}
                    </span>
                    <span className="font-bold">${c.total}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 rounded-xl border-2 border-oro bg-oro/25 p-3">
              <p className="text-center text-sm font-bold text-oro">
                IMPORTANTE
              </p>
              <p className="mt-1 text-center text-sm font-semibold text-pergamino">
                Anota tu folio de pago en el concepto de la transferencia
              </p>
            </div>
          </div>
        </section>
      )}

      {activas.length > 0 && (
        <section className="px-4 pt-4">
          {activas.map((c, i) => (
            <TarjetaCompra key={c.id || i} c={c} i={i} historica={false} />
          ))}
        </section>
      )}

      {hayPendientes && pagos.length > 0 && (
        <section className="px-4 pt-2">
          <h2 className="mb-2 text-lg font-bold text-mezquite">
            Metodos de pago
          </h2>

          {pagos.map((p, i) => (
            <div
              key={i}
              className="mb-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            >
              <p className="font-bold text-cuero">{p.tipo}</p>

              <div className="mt-3 space-y-3 text-sm">
                <div>
                  <p className="text-xs text-mezquite/60">Titular</p>
                  <div className="flex items-center">
                    <span className="text-mezquite">{p.titular}</span>
                    <BotonCopiar texto={p.titular} clave={`t${i}`} />
                  </div>
                </div>

                <div>
                  <p className="text-xs text-mezquite/60">Banco</p>
                  <p className="text-mezquite">{p.banco}</p>
                </div>

                <div>
                  <p className="text-xs text-mezquite/60">{p.etiqueta}</p>
                  <div className="flex items-center">
                    <span className="font-mono font-bold text-mezquite">
                      {p.numero}
                    </span>
                    <BotonCopiar
                      texto={p.numero.replace(/\s/g, "")}
                      clave={`n${i}`}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

   {sorteadas.length > 0 && (
        <section className="px-4 pt-6">
          <h2 className="mb-3 text-lg font-bold text-mezquite/70">
            Rifas ya sorteadas
          </h2>
          {sorteadas.map((c, i) => (
            <TarjetaCompra key={c.id || i} c={c} i={i} historica={true} />
          ))}
        </section>
      )}

      {paso === "listo" && cliente && (
        <section className="px-4 pt-8">
          {!mostrarBorrar ? (
            <button
              onClick={() => setMostrarBorrar(true)}
              className="w-full text-center text-xs text-mezquite/40 underline"
            >
              Borrar mi cuenta
            </button>
          ) : (
            <div className="rounded-2xl border border-oxido/40 bg-white p-4">
              <h2 className="font-bold text-oxido">Borrar mi cuenta</h2>
              <p className="mt-2 text-sm text-mezquite/70">
                Se borraran tus datos personales. Si tienes boletos apartados
                sin pagar, se liberaran. No se puede deshacer.
              </p>

              <input
                type="password"
                value={passBorrar}
                onChange={(e) => setPassBorrar(e.target.value)}
                placeholder="Escribe tu contrasena"
                className="mt-3 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
              />
              {aviso && (
                <p className="mt-3 rounded-lg bg-oxido/15 px-3 py-2 text-sm font-semibold text-oxido">
                  {aviso}
                </p>
              )}

              <button
                onClick={borrarCuenta}
                disabled={borrando}
                className="mt-3 w-full rounded-xl bg-oxido py-3 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
              >
                {borrando ? "Borrando..." : "BORRAR MI CUENTA"}
              </button>

              <button
                onClick={() => {
                  setMostrarBorrar(false);
                  setPassBorrar("");
                }}
                className="mt-3 w-full text-sm font-bold text-cuero underline"
              >
                Cancelar
              </button>
            </div>
          )}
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