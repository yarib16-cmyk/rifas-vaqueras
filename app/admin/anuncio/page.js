"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default function Anuncio() {
  const [rifa, setRifa] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 8000);
    return () => clearInterval(t);
  }, []);

  async function cargar() {
    const { data } = await supabase
      .from("rifas")
      .select(
        "id, titulo, premio, folio, boleto_ganador, ganador_nombre, numero_completo, sorteo_referencia, numero_final, finalizada, en_vivo"
      )
      .or("en_vivo.eq.true,finalizada.eq.true")
      .order("creada_en", { ascending: false })
      .limit(1)
      .maybeSingle();

    setRifa(data || null);
    setCargando(false);
  }

  const digitos = rifa ? String(rifa.numero_final).length : 3;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center">
      {cargando && <p className="text-white/40">Cargando...</p>}

      {!cargando && !rifa && (
        <p className="text-white/40">
          Enciende EN VIVO en Cierre de ventas para usar esta pantalla.
        </p>
      )}

      {rifa && (
        <>
          {rifa.folio && (
            <p className="text-sm tracking-[0.3em] text-oro/60">
              RIFA No. {String(rifa.folio).padStart(3, "0")}
            </p>
          )}

          <h1
            className="mt-2 text-3xl text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            {rifa.titulo}
          </h1>

          {rifa.premio && (
            <p className="mt-1 text-lg text-white/60">{rifa.premio}</p>
          )}

          {rifa.boleto_ganador === null ? (
            <p className="mt-16 animate-pulse text-2xl font-bold tracking-widest text-white/70">
              EN VIVO AHORA
            </p>
          ) : (
            <>
              <p className="mt-12 text-xs uppercase tracking-[0.3em] text-white/40">
                Boleto ganador
              </p>
              <p
                className="text-[26vw] leading-none text-oro"
                style={{ fontFamily: "var(--font-rye)" }}
              >
                {String(rifa.boleto_ganador).padStart(digitos, "0")}
              </p>

              {rifa.ganador_nombre && (
                <p className="mt-6 text-2xl font-bold text-white">
                  {rifa.ganador_nombre}
                </p>
              )}

              {rifa.numero_completo && (
                <p className="mt-6 font-mono text-base tracking-widest text-white/50">
                  Numero completo: {rifa.numero_completo}
                </p>
              )}

              {rifa.sorteo_referencia && (
                <p className="mt-1 text-xs text-white/30">
                  {rifa.sorteo_referencia}
                </p>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}