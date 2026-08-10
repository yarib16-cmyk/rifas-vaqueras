"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginAdmin() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.push("/admin/panel");
    });
  }, [router]);

  async function entrar() {
    if (!correo || !clave) {
      setAviso("Escribe tu correo y contrasena.");
      return;
    }

    setCargando(true);
    setAviso("");

    const { error } = await supabase.auth.signInWithPassword({
      email: correo.trim(),
      password: clave,
    });

    setCargando(false);

    if (error) {
      setAviso("Correo o contrasena incorrectos.");
      return;
    }

    router.push("/admin/panel");
  }

  return (
    <main className="flex min-h-screen flex-col justify-center px-6">
      <div className="mb-8 text-center">
        <h1
          className="text-3xl text-cuero"
          style={{ fontFamily: "var(--font-rye)" }}
        >
          RIFAS VAQUERAS
        </h1>
        <p className="mt-1 text-sm text-mezquite/60">Panel de administracion</p>
      </div>

      <div className="rounded-2xl bg-white p-5">
        <label className="block text-sm font-semibold text-mezquite">
          Correo
        </label>
        <input
          type="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
        />

        <label className="mt-4 block text-sm font-semibold text-mezquite">
          Contrasena
        </label>
        <input
          type="password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && entrar()}
          className="mt-1 w-full rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
        />

        {aviso && (
          <p className="mt-3 rounded-lg bg-oxido/15 px-3 py-2 text-sm text-oxido">
            {aviso}
          </p>
        )}

        <button
          onClick={entrar}
          disabled={cargando}
          className="mt-5 w-full rounded-xl bg-cuero py-4 font-bold text-white disabled:opacity-50"
        >
          {cargando ? "Entrando..." : "ENTRAR"}
        </button>
      </div>
    </main>
  );
}