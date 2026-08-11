"use client";

import { useState, useEffect } from "react";

export default function Contador({ expira }) {
  const [restante, setRestante] = useState(null);
  const [vencido, setVencido] = useState(false);

  useEffect(() => {
    if (!expira) return;

    function calcular() {
      const ms = new Date(expira).getTime() - Date.now();

      if (ms <= 0) {
        setVencido(true);
        setRestante(null);
        return;
      }

      setVencido(false);
      setRestante({
        horas: Math.floor(ms / 3600000),
        minutos: Math.floor((ms % 3600000) / 60000),
        segundos: Math.floor((ms % 60000) / 1000),
      });
    }

    calcular();
    const t = setInterval(calcular, 1000);
    return () => clearInterval(t);
  }, [expira]);

  if (!expira) return null;

  if (vencido) {
    return (
      <p className="rounded-lg bg-oxido/15 px-3 py-2 text-center text-xs font-bold text-oxido">
        Tiempo agotado. Estos boletos pueden liberarse en cualquier momento.
      </p>
    );
  }

  if (!restante) return null;

  const urgente = restante.horas < 2;

  return (
    <div
      className={`rounded-lg px-3 py-2 text-center ${
        urgente ? "bg-oxido/15" : "bg-oro/20"
      }`}
    >
      <p className="text-xs text-mezquite/60">Tiempo para pagar</p>
      <p
        className={`font-mono text-lg font-bold ${
          urgente ? "text-oxido" : "text-mezquite"
        }`}
      >
        {String(restante.horas).padStart(2, "0")}:
        {String(restante.minutos).padStart(2, "0")}:
        {String(restante.segundos).padStart(2, "0")}
      </p>
    </div>
  );
}