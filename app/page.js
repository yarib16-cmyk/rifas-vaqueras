import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { ventasCerradas } from "@/lib/cierre";

export const dynamic = "force-dynamic";

async function obtenerRifas() {
  const { data: rifas } = await supabase
    .from("rifas")
    .select("*")
    .order("creada_en", { ascending: false });

  if (!rifas) return [];

  return await Promise.all(
    rifas.map(async (rifa) => {
      const { data: precio } = await supabase
        .from("precios_volumen")
        .select("precio_total")
        .eq("rifa_id", rifa.id)
        .eq("cantidad", 1)
        .maybeSingle();

      const { count: vendidos } = await supabase
        .from("boletos")
        .select("*", { count: "exact", head: true })
        .eq("rifa_id", rifa.id)
        .in("estado", ["apartado", "pagado"]);

      const { count: pagados } = await supabase
        .from("boletos")
        .select("*", { count: "exact", head: true })
        .eq("rifa_id", rifa.id)
        .eq("estado", "pagado");

      const total = rifa.numero_final - rifa.numero_inicial + 1;
      const vendidosNum = vendidos || 0;
      const porcentaje = total > 0 ? Math.round((vendidosNum / total) * 100) : 0;
      const restantes = total - vendidosNum;
      const porcentajePago =
        total > 0 ? Math.round(((pagados || 0) / total) * 100) : 0;

      const ganador = rifa.ganador_nombre || null;

      return {
        ...rifa,
        precio: precio?.precio_total ?? null,
        vendidos: vendidosNum,
        pagados: pagados || 0,
        total,
        porcentaje,
        porcentajePago,
        restantes,
        ganador,
        cerrada: ventasCerradas(rifa, pagados || 0),
      };
    })
  );
}

function diasRestantes(fecha) {
  if (!fecha) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const destino = new Date(fecha + "T00:00:00");
  const dias = Math.round((destino - hoy) / 86400000);
  return dias;
}

function fechaBonita(fecha) {
  if (!fecha) return "";
  const meses = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic",
  ];
  const d = new Date(fecha + "T00:00:00");
  return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`;
}

function esNueva(creada) {
  if (!creada) return false;
  const dias = (Date.now() - new Date(creada).getTime()) / 86400000;
  return dias <= 7;
}

function Folio({ folio }) {
  if (!folio) return null;
  return (
    <p className="text-center text-xs font-bold tracking-widest text-cuero">
      RIFA No. {String(folio).padStart(3, "0")}
    </p>
  );
}

function Cinta({ texto, tono }) {
  let fondo = "bg-pagado";
  if (tono === "urgente") fondo = "bg-oxido";
  if (tono === "vivo") fondo = "bg-oxido animate-pulse";
  if (tono === "hoy") fondo = "bg-oro text-mezquite";

  return (
    <span
      className={`absolute right-0 top-4 z-10 px-4 py-1 text-xs font-bold tracking-wider text-white shadow-lg ${fondo}`}
    >
      {texto}
    </span>
  );
}

function Foto({ rifa, sorteada, cinta }) {
  return (
    <div className="relative aspect-square w-full bg-cuero-claro">
      {rifa.foto_url ? (
        <img
          src={rifa.foto_url}
          alt={rifa.premio}
          className={`h-full w-full object-cover ${
            sorteada ? "opacity-70 grayscale-[35%]" : ""
          }`}
        />
      ) : (
        <div className="flex h-full items-center justify-center">
          <span className="text-sm text-white/80">Sin foto</span>
        </div>
      )}

      {cinta}

      {sorteada && (
        <span
          className="sello-sorteada"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          SORTEADA
        </span>
      )}
    </div>
  );
}

function CardActiva({ rifa }) {
  const dias = diasRestantes(rifa.fecha_sorteo);
  const casiAgotada = rifa.porcentaje >= 80;
  const nueva = !casiAgotada && esNueva(rifa.creada_en);

  let cinta = null;
  if (rifa.en_vivo) cinta = <Cinta texto="EN VIVO" tono="vivo" />;
  else if (rifa.se_rifa_hoy) cinta = <Cinta texto="SE RIFA HOY" tono="hoy" />;
  else if (casiAgotada) cinta = <Cinta texto="ULTIMOS BOLETOS" tono="urgente" />;
  else if (nueva) cinta = <Cinta texto="NUEVA" tono="fresco" />;

  return (
    <article className="boleto-card mb-5">
      <Foto rifa={rifa} cinta={cinta} />

      <div className="p-4">
        <Folio folio={rifa.folio} />

        <h3
          className="mt-1 text-center text-xl leading-tight text-mezquite"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          {rifa.titulo}
        </h3>
        <p className="mt-1 text-center text-sm text-mezquite/60">
          {rifa.premio}
        </p>

        {rifa.en_vivo && !rifa.finalizada && rifa.link_transmision && (
          <a
            href={rifa.link_transmision}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block rounded-xl bg-oxido py-3 text-center text-sm font-bold text-white transition active:scale-95"
          >
            VER LA TRANSMISION EN VIVO
          </a>
        )}

        {rifa.cerrada && (
          <p className="mt-3 rounded-xl bg-mezquite/10 py-2 text-center text-sm font-bold text-mezquite">
            VENTAS CERRADAS
          </p>
        )}

        {rifa.precio !== null && !rifa.cerrada && (
          <p className="mt-3 text-center">
            <span className="text-3xl font-bold text-cuero">
              ${rifa.precio}
            </span>
            <span className="ml-1 text-sm text-mezquite/60">por boleto</span>
          </p>
        )}

        <div className="mt-4">
          <div className="mb-1 flex items-baseline justify-between">
            <span
              className={`text-sm font-bold ${
                casiAgotada ? "text-oxido" : "text-mezquite"
              }`}
            >
              {rifa.restantes > 0
                ? `Quedan ${rifa.restantes} boletos`
                : "Agotada"}
            </span>
            <span className="text-xs font-semibold text-mezquite/60">
              {rifa.porcentajePago}% pagado
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-disponible">
            <div
              className={`h-full rounded-full transition-all ${
                casiAgotada ? "bg-oxido" : "bg-oro"
              }`}
              style={{ width: `${rifa.porcentajePago}%` }}
            />
          </div>
        </div>

        {rifa.fecha_sorteo && (
          <div className="mt-4 rounded-xl bg-pergamino/70 py-3 text-center">
            {dias !== null && dias > 0 && (
              <p className="text-base font-bold text-mezquite">
                {dias === 1 ? "Falta 1 dia" : `Faltan ${dias} dias`}
              </p>
            )}
            {dias === 0 && (
              <p className="text-base font-bold text-oxido">Se sortea hoy</p>
            )}
            {dias !== null && dias < 0 && (
              <p className="text-base font-bold text-mezquite/60">
                Sorteo pendiente
              </p>
            )}
            <p className="text-xs text-mezquite/60">
              {fechaBonita(rifa.fecha_sorteo)}
            </p>
          </div>
        )}
      </div>

      <div className="relative border-t-2 border-dashed border-pergamino px-4 py-4">
        <span className="boleto-muesca boleto-muesca-izq" />
        <span className="boleto-muesca boleto-muesca-der" />

        <Link
          href={`/rifa/${rifa.id}`}
          className="block w-full rounded-xl bg-cuero py-4 text-center text-base font-bold tracking-wide text-white transition active:scale-95 active:bg-mezquite"
        >
          {rifa.cerrada ? "VER LA RIFA" : "VER BOLETOS"}
        </Link>

        <Link
          href={`/mis-boletos?rifa=${rifa.id}`}
          className="mt-2 block w-full rounded-xl border-2 border-cuero py-4 text-center text-base font-bold tracking-wide text-cuero transition active:scale-95 active:bg-cuero active:text-white"
        >
          SUBE TU PAGO
        </Link>
      </div>
    </article>
  );
}

function CardSorteada({ rifa }) {
  return (
    <article className="boleto-card mb-5">
      <Foto rifa={rifa} sorteada />

      <div className="p-4">
        <Folio folio={rifa.folio} />

        <h3
          className="mt-1 text-center text-lg leading-tight text-mezquite"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          {rifa.titulo}
        </h3>
        <p className="mt-1 text-center text-sm text-mezquite/60">
          {rifa.premio}
        </p>
      </div>

      <div className="relative border-t-2 border-dashed border-pergamino bg-mezquite px-4 py-5 text-center">
        <span className="boleto-muesca boleto-muesca-izq" />
        <span className="boleto-muesca boleto-muesca-der" />

        {rifa.sorteo_referencia && (
          <p className="text-xs text-pergamino/60">{rifa.sorteo_referencia}</p>
        )}
        {rifa.fecha_resultado && (
          <p className="text-xs text-pergamino/40">
            {fechaBonita(rifa.fecha_resultado)}
          </p>
        )}

        {rifa.numero_completo && (
          <div className="mt-3">
            <p className="text-[10px] uppercase tracking-widest text-pergamino/50">
              Numero completo
            </p>
            <p className="font-mono text-lg font-bold tracking-widest text-pergamino">
              {rifa.numero_completo}
            </p>
          </div>
        )}

        <div className="mt-3 border-t border-pergamino/20 pt-3">
          <p className="text-xs uppercase tracking-widest text-pergamino/60">
            Boleto ganador
          </p>
          <p
            className="mt-1 text-5xl leading-none text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            {rifa.boleto_ganador ?? "—"}
          </p>

          {rifa.ganador && (
            <p className="mt-3 text-base font-bold text-pergamino">
              {rifa.ganador}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default async function Home() {
  const rifas = await obtenerRifas();
  const activas = rifas.filter((r) => r.activa && !r.finalizada);
  const pasadas = rifas.filter((r) => r.finalizada).slice(0, 10);

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-6 text-center">
        <img
          src="/logo.png"
          alt="Rifas Vaqueras"
          className="mx-auto w-56 max-w-full"
        />
        <p className="mt-2 text-sm italic text-pergamino/80">
          Rifas con sangre vaquera y corazon ranchero
        </p>
      </header>

      <section className="px-4 pt-6">
        <h2
          className="mb-4 text-center text-xl text-cuero"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          RIFAS ACTIVAS
        </h2>

        {activas.length === 0 ? (
          <p className="rounded-xl bg-white p-5 text-center text-sm text-mezquite/60">
            Pronto abrimos la siguiente rifa.
          </p>
        ) : (
          activas.map((r) => <CardActiva key={r.id} rifa={r} />)
        )}
      </section>

      {pasadas.length > 0 && (
        <section className="pt-6">
          <h2
            className="mb-4 text-center text-xl text-cuero"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            YA SORTEADAS
          </h2>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4">
            {pasadas.map((r) => (
              <div key={r.id} className="w-[78%] shrink-0 snap-center">
                <CardSorteada rifa={r} />
              </div>
            ))}
          </div>
          <p className="px-4 text-center text-xs text-mezquite/50">
            Desliza para ver mas resultados
          </p>
        </section>
      )}
    </main>
  );
}