"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const PAGINAS = [
  { clave: "privacidad", nombre: "Aviso de privacidad" },
  { clave: "terminos", nombre: "Terminos y condiciones" },
  { clave: "faq", nombre: "Preguntas frecuentes" },
  { clave: "contacto", nombre: "Contacto" },
];

export default function AdminPaginas() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [pagina, setPagina] = useState("privacidad");
  const [secciones, setSecciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push("/admin");
      else setAutorizado(true);
    });
  }, [router]);

  useEffect(() => {
    if (autorizado) cargar(pagina);
  }, [autorizado, pagina]);

  async function cargar(clave) {
    setCargando(true);
    setAviso("");

    const { data } = await supabase
      .from("paginas")
      .select("*")
      .eq("pagina", clave)
      .order("orden");

    setSecciones(data || []);
    setCargando(false);
  }

  function cambiar(i, campo, valor) {
    const copia = [...secciones];
    copia[i] = { ...copia[i], [campo]: valor };
    setSecciones(copia);
  }

  function agregar() {
    setSecciones([
      ...secciones,
      { id: null, pagina, orden: secciones.length, titulo: "", texto: "" },
    ]);
  }

  function subir(i) {
    if (i === 0) return;
    const copia = [...secciones];
    [copia[i - 1], copia[i]] = [copia[i], copia[i - 1]];
    setSecciones(copia);
  }

  function bajar(i) {
    if (i === secciones.length - 1) return;
    const copia = [...secciones];
    [copia[i], copia[i + 1]] = [copia[i + 1], copia[i]];
    setSecciones(copia);
  }

  async function borrar(i) {
    const s = secciones[i];

    if (!confirm("Borrar esta seccion?")) return;

    if (s.id) {
      await supabase.from("paginas").delete().eq("id", s.id);
    }

    setSecciones(secciones.filter((_, j) => j !== i));
    setAviso("Seccion borrada.");
  }

  async function guardar() {
    setGuardando(true);
    setAviso("");

    for (let i = 0; i < secciones.length; i++) {
      const s = secciones[i];

      if (s.id) {
        await supabase
          .from("paginas")
          .update({ titulo: s.titulo, texto: s.texto, orden: i })
          .eq("id", s.id);
      } else {
        await supabase.from("paginas").insert({
          pagina,
          titulo: s.titulo,
          texto: s.texto,
          orden: i,
        });
      }
    }

    setGuardando(false);
    setAviso("Cambios guardados.");
    cargar(pagina);
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  const nombrePagina =
    PAGINAS.find((p) => p.clave === pagina)?.nombre ?? pagina;

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <Link href="/admin/panel" className="text-sm text-pergamino/70">
          Volver al panel
        </Link>
        <h1
          className="mt-1 text-xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          PAGINAS DEL SITIO
        </h1>
      </header>

      <section className="px-4 pt-4">
        <label className="block text-sm font-semibold text-mezquite">
          Pagina a editar
        </label>
        <select
          value={pagina}
          onChange={(e) => setPagina(e.target.value)}
          className="mt-1 w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
        >
          {PAGINAS.map((p) => (
            <option key={p.clave} value={p.clave}>
              {p.nombre}
            </option>
          ))}
        </select>

        <p className="mt-2 text-xs text-mezquite/60">
          Cada seccion es un titulo con su texto. Puedes agregar las que
          quieras y moverlas de lugar.
        </p>
      </section>

      {aviso && (
        <section className="px-4 pt-3">
          <p className="rounded-xl bg-oro/20 px-4 py-3 text-sm font-semibold text-mezquite">
            {aviso}
          </p>
        </section>
      )}

      <section className="px-4 pt-4">
        {cargando && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Cargando...
          </p>
        )}

        {!cargando && secciones.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Esta pagina todavia no tiene secciones. Agrega la primera.
          </p>
        )}

        {secciones.map((s, i) => (
          <div
            key={s.id || `nueva-${i}`}
            className="mb-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-cuero">
                Seccion {i + 1}
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => subir(i)}
                  disabled={i === 0}
                  className="rounded-lg border border-cuero px-2 py-1 text-xs font-bold text-cuero disabled:opacity-30"
                >
                  Subir
                </button>
                <button
                  onClick={() => bajar(i)}
                  disabled={i === secciones.length - 1}
                  className="rounded-lg border border-cuero px-2 py-1 text-xs font-bold text-cuero disabled:opacity-30"
                >
                  Bajar
                </button>
                <button
                  onClick={() => borrar(i)}
                  className="rounded-lg border border-oxido px-2 py-1 text-xs font-bold text-oxido"
                >
                  Borrar
                </button>
              </div>
            </div>

            <input
              type="text"
              value={s.titulo || ""}
              onChange={(e) => cambiar(i, "titulo", e.target.value)}
              placeholder="Titulo de la seccion"
              className="w-full rounded-xl border border-cuero/30 px-4 py-3 font-bold text-mezquite outline-none focus:border-cuero"
            />

            <textarea
              value={s.texto || ""}
              onChange={(e) => cambiar(i, "texto", e.target.value)}
              placeholder="Texto de la seccion"
              rows={6}
              className="mt-2 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
          </div>
        ))}

        <button
          onClick={agregar}
          className="mt-2 w-full rounded-xl border-2 border-dashed border-oro py-4 text-sm font-bold text-cuero transition active:scale-95"
        >
          + AGREGAR SECCION
        </button>

        <button
          onClick={guardar}
          disabled={guardando}
          className="mt-3 w-full rounded-xl bg-cuero py-4 font-bold text-white transition active:scale-95 disabled:opacity-50"
        >
          {guardando ? "Guardando..." : `GUARDAR ${nombrePagina.toUpperCase()}`}
        </button>
      </section>
    </main>
  );
}