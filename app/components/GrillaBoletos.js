"use client";

import { useState, useMemo } from "react";
import ModalCompra from "./ModalCompra";
import { calcularTotal } from "@/lib/precios";

const COLORES = {
  disponible: "bg-disponible text-mezquite border border-gray-300",
  apartado: "bg-apartado text-white",
  pagado: "bg-pagado text-white",
};

const POR_PAGINA = 250;

export default function GrillaBoletos({
  boletos,
  precios,
  digitos,
  rifaId,
 cerrada = false,
  opcionesSuerte = "1,2,3,4,5",
  maxCompra = 15,
}) {
  const OPCIONES = opcionesSuerte
    .split(",")
    .map((n) => parseInt(n.trim(), 10))
    .filter((n) => !isNaN(n) && n > 0)
    .slice(0, 5);

  const [seleccionados, setSeleccionados] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [girando, setGirando] = useState(false);
  const [avisoSuerte, setAvisoSuerte] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [soloLibres, setSoloLibres] = useState(false);
  const [pagina, setPagina] = useState(0);

  const filtrados = useMemo(() => {
    let lista = boletos || [];

    if (soloLibres) {
      lista = lista.filter((b) => b.estado === "disponible");
    }

    const q = busqueda.trim();
    if (q !== "") {
      lista = lista.filter((b) =>
        String(b.numero).padStart(digitos, "0").includes(q)
      );
    }

    return lista;
  }, [boletos, busqueda, soloLibres, digitos]);

  const buscando = busqueda.trim() !== "" || soloLibres;
  const totalPaginas = Math.ceil(filtrados.length / POR_PAGINA);
  const hayPaginas = !buscando && totalPaginas > 1;

  const visibles = hayPaginas
    ? filtrados.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)
    : filtrados.slice(0, buscando ? 300 : POR_PAGINA);

 function alternar(numero, estado) {
    if (cerrada || estado !== "disponible") return;

    setSeleccionados((prev) => {
      if (prev.includes(numero)) {
        setAvisoSuerte("");
        return prev.filter((n) => n !== numero);
      }

      if (prev.length >= maxCompra) {
        setAvisoSuerte(
          `Puedes apartar maximo ${maxCompra} boletos por compra.`
        );
        return prev;
      }

      setAvisoSuerte("");
      return [...prev, numero];
    });
  }

 function tirarSuerte(cuantos) {
    if (cuantos > maxCompra) {
      setAvisoSuerte(
        `Puedes apartar maximo ${maxCompra} boletos por compra.`
      );
      return;
    }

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

  const total = calcularTotal(seleccionados.length, precios);

  const libresTotales = (boletos || []).filter(
    (b) => b.estado === "disponible"
  ).length;

  return (
    <>
      {!cerrada && OPCIONES.length > 0 && (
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

          <div
            className="mt-3 grid gap-2"
            style={{ gridTemplateColumns: `repeat(${OPCIONES.length}, 1fr)` }}
          >
            {OPCIONES.map((n) => (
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

      <div className="mb-3">
        <input
          type="text"
          inputMode="numeric"
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value.replace(/\D/g, ""));
            setPagina(0);
          }}
          placeholder="Busca tu numero"
          className="w-full rounded-xl border border-cuero/30 bg-white px-4 py-3 text-mezquite outline-none focus:border-cuero"
        />

        <div className="mt-2 flex items-center justify-between">
          <button
            onClick={() => {
              setSoloLibres(!soloLibres);
              setPagina(0);
            }}
            className={`rounded-lg px-3 py-2 text-xs font-bold transition active:scale-95 ${
              soloLibres
                ? "bg-cuero text-white"
                : "border border-cuero text-cuero"
            }`}
          >
            Solo disponibles
          </button>

          {(busqueda || soloLibres) && (
            <button
              onClick={() => {
                setBusqueda("");
                setSoloLibres(false);
                setPagina(0);
              }}
              className="text-xs text-mezquite/60 underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

{avisoSuerte && seleccionados.length >= maxCompra && (
        <p className="mb-3 rounded-xl border-2 border-oro bg-oro/20 px-3 py-2 text-center text-sm font-bold text-mezquite">
          {avisoSuerte}
        </p>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-3">
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-gray-300 bg-disponible" />
            Libre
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
        <span className="font-bold text-cuero">{libresTotales} libres</span>
      </div>

      {filtrados.length === 0 && (
        <p className="rounded-xl bg-white p-5 text-center text-sm text-mezquite/60">
          No hay boletos que coincidan.
        </p>
      )}

      {buscando && filtrados.length > 300 && (
        <p className="mb-2 rounded-lg bg-oro/20 px-3 py-2 text-center text-xs text-mezquite">
          Mostrando los primeros 300. Escribe mas digitos para afinar.
        </p>
      )}

      <div className="grid grid-cols-5 gap-2">
        {visibles.map((b) => {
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

      {hayPaginas && (
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={() => setPagina((p) => Math.max(0, p - 1))}
            disabled={pagina === 0}
            className="rounded-xl border border-cuero px-4 py-3 text-sm font-bold text-cuero transition active:scale-95 disabled:opacity-30"
          >
            Anterior
          </button>

          <span className="text-sm font-semibold text-mezquite">
            {pagina + 1} de {totalPaginas}
          </span>

          <button
            onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
            disabled={pagina >= totalPaginas - 1}
            className="rounded-xl border border-cuero px-4 py-3 text-sm font-bold text-cuero transition active:scale-95 disabled:opacity-30"
          >
            Siguiente
          </button>
        </div>
      )}

      {!cerrada && seleccionados.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40">
          <div className="mx-auto max-w-md border-t-2 border-oro bg-mezquite px-4 py-3">
          <div className="mb-2 flex items-center justify-between text-pergamino">
              <span className="text-sm">
                {seleccionados.length}{" "}
                {seleccionados.length === 1 ? "boleto" : "boletos"}
                {seleccionados.length >= maxCompra && (
                  <span className="ml-1 text-xs text-oro">(maximo)</span>
                )}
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
        alQuitarOcupados={(ocupados) =>
          setSeleccionados((prev) =>
            prev.filter((n) => !ocupados.includes(n))
          )
        }
      />
    </>
  );
}