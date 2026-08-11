"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ConfiguracionAdmin() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);
  const [config, setConfig] = useState(null);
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
      .from("configuracion")
      .select("*")
      .eq("id", 1)
      .single();

    setConfig(data);
  }

  function cambiar(campo, valor) {
    setConfig((c) => ({ ...c, [campo]: valor }));
  }

  async function guardar() {
    setGuardando(true);
    setAviso("");

    const { id, actualizado_en, ...datos } = config;

    const { error } = await supabase
      .from("configuracion")
      .update({ ...datos, actualizado_en: new Date().toISOString() })
      .eq("id", 1);

    setGuardando(false);

    if (error) {
      setAviso("No se pudo guardar: " + error.message);
      return;
    }

    setAviso("Cambios guardados.");
  }

  if (!autorizado || !config) {
    return <div className="p-6 text-mezquite">Cargando...</div>;
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="bg-mezquite px-4 py-4">
        <h1
          className="text-xl text-oro"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          CONFIGURACION
        </h1>
        <Link
          href="/admin/panel"
          className="mt-1 block text-xs text-pergamino/60"
        >
          Volver al panel
        </Link>
      </header>

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 font-bold text-mezquite">Contacto</h2>

          <label className="block text-sm font-semibold text-mezquite">
            WhatsApp (para el enlace)
          </label>
          <input
            value={config.whatsapp || ""}
            onChange={(e) => cambiar("whatsapp", e.target.value)}
            placeholder="5217751111314"
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
          <p className="mb-3 mt-1 text-xs text-mezquite/50">
            Formato: 52 + 1 + tus 10 digitos, sin espacios
          </p>

          <label className="block text-sm font-semibold text-mezquite">
            WhatsApp (como se muestra)
          </label>
          <input
            value={config.whatsapp_visible || ""}
            onChange={(e) => cambiar("whatsapp_visible", e.target.value)}
            placeholder="775 111 1314"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Facebook (URL completa)
          </label>
          <input
            value={config.facebook || ""}
            onChange={(e) => cambiar("facebook", e.target.value)}
            placeholder="https://facebook.com/tupagina"
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
        </div>
      </section>

      <section className="px-4 pt-4">
        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 font-bold text-mezquite">Metodo de pago 1</h2>

          <label className="block text-sm font-semibold text-mezquite">
            Tipo
          </label>
          <input
            value={config.pago1_tipo || ""}
            onChange={(e) => cambiar("pago1_tipo", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Titular
          </label>
          <input
            value={config.pago1_titular || ""}
            onChange={(e) => cambiar("pago1_titular", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Banco
          </label>
          <input
            value={config.pago1_banco || ""}
            onChange={(e) => cambiar("pago1_banco", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Etiqueta del numero
          </label>
          <input
            value={config.pago1_etiqueta || ""}
            onChange={(e) => cambiar("pago1_etiqueta", e.target.value)}
            placeholder="CLABE"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Numero
          </label>
          <input
            value={config.pago1_numero || ""}
            onChange={(e) => cambiar("pago1_numero", e.target.value)}
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
        </div>
      </section>

      <section className="px-4 pt-4">
        <div className="rounded-2xl bg-white p-4">
          <h2 className="mb-3 font-bold text-mezquite">Metodo de pago 2</h2>

          <label className="block text-sm font-semibold text-mezquite">
            Tipo
          </label>
          <input
            value={config.pago2_tipo || ""}
            onChange={(e) => cambiar("pago2_tipo", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Titular
          </label>
          <input
            value={config.pago2_titular || ""}
            onChange={(e) => cambiar("pago2_titular", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Banco
          </label>
          <input
            value={config.pago2_banco || ""}
            onChange={(e) => cambiar("pago2_banco", e.target.value)}
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Etiqueta del numero
          </label>
          <input
            value={config.pago2_etiqueta || ""}
            onChange={(e) => cambiar("pago2_etiqueta", e.target.value)}
            placeholder="Tarjeta"
            className="mb-3 mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />

          <label className="block text-sm font-semibold text-mezquite">
            Numero
          </label>
          <input
            value={config.pago2_numero || ""}
            onChange={(e) => cambiar("pago2_numero", e.target.value)}
            className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
          />
        </div>
      </section>

      <section className="px-4 pt-4">
        {aviso && (
          <p className="mb-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
            {aviso}
          </p>
        )}

        <button
          onClick={guardar}
          disabled={guardando}
          className="w-full rounded-xl bg-cuero py-4 font-bold text-white transition active:scale-95 disabled:opacity-50"
        >
          {guardando ? "Guardando..." : "GUARDAR CAMBIOS"}
        </button>
      </section>
    </main>
  );
}