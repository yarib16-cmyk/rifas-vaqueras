"use client";

import { useState } from "react";

export default function GaleriaPremio({ fotos, alt, apagada = false }) {
  const [actual, setActual] = useState(0);

  const lista = (fotos || []).filter(Boolean);

  if (lista.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl bg-cuero-claro">
        <span className="text-sm text-white/80">Sin foto</span>
      </div>
    );
  }

  if (lista.length === 1) {
    return (
      <img
        src={lista[0]}
        alt={alt}
        className={`aspect-square w-full rounded-2xl object-cover ${
          apagada ? "opacity-70 grayscale-[35%]" : ""
        }`}
      />
    );
  }

  return (
    <div>
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-2xl">
        {lista.map((f, i) => (
          <img
            key={i}
            src={f}
            alt={`${alt} ${i + 1}`}
            onLoad={() => {}}
            className={`aspect-square w-full shrink-0 snap-center rounded-2xl object-cover ${
              apagada ? "opacity-70 grayscale-[35%]" : ""
            }`}
          />
        ))}
      </div>

      <div className="mt-2 flex justify-center gap-1.5">
        {lista.map((_, i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full bg-cuero/40"
          />
        ))}
      </div>

      <p className="mt-1 text-center text-xs text-mezquite/50">
        Desliza para ver mas fotos
      </p>
    </div>
  );
}