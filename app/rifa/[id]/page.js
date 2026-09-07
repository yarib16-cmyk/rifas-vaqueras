import { supabase } from "@/lib/supabase";
import Link from "next/link";
import GrillaBoletos from "@/app/components/GrillaBoletos";
import BotonCompartir from "@/app/components/BotonCompartir";
import GaleriaPremio from "@/app/components/GaleriaPremio";
import { ventasCerradas, razonDeCierre, sorteoPospuesto } from "@/lib/cierre";

function fechaLarga(fecha) {
  if (!fecha) return "";
  const meses = [
    "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
    "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE",
  ];
  const d = new Date(fecha + "T00:00:00");
  if (isNaN(d)) return fecha;
  return `${d.getDate()} DE ${meses[d.getMonth()]} ${d.getFullYear()}`;
}
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }) {
  const { id } = await params;

  const { data: rifa } = await supabase
    .from("rifas")
    .select("titulo, premio, foto_url")
    .eq("id", id)
    .single();

  if (!rifa) return { title: "Rifas Vaqueras" };

  const titulo = `${rifa.titulo} - Rifas Vaqueras`;
  const desc = rifa.premio || "Participa en nuestra rifa";

  return {
    title: titulo,
    description: desc,
    openGraph: {
      title: titulo,
      description: desc,
      type: "website",
      locale: "es_MX",
      images: rifa.foto_url
        ? [{ url: rifa.foto_url, alt: rifa.premio || rifa.titulo }]
        : undefined,
    },
  };
}

export default async function PaginaRifa({ params }) {
  const { id } = await params;
  await supabase.rpc("liberar_boletos_vencidos");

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

  const ganador = rifa.ganador_nombre || null;

  const digitos = String(rifa.numero_final).length;
  const total = rifa.numero_final - rifa.numero_inicial + 1;
  const vendidos = (boletos || []).filter((b) => b.estado !== "disponible")
    .length;
  const pagados = (boletos || []).filter((b) => b.estado === "pagado").length;
  const porcentaje = total > 0 ? Math.round((vendidos / total) * 100) : 0;
  const porcentajePago = total > 0 ? Math.round((pagados / total) * 100) : 0;
  const minimo = rifa.porcentaje_minimo ?? 90;

  const cerrada =
    !rifa.activa || ventasCerradas(rifa, pagados);
  const motivo = !rifa.activa
    ? "Esta rifa esta cerrada. Ya no se pueden apartar boletos."
    : razonDeCierre(rifa, pagados);
  const pospuesta = sorteoPospuesto(rifa, pagados);

  return (
    <main className="min-h-screen pb-32">
      <header className="bg-mezquite px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-sm text-pergamino/70">
            Volver
          </Link>
          <Link
            href={`/mis-boletos?rifa=${id}`}
            className="rounded-full border border-oro px-3 py-1 text-xs font-bold text-oro"
          >
            Mis boletos
          </Link>
        </div>
        {rifa.folio && (
          <p className="mt-2 text-xs font-bold tracking-widest text-oro/70">
            RIFA No. {String(rifa.folio).padStart(3, "0")}
          </p>
        )}
        <h1
          className="text-2xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          {rifa.titulo}
        </h1>
      </header>

     {rifa.en_vivo && !rifa.finalizada && (
        <div className="bg-oxido px-4 py-3 text-center">
          <p className="text-sm font-bold text-white">EN VIVO AHORA</p>
          {rifa.link_transmision && (
            <a
              href={rifa.link_transmision}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block rounded-xl bg-white py-3 text-sm font-bold text-oxido transition active:scale-95"
            >
              VER LA TRANSMISION
            </a>
          )}
        </div>
      )}

      {rifa.se_rifa_hoy && !rifa.en_vivo && !rifa.finalizada && (
        <div className="bg-oro px-4 py-2 text-center text-sm font-bold text-mezquite">
          SE RIFA HOY
        </div>
      )}

      <section className="px-4 pt-4">
     <div className="relative">
          <GaleriaPremio
            fotos={[rifa.foto_url, ...(rifa.fotos_extra || [])]}
            alt={rifa.premio}
            apagada={cerrada}
          />

          {rifa.finalizada && (
            <span
              className="sello-sorteada"
              style={{ fontFamily: "var(--font-rye)" }}
            >
              SORTEADA
            </span>
          )}
        </div>

        <h2 className="mt-3 text-lg font-bold text-mezquite">{rifa.premio}</h2>
        {rifa.descripcion && (
          <p className="mt-1 text-sm text-mezquite/70">{rifa.descripcion}</p>
        )}

        {rifa.fecha_sorteo && !rifa.finalizada && (
          <div className="mt-3 rounded-2xl bg-mezquite px-4 py-4 text-center">
            <p className="text-[10px] uppercase tracking-[0.2em] text-pergamino/60">
              Fecha tentativa del sorteo
            </p>
            <p
              className="mt-1 text-2xl leading-tight text-oro"
              style={{ fontFamily: "var(--font-rye)" }}
            >
              {fechaLarga(rifa.fecha_sorteo)}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-pergamino/50">
              Sujeta a completar la venta minima
            </p>
          </div>
        )}
      </section>

      {rifa.finalizada && (
        <section className="px-4 pt-5">
          <div className="rounded-2xl bg-mezquite p-5 text-center">
            {rifa.sorteo_referencia && (
              <p className="text-xs uppercase tracking-wide text-pergamino/60">
                {rifa.sorteo_referencia}
              </p>
            )}
            {rifa.fecha_resultado && (
              <p className="mt-1 text-xs text-pergamino/50">
                {rifa.fecha_resultado}
              </p>
            )}

            {rifa.numero_completo && (
              <div className="mt-4">
                <p className="text-xs uppercase tracking-widest text-pergamino/60">
                  Numero completo
                </p>
                <p className="text-2xl font-bold tracking-widest text-pergamino">
                  {rifa.numero_completo}
                </p>
              </div>
            )}

            <div className="mt-4 border-t border-pergamino/20 pt-4">
              <p className="text-xs uppercase tracking-widest text-pergamino/60">
                Boleto ganador
              </p>
              <p
                className="mt-1 text-5xl leading-none text-oro"
                style={{ fontFamily: "var(--font-rye)" }}
              >
                {rifa.boleto_ganador ?? "—"}
              </p>
              {ganador && (
                <p className="mt-3 font-bold text-pergamino">{ganador}</p>
              )}
            </div>
          </div>
        </section>
      )}

      {cerrada && !rifa.finalizada && (
        <section className="px-4 pt-5">
          <p className="rounded-2xl bg-oro/20 p-4 text-center text-sm font-semibold text-mezquite">
            {motivo || "Ventas cerradas."}
          </p>
        </section>
      )}

      {pospuesta && !cerrada && (
        <section className="px-4 pt-5">
          <p className="rounded-2xl bg-cuero/15 p-4 text-center text-sm font-semibold text-mezquite">
            El sorteo se realizara cuando se complete la venta. Todavia puedes
            comprar tus boletos.
          </p>
        </section>
      )}

   <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4">
          <div className="mb-1 flex justify-between text-xs font-semibold text-mezquite/70">
            <span>
              {pagados} de {total} boletos pagados
            </span>
            <span>{porcentajePago}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-disponible">
            <div
              className="h-full rounded-full bg-oro"
              style={{ width: `${porcentajePago}%` }}
            />
          </div>

                  {!rifa.finalizada && (
            <div className="mt-3 space-y-2 border-t border-pergamino pt-3 text-xs leading-relaxed text-mezquite/70">
              <p>
                El sorteo se realiza cuando se pague al menos el{" "}
                <span className="font-bold text-cuero">{minimo}%</span> de los
                boletos. Si en la fecha marcada no se alcanza, la fecha se
                recorre y se anuncia la nueva.
              </p>
              <p>
                Si el numero ganador no fue vendido:{" "}
                <span className="font-bold text-cuero">
                  {rifa.regla_no_vendido === "siguiente_premio"
                    ? "se pasa al siguiente premio del sorteo (segundo lugar, tercero, y asi) hasta dar con un boleto vendido."
                    : "se realiza un nuevo sorteo en otra fecha, con la misma mecanica, y se anuncia oportunamente."}
                </span>
              </p>
            </div>
          )}
        </div>
      </section>
<section className="px-4 pt-5">
        <BotonCompartir
          titulo={rifa.titulo}
          texto={`Mira esta rifa: ${rifa.titulo}${
            rifa.premio ? " - " + rifa.premio : ""
          }`}
        />
      </section>
      {!cerrada && precios && precios.length > 0 && (
        <section className="px-4 pt-5">
          <h3 className="mb-2 text-lg font-bold text-mezquite">Precios</h3>
          <div className="overflow-hidden rounded-2xl bg-white">
            {precios.map((p, i) => {
              const unit = Number(p.precio_total) / Number(p.cantidad);
              const base =
                Number(precios[0].precio_total) / Number(precios[0].cantidad);
              const ahorro = base > 0 ? Math.round((1 - unit / base) * 100) : 0;

              return (
                <div
                  key={p.cantidad}
                  className={`flex items-center justify-between px-4 py-3 text-sm ${
                    i % 2 === 0 ? "bg-white" : "bg-pergamino/50"
                  }`}
                >
                  <div>
                    <span className="text-mezquite">
                      {p.cantidad} {p.cantidad === 1 ? "boleto" : "boletos"}
                    </span>
                    {ahorro > 0 && (
                      <span className="ml-2 rounded bg-pagado/20 px-2 py-0.5 text-xs font-bold text-pagado">
                        -{ahorro}%
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-cuero">
                      ${p.precio_total}
                    </span>
                    <span className="block text-xs text-mezquite/50">
                      ${unit.toFixed(2)} c/u
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-center text-xs text-mezquite/50">
            Si compras una cantidad intermedia, se aplica el precio del paquete
            alcanzado.
          </p>
        </section>
      )}

      <section className="px-4 pt-6">
        <h3 className="mb-3 text-lg font-bold text-mezquite">Boletos</h3>

        <GrillaBoletos
          boletos={boletos}
          precios={precios}
          digitos={digitos}
          rifaId={id}
         cerrada={cerrada}
          opcionesSuerte={rifa.opciones_suerte || "1,2,3,4,5"}
          maxCompra={rifa.max_boletos_compra ?? 15}
        />
      </section>
    </main>
  );
}