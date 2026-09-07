"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function aTexto(valor) {
  if (valor === null || valor === undefined) return "";
  const s = String(valor);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function fechaHora(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-MX");
}

export default function ExportarDatos() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [rifas, setRifas] = useState([]);
  const [rifaActiva, setRifaActiva] = useState("");
  const [generando, setGenerando] = useState(false);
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
      .select("id, titulo, folio, finalizada")
      .order("creada_en", { ascending: false });

    setRifas(data || []);
    if (data && data.length > 0) setRifaActiva(data[0].id);
  }

  function descargar(nombre, filas) {
    const contenido = "\uFEFF" + filas.map((f) => f.join(",")).join("\r\n");
    const blob = new Blob([contenido], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportarBoletos() {
    setGenerando(true);
    setAviso("");

    const rifa = rifas.find((r) => r.id === rifaActiva);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, estado, folio_compra, grupo_compra, comprobante_url, comprobante_en, apartado_en, pagado_en, clientes(nombre, apellidos, estado, telefono, lada)"
      )
      .eq("rifa_id", rifaActiva)
      .order("numero");

    setGenerando(false);

    if (!bols || bols.length === 0) {
      setAviso("Esa rifa no tiene boletos.");
      return;
    }

    const filas = [
      [
        "Numero",
        "Estado",
        "Folio de pago",
        "Nombre",
        "Apellidos",
        "Estado del cliente",
        "Telefono",
        "Apartado el",
        "Pagado el",
        "Comprobante recibido",
        "Link del comprobante",
      ].map(aTexto),
    ];

    bols.forEach((b) => {
      filas.push(
        [
          String(b.numero),
          b.estado,
          b.folio_compra ?? "",
          b.clientes?.nombre ?? "",
          b.clientes?.apellidos ?? "",
          b.clientes?.estado ?? "",
          b.clientes ? `+${b.clientes.lada} ${b.clientes.telefono}` : "",
          fechaHora(b.apartado_en),
          fechaHora(b.pagado_en),
          fechaHora(b.comprobante_en),
          b.comprobante_url ?? "",
        ].map(aTexto)
      );
    });

    const nombreArchivo = `boletos-${
      rifa?.folio ? "rifa" + String(rifa.folio).padStart(3, "0") : "rifa"
    }-${new Date().toISOString().slice(0, 10)}.csv`;

    descargar(nombreArchivo, filas);
    setAviso(`Listo. Se exportaron ${bols.length} boletos.`);
  }

  async function exportarClientes() {
    setGenerando(true);
    setAviso("");

    const { data: cls } = await supabase
      .from("clientes")
      .select("nombre, apellidos, estado, telefono, lada, creado_en")
      .order("creado_en", { ascending: false });

    setGenerando(false);

    if (!cls || cls.length === 0) {
      setAviso("Todavia no tienes clientes registrados.");
      return;
    }

    const filas = [
      ["Nombre", "Apellidos", "Estado", "Telefono", "Registrado el"].map(
        aTexto
      ),
    ];

    cls.forEach((c) => {
      filas.push(
        [
          c.nombre ?? "",
          c.apellidos ?? "",
          c.estado ?? "",
          `+${c.lada} ${c.telefono}`,
          fechaHora(c.creado_en),
        ].map(aTexto)
      );
    });

    descargar(
      `clientes-${new Date().toISOString().slice(0, 10)}.csv`,
      filas
    );
    setAviso(`Listo. Se exportaron ${cls.length} clientes.`);
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="px-4 pt-5">
        <h1 className="text-2xl font-bold text-mezquite">Exportar datos</h1>
        <p className="mt-1 text-sm text-mezquite/60">
          Descarga tu respaldo en Excel
        </p>
      </header>

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4 lg:max-w-2xl">
          <h2 className="font-bold text-mezquite">Boletos de una rifa</h2>
          <p className="mt-1 text-sm text-mezquite/60">
            Incluye numero, comprador, telefono, folio, estado y fechas.
          </p>

          <select
            value={rifaActiva}
            onChange={(e) => setRifaActiva(e.target.value)}
            className="mt-3 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          >
            {rifas.map((r) => (
              <option key={r.id} value={r.id}>
                {r.folio ? `No. ${String(r.folio).padStart(3, "0")} · ` : ""}
                {r.titulo}
                {r.finalizada ? " (sorteada)" : ""}
              </option>
            ))}
          </select>

          <button
            onClick={exportarBoletos}
            disabled={generando || !rifaActiva}
            className="mt-3 w-full rounded-xl bg-cuero py-3 font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            {generando ? "Generando..." : "DESCARGAR BOLETOS"}
          </button>
        </div>
      </section>

      <section className="px-4 pt-4">
        <div className="rounded-2xl bg-white p-4 lg:max-w-2xl">
          <h2 className="font-bold text-mezquite">Todos tus clientes</h2>
          <p className="mt-1 text-sm text-mezquite/60">
            Nombre, telefono, estado y fecha de registro.
          </p>

          <button
            onClick={exportarClientes}
            disabled={generando}
            className="mt-3 w-full rounded-xl border-2 border-cuero py-3 font-bold text-cuero transition active:scale-95 disabled:opacity-50"
          >
            {generando ? "Generando..." : "DESCARGAR CLIENTES"}
          </button>
        </div>
      </section>

      {aviso && (
        <section className="px-4 pt-4">
          <p className="rounded-xl bg-oro/20 px-4 py-3 text-sm font-semibold text-mezquite lg:max-w-2xl">
            {aviso}
          </p>
        </section>
      )}

      <section className="px-4 pt-5">
        <div className="rounded-2xl border border-oro/40 bg-oro/10 p-4 lg:max-w-2xl">
          <p className="text-sm font-bold text-mezquite">
            Hazlo despues de cada sorteo
          </p>
          <p className="mt-1 text-sm text-mezquite/70">
            Guarda estos archivos fuera de tu computadora, en tu Drive o
            correo. Son tu prueba de quien compro que boleto y cuando pago.
          </p>
        </div>
      </section>
    </main>
  );
}