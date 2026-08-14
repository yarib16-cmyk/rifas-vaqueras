import Link from "next/link";
import { supabase } from "@/lib/supabase";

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

export default async function Ganadores() {
  const { data: rifas } = await supabase
    .from("rifas")
    .select(
      "id, titulo, premio, folio, foto_url, boleto_ganador, ganador_nombre, numero_final, fecha_resultado, sorteo_referencia, numero_completo"
    )
    .eq("finalizada", true)
    .order("fecha_resultado", { ascending: false });

  const lista = rifas || [];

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
          GANADORES
        </h1>
        <p className="mt-1 text-xs text-pergamino/60">
          Todos nuestros sorteos anteriores
        </p>
      </header>

      <section className="px-4 pt-5">
        {lista.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            Todavia no hay sorteos realizados. Muy pronto publicaremos aqui a
            nuestros ganadores.
          </p>
        )}

        {lista.map((r) => {
          const digitos = String(r.numero_final ?? 999).length;

          return (
            <div
              key={r.id}
              className="mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
            >
              {r.foto_url && (
                <img
                  src={r.foto_url}
                  alt={r.titulo}
                  className="h-44 w-full object-cover"
                />
              )}

              <div className="p-4">
                {r.folio && (
                  <p className="text-xs font-bold tracking-wide text-cuero">
                    RIFA No. {String(r.folio).padStart(3, "0")}
                  </p>
                )}
                <h2 className="font-bold text-mezquite">{r.titulo}</h2>
                {r.premio && (
                  <p className="mt-1 text-sm text-mezquite/70">{r.premio}</p>
                )}

                <div className="mt-3 rounded-xl bg-oro/20 p-3 text-center">
                  <p className="text-[10px] uppercase tracking-wide text-mezquite/50">
                    Boleto ganador
                  </p>
                  <p className="text-3xl font-bold text-mezquite">
                    {r.boleto_ganador !== null
                      ? String(r.boleto_ganador).padStart(digitos, "0")
                      : "-"}
                  </p>
                  {r.ganador_nombre && (
                    <p className="mt-1 text-sm font-bold text-cuero">
                      {r.ganador_nombre}
                    </p>
                  )}
                </div>

                <div className="mt-3 space-y-1 text-xs text-mezquite/70">
                  {r.fecha_resultado && (
                    <p>
                      <span className="text-mezquite/50">Fecha del sorteo: </span>
                      {fechaBonita(r.fecha_resultado)}
                    </p>
                  )}
                  {r.sorteo_referencia && (
                    <p>
                      <span className="text-mezquite/50">Sorteo: </span>
                      {r.sorteo_referencia}
                    </p>
                  )}
                  {r.numero_completo && (
                    <p>
                      <span className="text-mezquite/50">Numero completo: </span>
                      <span className="font-mono font-bold text-mezquite">
                        {r.numero_completo}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}