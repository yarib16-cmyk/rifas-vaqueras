import { supabase } from "@/lib/supabase";
import Link from "next/link";
import GrillaBoletos from "@/app/components/GrillaBoletos";

export const dynamic = "force-dynamic";

export default async function PaginaRifa({ params }) {
  const { id } = await params;

  const { data: rifa } = await supabase
    .from("rifas")
    .select("*")
    .eq("id", id)
    .single();

  if (!rifa) {
    return (
      <main className="min-h-screen p-6 text-center">
        <p className="text-mezquite">Rifa no encontrada.</p>
        <Link href="/" className="mt-4 inline-block text-cuero underline">
          Volver al inicio
        </Link>
      </main>
    );
  }

  const { data: boletos } = await supabase
    .from("boletos")
    .select("numero, estado")
    .eq("rifa_id", id)
    .order("numero");

  const { data: precios } = await supabase
    .from("precios_volumen")
    .select("cantidad, precio_total")
    .eq("rifa_id", id)
    .order("cantidad");

  const digitos = String(rifa.numero_final).length;

  return (
    <main className="min-h-screen pb-32">
      <header className="bg-mezquite px-4 py-4">
        <Link href="/" className="text-sm text-pergamino/70">
          Volver
        </Link>
        <h1
          className="mt-1 text-2xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          {rifa.titulo}
        </h1>
      </header>

      <section className="px-4 pt-4">
        {rifa.foto_url ? (
          <img
            src={rifa.foto_url}
            alt={rifa.premio}
            className="h-48 w-full rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-40 items-center justify-center rounded-2xl bg-cuero-claro">
            <span className="text-sm text-white/80">Foto del premio</span>
          </div>
        )}

        <h2 className="mt-3 text-lg font-bold text-mezquite">{rifa.premio}</h2>
        {rifa.descripcion && (
          <p className="mt-1 text-sm text-mezquite/70">{rifa.descripcion}</p>
        )}
        {rifa.fecha_sorteo && (
          <p className="mt-2 text-sm font-semibold text-cuero">
            Sorteo: {rifa.fecha_sorteo}
          </p>
        )}
      </section>

      {precios && precios.length > 0 && (
        <section className="px-4 pt-6">
          <h3 className="mb-2 text-lg font-bold text-mezquite">Precios</h3>
          <div className="overflow-hidden rounded-xl bg-white">
            {precios.map((p, i) => (
              <div
                key={p.cantidad}
                className={`flex justify-between px-4 py-3 text-sm ${
                  i % 2 === 0 ? "bg-white" : "bg-pergamino/50"
                }`}
              >
                <span className="text-mezquite">
                  {p.cantidad} {p.cantidad === 1 ? "boleto" : "boletos"}
                </span>
                <span className="font-bold text-cuero">${p.precio_total}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="px-4 pt-6">
        <h3 className="mb-3 text-lg font-bold text-mezquite">Boletos</h3>

        <GrillaBoletos
          boletos={boletos}
          precios={precios}
          digitos={digitos}
          rifaId={id}
        />
      </section>
    </main>
  );
}