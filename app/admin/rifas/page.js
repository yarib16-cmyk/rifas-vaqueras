"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const VACIA = {
  titulo: "",
  premio: "",
  descripcion: "",
  numero_inicial: 0,
  numero_final: 999,
  fecha_sorteo: "",
  activa: true,
horas_para_pagar: 24,
  max_boletos_compra: 15,
  porcentaje_minimo: 90,
  regla_no_vendido: "nueva_fecha",
  opciones_suerte: "1,2,3,4,5",
  foto_url: "",
};

const PAQUETES = [
  { id: "mini", nombre: "Mini · 100 boletos (00 al 99)", ini: 0, fin: 99 },
  { id: "chica", nombre: "Chica · 1,000 boletos (000 al 999)", ini: 0, fin: 999 },
  { id: "mediana", nombre: "Mediana · 5,000 boletos (0000 al 4999)", ini: 0, fin: 4999 },
  { id: "grande", nombre: "Grande · 10,000 boletos (0000 al 9999)", ini: 0, fin: 9999 },
];

export default function GestionRifas() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [form, setForm] = useState(VACIA);
  const [precios, setPrecios] = useState([100, 180, 250, 320, 375]);
const [foto, setFoto] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [fotosExtra, setFotosExtra] = useState([]);
  const [previasExtra, setPreviasExtra] = useState([]);
  const [urlsExtra, setUrlsExtra] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [progreso, setProgreso] = useState("");
  const [aviso, setAviso] = useState("");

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
  }

  function cambiar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  function elegirFoto(archivo) {
    setFoto(archivo);
    if (archivo) {
      setVistaPrevia(URL.createObjectURL(archivo));
    } else {
      setVistaPrevia("");
    }
  }
function agregarFotosExtra(lista) {
    const nuevos = Array.from(lista || []);
    const cupo = 4 - (urlsExtra.length + fotosExtra.length);

    if (cupo <= 0) {
      setAviso("Ya tienes el maximo de 4 fotos adicionales.");
      return;
    }

    const aceptados = nuevos.slice(0, cupo);

    setFotosExtra((prev) => [...prev, ...aceptados]);
    setPreviasExtra((prev) => [
      ...prev,
      ...aceptados.map((a) => URL.createObjectURL(a)),
    ]);
    setAviso("");
  }

  function quitarFotoExtraNueva(i) {
    setFotosExtra((prev) => prev.filter((_, j) => j !== i));
    setPreviasExtra((prev) => prev.filter((_, j) => j !== i));
  }

  function quitarFotoExtraGuardada(i) {
    setUrlsExtra((prev) => prev.filter((_, j) => j !== i));
  }

  function cambiarPrecio(i, valor) {
    setPrecios((p) => {
      const nuevo = [...p];
      nuevo[i] = valor;
      return nuevo;
    });
  }

  function obtenerIdPaquete(f) {
    const p = PAQUETES.find(
      (x) =>
        x.ini === Number(f.numero_inicial) && x.fin === Number(f.numero_final)
    );
    return p ? p.id : "personalizado";
  }

  function aplicarPaquete(idPaquete) {
    const p = PAQUETES.find((x) => x.id === idPaquete);
    if (p) {
      setForm((f) => ({ ...f, numero_inicial: p.ini, numero_final: p.fin }));
    }
  }

  async function editar(rifa) {
  setEditandoId(rifa.id);
    setFoto(null);
    setVistaPrevia("");
    setFotosExtra([]);
    setPreviasExtra([]);
    setUrlsExtra(rifa.fotos_extra || []);
    setForm({
      titulo: rifa.titulo,
      premio: rifa.premio,
      descripcion: rifa.descripcion || "",
      numero_inicial: rifa.numero_inicial,
      numero_final: rifa.numero_final,
      fecha_sorteo: rifa.fecha_sorteo || "",
      activa: rifa.activa,
   horas_para_pagar: rifa.horas_para_pagar ?? 24,
  max_boletos_compra: rifa.max_boletos_compra ?? 15,
      porcentaje_minimo: rifa.porcentaje_minimo ?? 90,
      regla_no_vendido: rifa.regla_no_vendido || "nueva_fecha",
      opciones_suerte: rifa.opciones_suerte || "1,2,3,4,5",
      foto_url: rifa.foto_url || "",
    });

    const { data } = await supabase
      .from("precios_volumen")
      .select("cantidad, precio_total")
      .eq("rifa_id", rifa.id)
      .order("cantidad");

    if (data && data.length > 0) {
      setPrecios(data.map((p) => Number(p.precio_total)));
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelar() {
    setEditandoId(null);
    setForm(VACIA);
    setPrecios([100, 180, 250, 320, 375]);
  setFoto(null);
    setVistaPrevia("");
    setFotosExtra([]);
    setPreviasExtra([]);
    setUrlsExtra([]);
    setAviso("");
    setProgreso("");
  }

  function opcionesArray() {
    return form.opciones_suerte
      .split(",")
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => !isNaN(n) && n > 0)
      .slice(0, 5);
  }

  async function guardar() {
    if (!form.titulo.trim() || !form.premio.trim()) {
      setAviso("El titulo y el premio son obligatorios.");
      return;
    }

    if (!foto && !form.foto_url) {
      setAviso("FALTA LA FOTO DEL PREMIO. Sin foto casi nadie compra.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const ini = Number(form.numero_inicial);
    const fin = Number(form.numero_final);

    if (fin <= ini) {
      setAviso("El numero final debe ser mayor que el inicial.");
      return;
    }

    if (fin - ini > 19999 && !editandoId) {
      setAviso("Maximo 20,000 boletos por rifa.");
      return;
    }

    const ops = opcionesArray();
    if (ops.length === 0) {
      setAviso("Escribe al menos una opcion para la Maquina de la Suerte.");
      return;
    }

if (editandoId) {
      const { count: yaPagados } = await supabase
        .from("boletos")
        .select("id", { count: "exact", head: true })
        .eq("rifa_id", editandoId)
        .eq("estado", "pagado");

      const rifaOriginal = rifas.find((r) => r.id === editandoId);
      const minimoOriginal = rifaOriginal?.porcentaje_minimo ?? 90;

         if (
        (yaPagados || 0) > 0 &&
        Number(form.porcentaje_minimo) !== minimoOriginal
      ) {
        setAviso(
          `No puedes cambiar el porcentaje minimo: ya hay boletos pagados. Sigue siendo ${minimoOriginal}%.`
        );
        return;
      }

      const reglaOriginal = rifaOriginal?.regla_no_vendido || "nueva_fecha";

      if (
        (yaPagados || 0) > 0 &&
        form.regla_no_vendido !== reglaOriginal
      ) {
        setAviso(
          "No puedes cambiar la regla del numero no vendido: ya hay boletos pagados. Es la regla que vieron tus clientes al comprar."
        );
        return;
      }
    }

    setGuardando(true);
    setAviso("");

    let fotoUrl = null;

    if (foto) {
      const ext = foto.name.split(".").pop();
      const nombre = `premio-${Date.now()}.${ext}`;
      const { error: errFoto } = await supabase.storage
        .from("premios")
        .upload(nombre, foto);

      if (errFoto) {
        setAviso("No se pudo subir la foto. Intenta de nuevo.");
        setGuardando(false);
        return;
      }

      const { data } = supabase.storage.from("premios").getPublicUrl(nombre);
      fotoUrl = data.publicUrl;
    }
let listaExtra = [...urlsExtra];

    for (const archivo of fotosExtra) {
      const ext = archivo.name.split(".").pop();
      const nombre = `premio-extra-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error: errExtra } = await supabase.storage
        .from("premios")
        .upload(nombre, archivo);

      if (errExtra) {
        setAviso("No se pudo subir una de las fotos adicionales.");
        setGuardando(false);
        return;
      }

      const { data: dExtra } = supabase.storage
        .from("premios")
        .getPublicUrl(nombre);

      listaExtra.push(dExtra.publicUrl);
    }

    const datos = {
      titulo: form.titulo.trim(),
      premio: form.premio.trim(),
      descripcion: form.descripcion.trim() || null,
      numero_inicial: ini,
      numero_final: fin,
      fecha_sorteo: form.fecha_sorteo || null,
      activa: form.activa,
     horas_para_pagar: Number(form.horas_para_pagar) || 24,
  max_boletos_compra: Number(form.max_boletos_compra) || 15,
      porcentaje_minimo: Number(form.porcentaje_minimo) || 90,
      regla_no_vendido: form.regla_no_vendido || "nueva_fecha",
   opciones_suerte: ops.join(","),
      fotos_extra: listaExtra.length > 0 ? listaExtra : null,
    };

    if (fotoUrl) datos.foto_url = fotoUrl;

    if (editandoId) {
      const { error } = await supabase
        .from("rifas")
        .update(datos)
        .eq("id", editandoId);

      if (error) {
        setAviso("No se pudo guardar: " + error.message);
        setGuardando(false);
        return;
      }

      await guardarPrecios(editandoId, ops);
      setAviso("Rifa actualizada.");
    } else {
      const { data: nueva, error } = await supabase
        .from("rifas")
        .insert(datos)
        .select()
        .single();

      if (error) {
        setAviso("No se pudo crear: " + error.message);
        setGuardando(false);
        return;
      }

      const boletos = [];
      for (let n = ini; n <= fin; n++) {
        boletos.push({ rifa_id: nueva.id, numero: n, estado: "disponible" });
      }

      for (let i = 0; i < boletos.length; i += 500) {
        setProgreso(
          `Creando boletos... ${Math.min(i + 500, boletos.length)} de ${
            boletos.length
          }`
        );
        await supabase.from("boletos").insert(boletos.slice(i, i + 500));
      }

      setProgreso("");
      await guardarPrecios(nueva.id, ops);
      setAviso(`Rifa creada con ${boletos.length} boletos.`);
    }

    setGuardando(false);
    cancelar();
    cargar();
  }

  async function guardarPrecios(rifaId, ops) {
    await supabase.from("precios_volumen").delete().eq("rifa_id", rifaId);

    const filas = ops
      .map((cantidad, i) => ({
        rifa_id: rifaId,
        cantidad,
        precio_total: Number(precios[i]) || 0,
      }))
      .filter((f) => f.precio_total > 0);

    if (filas.length > 0) {
      await supabase.from("precios_volumen").insert(filas);
    }
  }

  async function alternarActiva(rifa) {
    await supabase
      .from("rifas")
      .update({ activa: !rifa.activa })
      .eq("id", rifa.id);
    cargar();
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const ops = opcionesArray();
  const paqueteActual = obtenerIdPaquete(form);
  const totalBoletos =
    Number(form.numero_final) - Number(form.numero_inicial) + 1;
  const digitos = String(form.numero_final).length;
  const fotoMostrada = vistaPrevia || form.foto_url;

  return (
    <main className="min-h-screen pb-12">
     <header className="px-4 pt-5">
     <h1 className="text-2xl font-bold text-mezquite">Rifas</h1>
     <p className="mt-1 text-sm text-mezquite/60">
          Crea y edita tus rifas
        </p>
      </header>

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 font-bold text-mezquite">
            {editandoId ? "Editar rifa" : "Nueva rifa"}
          </h2>

          <label className="block text-sm font-semibold text-mezquite">
            Titulo
          </label>
          <input
            value={form.titulo}
            onChange={(e) => cambiar("titulo", e.target.value)}
            placeholder="Gran Rifa Vaquera"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Premio
          </label>
          <input
            value={form.premio}
            onChange={(e) => cambiar("premio", e.target.value)}
            placeholder="Camioneta Ford F-150"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Descripcion
          </label>
          <textarea
            value={form.descripcion}
            onChange={(e) => cambiar("descripcion", e.target.value)}
            rows={3}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <div className="mb-4">
            {fotoMostrada ? (
              <div className="overflow-hidden rounded-2xl border-2 border-oro">
                <img
                  src={fotoMostrada}
                  alt="Foto del premio"
                  className="aspect-square w-full object-cover"
                />
                <label className="block cursor-pointer bg-oro py-3 text-center text-sm font-bold text-mezquite">
                  CAMBIAR FOTO
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => elegirFoto(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="block cursor-pointer rounded-2xl border-4 border-dashed border-oro bg-oro/10 p-6 text-center">
                <span className="block text-4xl">📷</span>
                <span className="mt-2 block text-base font-bold text-cuero">
                  SUBE LA FOTO DEL PREMIO
                </span>
                <span className="mt-1 block text-xs text-mezquite/60">
                  Obligatoria. Es lo primero que ve el cliente.
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => elegirFoto(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            )}
          </div>
<div className="mb-4 rounded-xl bg-pergamino/60 p-3">
            <label className="block text-sm font-semibold text-mezquite">
              Fotos adicionales (hasta 4)
            </label>
            <p className="mt-1 text-xs text-mezquite/50">
              Mas angulos del premio. El cliente las ve deslizando.
            </p>

            {(urlsExtra.length > 0 || previasExtra.length > 0) && (
              <div className="mt-3 grid grid-cols-4 gap-2">
                {urlsExtra.map((u, i) => (
                  <div key={`g${i}`} className="relative">
                    <img
                      src={u}
                      alt=""
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                    <button
                      onClick={() => quitarFotoExtraGuardada(i)}
                      className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-oxido text-xs font-bold text-white"
                    >
                      X
                    </button>
                  </div>
                ))}

                {previasExtra.map((u, i) => (
                  <div key={`n${i}`} className="relative">
                    <img
                      src={u}
                      alt=""
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                    <button
                      onClick={() => quitarFotoExtraNueva(i)}
                      className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-oxido text-xs font-bold text-white"
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>
            )}

            {urlsExtra.length + previasExtra.length < 4 && (
              <label className="mt-3 block cursor-pointer rounded-lg border-2 border-dashed border-cuero/40 py-3 text-center text-sm font-bold text-cuero">
                + AGREGAR FOTOS
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => agregarFotosExtra(e.target.files)}
                  className="hidden"
                />
              </label>
            )}
          </div>
          
          <label className="block text-sm font-semibold text-mezquite">
            Tamano de la rifa
          </label>
          <select
            value={paqueteActual}
            onChange={(e) => aplicarPaquete(e.target.value)}
            disabled={editandoId != null}
            className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero disabled:bg-pergamino/50 disabled:opacity-80"
          >
            {PAQUETES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
            {paqueteActual === "personalizado" && (
              <option value="personalizado" disabled>
                Personalizado
              </option>
            )}
          </select>

          <div className="mb-3 mt-2 rounded-xl bg-pergamino/60 p-3 text-center">
            <p className="text-xs text-mezquite/60">Se crearan</p>
            <p className="text-2xl font-bold text-cuero">
              {totalBoletos.toLocaleString("es-MX")}
            </p>
            <p className="text-xs text-mezquite/60">
              boletos, del {String(form.numero_inicial).padStart(digitos, "0")}{" "}
              al {form.numero_final}
            </p>
          </div>

          {editandoId && (
            <p className="mb-3 text-xs text-mezquite/50">
              El tamano no se puede cambiar despues de crear la rifa.
            </p>
          )}

          <label className="block text-sm font-semibold text-mezquite">
            Fecha tentativa del sorteo
          </label>
          <input
            type="date"
            value={form.fecha_sorteo}
            onChange={(e) => cambiar("fecha_sorteo", e.target.value)}
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
          <p className="mb-3 mt-1 text-xs text-mezquite/50">
            Si no se alcanza el porcentaje minimo pagado, la fecha se puede
            recorrer.
          </p>

          <label className="block text-sm font-semibold text-mezquite">
            Horas para pagar
          </label>
          <input
            type="number"
            value={form.horas_para_pagar}
            onChange={(e) => cambiar("horas_para_pagar", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

<label className="block text-sm font-semibold text-mezquite">
            Maximo de boletos por compra
          </label>
          <input
            type="number"
            min="1"
            value={form.max_boletos_compra}
            onChange={(e) => cambiar("max_boletos_compra", e.target.value)}
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
          <p className="mb-3 mt-1 text-xs text-mezquite/50">
            Evita que una persona aparte muchos numeros y no pague.
          </p>
<label className="block text-sm font-semibold text-mezquite">
            Porcentaje minimo para sortear
          </label>
          <input
            type="number"
            min="1"
            max="100"
            value={form.porcentaje_minimo}
            onChange={(e) => cambiar("porcentaje_minimo", e.target.value)}
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
                   <label className="block text-sm font-semibold text-mezquite">
            Si el numero ganador no fue vendido
          </label>
          <div className="mt-2 space-y-2">
            <button
              onClick={() => cambiar("regla_no_vendido", "nueva_fecha")}
              className={`w-full rounded-xl border-2 p-3 text-left transition active:scale-95 ${
                form.regla_no_vendido === "nueva_fecha"
                  ? "border-cuero bg-cuero/10"
                  : "border-cuero/25"
              }`}
            >
              <span className="block text-sm font-bold text-mezquite">
                Nuevo sorteo en otra fecha
              </span>
              <span className="mt-1 block text-xs text-mezquite/60">
                Se anuncia una nueva fecha y se repite con la misma mecanica.
              </span>
            </button>

            <button
              onClick={() => cambiar("regla_no_vendido", "siguiente_premio")}
              className={`w-full rounded-xl border-2 p-3 text-left transition active:scale-95 ${
                form.regla_no_vendido === "siguiente_premio"
                  ? "border-cuero bg-cuero/10"
                  : "border-cuero/25"
              }`}
            >
              <span className="block text-sm font-bold text-mezquite">
                Pasar al siguiente premio
              </span>
              <span className="mt-1 block text-xs text-mezquite/60">
                Se usa el segundo lugar, luego el tercero, hasta dar con un
                boleto vendido.
              </span>
            </button>
          </div>
          <p className="mb-3 mt-2 text-xs text-mezquite/50">
            Tus clientes ven esta regla en la pagina de la rifa. No se puede
            cambiar una vez que haya boletos pagados.
          </p>
          <label className="mb-4 flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.activa}
              onChange={(e) => cambiar("activa", e.target.checked)}
              className="h-5 w-5"
            />
            <span className="text-sm font-semibold text-mezquite">
              Rifa activa (visible al publico)
            </span>
          </label>

          <div className="mb-4 rounded-xl bg-pergamino/60 p-3">
            <label className="block text-sm font-semibold text-mezquite">
              Maquina de la Suerte
            </label>
            <input
              value={form.opciones_suerte}
              onChange={(e) => cambiar("opciones_suerte", e.target.value)}
              placeholder="1,2,3,4,5"
              className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <p className="mt-1 text-xs text-mezquite/50">
              Hasta 5 cantidades separadas por coma. Para rifas grandes usa
              5,10,20,50,100
            </p>

            {ops.length > 0 && (
              <div
                className="mt-2 grid gap-1"
                style={{ gridTemplateColumns: `repeat(${ops.length}, 1fr)` }}
              >
                {ops.map((n, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-oro py-2 text-center text-sm font-bold text-mezquite"
                  >
                    {n}
                  </span>
                ))}
              </div>
            )}
          </div>

          <h3 className="mb-2 font-bold text-mezquite">Precios</h3>
          <p className="mb-2 text-xs text-mezquite/50">
            El precio corresponde a cada cantidad de la Maquina de la Suerte.
          </p>

          {ops.map((cantidad, i) => (
            <div key={i} className="mb-2 flex items-center gap-3">
              <span className="w-24 text-sm text-mezquite">
                {cantidad} {cantidad === 1 ? "boleto" : "boletos"}
              </span>
              <input
                type="number"
                value={precios[i] ?? ""}
                onChange={(e) => cambiarPrecio(i, e.target.value)}
                className="flex-1 rounded-xl border border-cuero/30 px-4 py-2 text-mezquite outline-none focus:border-cuero"
              />
            </div>
          ))}

          {progreso && (
            <p className="mt-3 rounded-lg bg-cuero/15 px-3 py-2 text-center text-sm font-semibold text-cuero">
              {progreso}
            </p>
          )}

          {aviso && (
            <p className="mt-3 rounded-lg bg-oxido/20 px-3 py-2 text-sm font-bold text-oxido">
              {aviso}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={guardar}
              disabled={guardando}
              className="flex-1 rounded-xl bg-cuero py-4 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {guardando
                ? "Guardando..."
                : editandoId
                ? "GUARDAR CAMBIOS"
                : "CREAR RIFA"}
            </button>
            {editandoId && (
              <button
                onClick={cancelar}
                className="rounded-xl border border-mezquite/30 px-4 py-4 text-sm font-bold text-mezquite"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="px-4 pt-6">
        <h2 className="mb-3 text-lg font-bold text-mezquite">Mis rifas</h2>

        {rifas.map((r) => (
          <div key={r.id} className="mb-3 rounded-2xl bg-white p-4">
            <div className="flex items-start justify-between">
              <div>
                {r.folio && (
                  <p className="text-xs font-bold tracking-wide text-cuero">
                    RIFA No. {String(r.folio).padStart(3, "0")}
                  </p>
                )}
                <p className="font-bold text-mezquite">{r.titulo}</p>
                <p className="text-sm text-mezquite/60">{r.premio}</p>
                <p className="mt-1 text-xs text-mezquite/50">
                  {(r.numero_final - r.numero_inicial + 1).toLocaleString(
                    "es-MX"
                  )}{" "}
                  boletos · {r.numero_inicial} al {r.numero_final}
                </p>
                {!r.foto_url && (
                  <p className="mt-1 text-xs font-bold text-oxido">
                    SIN FOTO
                  </p>
                )}
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-bold ${
                  r.activa
                    ? "bg-pagado/20 text-pagado"
                    : "bg-mezquite/10 text-mezquite/60"
                }`}
              >
                {r.activa ? "Activa" : "Oculta"}
              </span>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                onClick={() => editar(r)}
                className="flex-1 rounded-xl bg-cuero py-2 text-sm font-bold text-white transition active:scale-95"
              >
                Editar
              </button>
              <button
                onClick={() => alternarActiva(r)}
                className="rounded-xl border border-cuero px-4 py-2 text-sm font-bold text-cuero transition active:scale-95"
              >
                {r.activa ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}