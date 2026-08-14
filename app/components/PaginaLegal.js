import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default async function PaginaLegal({ clave, titulo }) {
  const { data: secciones } = await supabase
    .from("paginas")
    .select("id, titulo, texto")
    .eq("pagina", clave)
    .order("orden");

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
          {titulo}
        </h1>
      </header>

      <section className="px-4 pt-5">
        {(!secciones || secciones.length === 0) && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Esta pagina estara disponible muy pronto.
          </p>
        )}

        {(secciones || []).map((s) => (
          <div
            key={s.id}
            className="mb-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            {s.titulo && (
              <h2 className="mb-2 font-bold text-cuero">{s.titulo}</h2>
            )}
            {s.texto && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-mezquite/80">
                {s.texto}
              </p>
            )}
          </div>
        ))}
      </section>
    </main>
  );
}