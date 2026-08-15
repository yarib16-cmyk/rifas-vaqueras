"use client";

import { useState } from "react";

export default function BotonCompartir({ titulo, texto }) {
  const [copiado, setCopiado] = useState(false);

  function url() {
    if (typeof window === "undefined") return "";
    return window.location.href;
  }

  function porWhatsApp() {
    const mensaje = `${texto}\n\n${url()}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(mensaje)}`,
      "_blank"
    );
  }

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(url());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={porWhatsApp}
        className="flex-1 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white transition active:scale-95"
      >
        COMPARTIR POR WHATSAPP
      </button>
      <button
        onClick={copiarLink}
        className="rounded-xl border-2 border-cuero px-4 py-3 text-sm font-bold text-cuero transition active:scale-95"
      >
        {copiado ? "Copiado" : "Copiar link"}
      </button>
    </div>
  );
}