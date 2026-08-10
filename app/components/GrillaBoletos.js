"use client";

import { useState } from "react";
import ModalCompra from "./ModalCompra";

const COLORES = {
  disponible: "bg-disponible text-mezquite border border-gray-300",
  apartado: "bg-apartado text-white",
  pagado: "bg-pagado text-white",
};

export default function GrillaBoletos({
  boletos,
  precios,
  digitos,
  rifaId,
  cerrada = false,
}) {
  const [seleccionados, setSeleccionados] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [girando, setGirando] = useState(false);
  const [avisoSuerte, setAvisoSuerte] = useState("");

  function alternar(numero, estado) {
    if (cerrada || estado !== "disponible") return;

    setSeleccionados((prev) =>
      prev.includes(numero)
        ? prev.filter((n) => n !== numero)
        : [...prev, numero]
    );
  }

  function calcularTotal() {
    const cantidad = seleccionados.length;
    if (cantidad === 0) return 0;

    const tarifa = precios?.find((p) => p.cantidad === cantidad);
    if (tarifa) return Number(tarifa.precio_total);

    const unitario = precios?.find((p) => p.cantidad === 1);
    return unitario ? Number(unitario.precio_total) * cantidad : 0;
  }

  function tirarSuerte(cuantos) {
    const libres = (boletos || [])
      .filter((b) => b.estado === "disponible")
      .map((b) => b.numero);

    if (libres.length < cuantos) {
      setAvisoSuerte("Ya no quedan suficientes boletos disponibles.");
      return;
    }

    setGirando(true);
    setAvisoSuerte("");

    let vueltas = 0;
    const intervalo = setInterval(() => {
      const azar = [];
      const copia = [...libres];

      for (let i = 0; i < cuantos; i++) {
        const idx = Math.floor(Math.random() * copia.length);
        azar.push(copia[idx]);
        copia.splice(idx, 1);
      }

      setSeleccionados(azar.sort((a, b) => a - b));
      vueltas++;

      if (vueltas >= 8) {
        clearInterval(intervalo);
        setGirando(false);
      }
    }, 120);
  }

  const total = calcularTotal();

  return (
    <>
      {!cerrada && (
        <div className="mb-5 rounded-2xl bg-mezquite p-4">
          <p
            className="text-center text-lg text-oro"
            style={{ fontFamily: "var(--font-rye)" }}
          >
            MAQUINA DE LA SUERTE
          </p>
          <p className="mt-1 text-center text-xs text-pergamino/70">
            Deja que la suerte elija por ti
          </p>

          <div className="mt-3 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => tirarSuerte(n)}
                disabled={girando}
                className="rounded-xl bg-oro py-3 text-lg font-bold text-mezquite transition active:scale-95 active:bg-cuero active:text-white disabled:opacity-50"
              >
                {n}
              </button>
            ))}
          </div>

          {avisoSuerte && (
            <p className="mt-2 text-center text-xs text-pergamino">
              {avisoSuerte}
            </p>
          )}
        </div>
      )}

      <div className="mb-4 flex gap-4 text-xs">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-gray-300 bg-disponible" />
          Disponible
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-apartado" />
          Apartado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-pagado" />
          Pagado
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {boletos?.map((b) => {
          const activo = seleccionados.includes(b.numero);

          return (
            <button
              key={b.numero}
              onClick={() => alternar(b.numero, b.estado)}
              disabled={cerrada || b.estado !== "disponible"}
              className={`rounded-lg py-3 text-center text-sm font-bold transition active:scale-95 ${
                activo
                  ? "bg-cuero text-white ring-2 ring-oro"
                  : COLORES[b.estado] ?? COLORES.disponible
              } ${cerrada ? "opacity-70" : ""}`}
            >
              {String(b.numero).padStart(digitos, "0")}
            </button>
          );
        })}
      </div>

      {!cerrada && seleccionados.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 border-t-2 border-oro bg-mezquite px-4 py-3">
          <div className="mb-2 flex items-center justify-between text-pergamino">
            <span className="text-sm">
              {seleccionados.length}{" "}
              {seleccionados.length === 1 ? "boleto" : "boletos"}
            </span>
            <span className="text-xl font-bold text-oro">${total}</span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setSeleccionados([])}
              className="rounded-xl border border-pergamino/40 px-4 py-3 text-sm text-pergamino"
            >
              Limpiar
            </button>
            <button
              onClick={() => setModalAbierto(true)}
              disabled={girando}
              className="flex-1 rounded-xl bg-oro py-3 font-bold text-mezquite transition active:scale-95 active:bg-cuero active:text-white disabled:opacity-50"
            >
              COMPRAR
            </button>
          </div>
        </div>
      )}

      <ModalCompra
        abierto={modalAbierto}
        cerrar={() => setModalAbierto(false)}
        seleccionados={seleccionados}
        total={total}
        rifaId={rifaId}
        digitos={digitos}
        alConfirmar={() => setSeleccionados([])}
      />
    </>
  );
}