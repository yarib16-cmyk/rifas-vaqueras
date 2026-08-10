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
  usa_series: false,
  serie_maxima: 60000,
  fecha_sorteo: "",
  activa: true,
};

export default function GestionRifas() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [form, setForm] = useState(VACIA);
  const [precios, setPrecios] = useState([100, 180, 250, 320, 375]);
  const [foto, setFoto] = useState(null);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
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

  function cambiarPrecio(i, valor) {
    setPrecios((p) => {
      const nuevo = [...p];
      nuevo[i] = valor;
      return nuevo;
    });
  }

  function editar(rifa) {
    setEditandoId(rifa.id);
    setForm({
      titulo: rifa.titulo,
      premio: rifa.premio,
      descripcion: rifa.descripcion || "",
      numero_inicial: rifa.numero_inicial,
      numero_final: rifa.numero_final,
      usa_series: rifa.usa_series,
      serie_maxima: rifa.serie_maxima || 60000,
      fecha_sorteo: rifa.fecha_sorteo || "",
      activa: rifa.activa,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelar() {
    setEditandoId(null);
    setForm(VACIA);
    setFoto(null);
    setAviso("");
  }

  async function guardar() {
    if (!form.titulo.trim() || !form.premio.trim()) {
      setAviso("El titulo y el premio son obligatorios.");
      return;
    }

    const ini = Number(form.numero_inicial);
    const fin = Number(form.numero_final);

    if (fin <= ini) {
      setAviso("El numero final debe ser mayor que el inicial.");
      return;
    }

    if (fin - ini > 9999 && !editandoId) {
      setAviso("Maximo 10,000 boletos por rifa.");
      return;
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

      if (!errFoto) {
        const { data } = supabase.storage.from("premios").getPublicUrl(nombre);
        fotoUrl = data.publicUrl;
      }
    }

    const datos = {
      titulo: form.titulo.trim(),
      premio: form.premio.trim(),
      descripcion: form.descripcion.trim() || null,
      numero_inicial: ini,
      numero_final: fin,
      usa_series: form.usa_series,
      serie_maxima: form.usa_series ? Number(form.serie_maxima) : null,
      fecha_sorteo: form.fecha_sorteo || null,
      activa: form.activa,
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

      await guardarPrecios(editandoId);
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
        await supabase.from("boletos").insert(boletos.slice(i, i + 500));
      }

      await guardarPrecios(nueva.id);
      setAviso(`Rifa creada con ${boletos.length} boletos.`);
    }

    setGuardando(false);
    cancelar();
    cargar();
  }

  async function guardarPrecios(rifaId) {
    await supabase.from("precios_volumen").delete().eq("rifa_id", rifaId);

    const filas = precios
      .map((p, i) => ({
        rifa_id: rifaId,
        cantidad: i + 1,
        precio_total: Number(p) || 0,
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

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <h1
          className="text-xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          GESTION DE RIFAS
        </h1>
        <Link href="/admin/panel" className="mt-1 block text-xs text-pergamino/60">
          Volver al panel
        </Link>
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

          <label className="block text-sm font-semibold text-mezquite">
            Foto del premio
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFoto(e.target.files?.[0] || null)}
            className="mb-3 mt-1 w-full text-sm text-mezquite"
          />

          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-mezquite">
                Del numero
              </label>
              <input
                type="number"
                value={form.numero_inicial}
                onChange={(e) => cambiar("numero_inicial", e.target.value)}
                disabled={editandoId}
                className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero disabled:bg-pergamino/50"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-mezquite">
                Al numero
              </label>
              <input
                type="number"
                value={form.numero_final}
                onChange={(e) => cambiar("numero_final", e.target.value)}
                disabled={editandoId}
                className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero disabled:bg-pergamino/50"
              />
            </div>
          </div>

          {editandoId && (
            <p className="mb-3 text-xs text-mezquite/50">
              El rango no se puede cambiar despues de crear la rifa.
            </p>
          )}

          <label className="block text-sm font-semibold text-mezquite">
            Fecha del sorteo
          </label>
          <input
            type="date"
            value={form.fecha_sorteo}
            onChange={(e) => cambiar("fecha_sorteo", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="mb-3 flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.usa_series}
              onChange={(e) => cambiar("usa_series", e.target.checked)}
              className="h-5 w-5"
            />
            <span className="text-sm font-semibold text-mezquite">
              Sistema de series (Loteria Nacional)
            </span>
          </label>

          {form.usa_series && (
            <div className="mb-3">
              <label className="block text-sm font-semibold text-mezquite">
                Serie maxima
              </label>
              <input
                type="number"
                value={form.serie_maxima}
                onChange={(e) => cambiar("serie_maxima", e.target.value)}
                className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
              />
            </div>
          )}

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

          <h3 className="mb-2 font-bold text-mezquite">Precios por volumen</h3>
          {precios.map((p, i) => (
            <div key={i} className="mb-2 flex items-center gap-3">
              <span className="w-24 text-sm text-mezquite">
                {i + 1} {i === 0 ? "boleto" : "boletos"}
              </span>
              <input
                type="number"
                value={p}
                onChange={(e) => cambiarPrecio(i, e.target.value)}
                className="flex-1 rounded-xl border border-cuero/30 px-4 py-2 text-mezquite outline-none focus:border-cuero"
              />
            </div>
          ))}

          {aviso && (
            <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
              {aviso}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={guardar}
              disabled={guardando}
              className="flex-1 rounded-xl bg-cuero py-4 font-bold text-white disabled:opacity-50"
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
                <p className="font-bold text-mezquite">{r.titulo}</p>
                <p className="text-sm text-mezquite/60">{r.premio}</p>
                <p className="mt-1 text-xs text-mezquite/50">
                  Numeros {r.numero_inicial} al {r.numero_final}
                  {r.usa_series && " · Series activas"}
                </p>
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
                className="flex-1 rounded-xl bg-cuero py-2 text-sm font-bold text-white"
              >
                Editar
              </button>
              <button
                onClick={() => alternarActiva(r)}
                className="rounded-xl border border-cuero px-4 py-2 text-sm font-bold text-cuero"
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