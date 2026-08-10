import { supabase } from "@/lib/supabase";
import Link from "next/link";
export const dynamic = "force-dynamic";

async function obtenerRifas() {
  const { data: rifas } = await supabase
    .from("rifas")
    .select("*")
    .order("creada_en", { ascending: false });

  if (!rifas) return [];

  const conDatos = await Promise.all(
    rifas.map(async (rifa) => {
      const { data: precios } = await supabase
        .from("precios_volumen")
        .select("precio_total")
        .eq("rifa_id", rifa.id)
        .eq("cantidad", 1)
        .single();

      const { count: vendidos } = await supabase
        .from("boletos")
        .select("*", { count: "exact", head: true })
        .eq("rifa_id", rifa.id)
        .in("estado", ["apartado", "pagado"]);

      const total = rifa.numero_final - rifa.numero_inicial + 1;
      const porcentaje = total > 0 ? Math.round(((vendidos || 0) / total) * 100) : 0;

     let ganadorPublico = null;
      if (rifa.finalizada && rifa.cliente_ganador_id) {
        const { data: g } = await supabase
          .from("clientes")
          .select("nombre, apellidos")
          .eq("id", rifa.cliente_ganador_id)
          .maybeSingle();

        if (g) {
          const ini = (t) =>
            t.split(" ").map((p) => p.charAt(0).toUpperCase() + "***").join(" ");
          ganadorPublico = `${ini(g.nombre)} ${ini(g.apellidos)}`;
        }
      }

      return {
        ...rifa,
        ganador_publico: ganadorPublico,
        precio: precios?.precio_total ?? null,
        vendidos: vendidos || 0,
        total,
        porcentaje,
      };
    })
  );

  return conDatos;
}

function TarjetaRifa({ rifa }) {
  return (
    <article className="mb-4 overflow-hidden rounded-2xl bg-white shadow-md">
      {rifa.foto_url ? (
        <img
          src={rifa.foto_url}
          alt={rifa.premio}
          className="h-40 w-full object-cover"
        />
      ) : (
        <div className="flex h-40 items-center justify-center bg-cuero-claro">
          <span className="text-sm text-white/80">Foto del premio</span>
        </div>
      )}

      <div className="p-4">
        <h3 className="text-lg font-bold text-mezquite">{rifa.titulo}</h3>
        <p className="mt-1 text-sm text-mezquite/70">{rifa.premio}</p>

        {rifa.precio !== null && (
          <p className="mt-3 text-2xl font-bold text-cuero">
            ${rifa.precio}
            <span className="ml-1 text-sm font-normal text-mezquite/60">
              por boleto
            </span>
          </p>
        )}

        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-mezquite/70">
            <span>Vendidos</span>
            <span>{rifa.porcentaje}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-disponible">
            <div
              className="h-full rounded-full bg-oro"
              style={{ width: `${rifa.porcentaje}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-mezquite/60">
            {rifa.vendidos} de {rifa.total} boletos
          </p>
        </div>

        {rifa.fecha_sorteo && (
          <p className="mt-3 text-sm text-mezquite/70">
            Sorteo: {rifa.fecha_sorteo}
          </p>
        )}
        {rifa.finalizada && rifa.boleto_ganador !== null && (
          <div className="mt-3 rounded-xl bg-oro/20 p-3 text-center">
            <p className="text-xs text-mezquite/60">Boleto ganador</p>
            <p className="text-2xl font-bold text-cuero">
              {rifa.boleto_ganador}
            </p>
            {rifa.ganador_publico && (
              <p className="mt-1 text-sm font-bold text-mezquite">
                {rifa.ganador_publico}
              </p>
            )}
          </div>
        )}

        <Link
          href={`/rifa/${rifa.id}`}
          className="mt-4 block w-full rounded-xl bg-cuero py-3 text-center font-bold text-white active:bg-mezquite"
        >
          VER BOLETOS
        </Link>
      </div>
    </article>
  );
}

export default async function Home() {
  const rifas = await obtenerRifas();
  const activas = rifas.filter((r) => r.activa && !r.finalizada);
  const pasadas = rifas.filter((r) => r.finalizada).slice(0, 10);

  return (
    <main className="min-h-screen pb-10">
      <header className="bg-mezquite px-4 py-6 text-center">
        <h1
          className="text-3xl leading-tight text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          RIFAS VAQUERAS
        </h1>
        <p className="mt-2 text-sm italic text-pergamino/80">
          Rifas con sangre vaquera y corazon ranchero
        </p>
      </header>

      <section className="px-4 pt-5">
        <h2 className="mb-3 text-xl font-bold text-mezquite">Rifas activas</h2>

        {activas.length === 0 ? (
          <p className="rounded-xl bg-white p-4 text-sm text-mezquite/60">
            No hay rifas activas por el momento.
          </p>
        ) : (
          activas.map((rifa) => <TarjetaRifa key={rifa.id} rifa={rifa} />)
        )}
      </section>

      {pasadas.length > 0 && (
        <section className="px-4 pt-6">
          <h2 className="mb-3 text-xl font-bold text-mezquite">
            Rifas anteriores
          </h2>
          {pasadas.map((rifa) => (
            <TarjetaRifa key={rifa.id} rifa={rifa} />
          ))}
        </section>
      )}
    </main>
  );
}