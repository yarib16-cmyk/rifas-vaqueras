"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminClientes() {
  const router = useRouter();
  const [autorizado, setAutorizado] = useState(false);

  const [telPass, setTelPass] = useState("");
  const [clientePass, setClientePass] = useState(null);
  const [comprasCliente, setComprasCliente] = useState([]);
  const [avisoPass, setAvisoPass] = useState("");
  const [buscandoPass, setBuscandoPass] = useState(false);
  const [borrandoPass, setBorrandoPass] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.push("/admin");
      else setAutorizado(true);
    });
  }, [router]);

  async function buscarClientePass() {
    const texto = telPass.trim();

    if (texto.length < 3) {
      setAvisoPass("Escribe al menos 3 letras o digitos.");
      return;
    }

    setBuscandoPass(true);
    setAvisoPass("");
    setClientePass(null);
    setComprasCliente([]);

    const soloDigitos = texto.replace(/\D/g, "");
    const esNumero = soloDigitos.length >= 3;

    let consulta = supabase
      .from("clientes")
      .select(
        "id, nombre, apellidos, estado, telefono, lada, password_creada_en"
      );

    if (esNumero) {
      consulta = consulta.ilike("telefono", `%${soloDigitos}%`);
    } else {
      consulta = consulta.or(
        `nombre.ilike.%${texto}%,apellidos.ilike.%${texto}%`
      );
    }

    const { data } = await consulta.limit(5);

    if (!data || data.length === 0) {
      setBuscandoPass(false);
      setAvisoPass("No encontramos ningun cliente con ese dato.");
      return;
    }

    if (data.length > 1) {
      setBuscandoPass(false);
      setAvisoPass(
        `Encontramos ${data.length} clientes. Escribe el dato mas completo.`
      );
      return;
    }

    const cli = data[0];
    setClientePass(cli);

    const { data: bols } = await supabase
      .from("boletos")
      .select(
        "numero, estado, folio_compra, grupo_compra, rifas(titulo, folio, finalizada)"
      )
      .eq("cliente_id", cli.id)
      .order("numero");

    const porGrupo = {};
    (bols || []).forEach((b) => {
      const clave = b.grupo_compra || "sin-grupo";
      if (!porGrupo[clave]) {
        porGrupo[clave] = {
          folio: b.folio_compra,
          rifa: b.rifas?.titulo ?? "Rifa",
          rifaFolio: b.rifas?.folio ?? null,
          finalizada: b.rifas?.finalizada ?? false,
          estado: b.estado,
          numeros: [],
        };
      }
      porGrupo[clave].numeros.push(b.numero);
    });

    setComprasCliente(Object.values(porGrupo));
    setBuscandoPass(false);
  }

  async function borrarPassword() {
    if (!clientePass) return;

    if (
      !confirm(
        `Borrar la contrasena de ${clientePass.nombre}? Tendra que crear una nueva la proxima vez que entre.`
      )
    )
      return;

    setBorrandoPass(true);

    const { data: ok } = await supabase.rpc("borrar_password", {
      p_cliente_id: clientePass.id,
    });

    setBorrandoPass(false);

    if (!ok) {
      setAvisoPass("No se pudo borrar. Intenta de nuevo.");
      return;
    }

    setClientePass({ ...clientePass, password_creada_en: null });
    setAvisoPass("Contrasena borrada. Avisale que ya puede crear una nueva.");
  }

  if (!autorizado) {
    return <div className="p-6 text-mezquite">Verificando...</div>;
  }

  return (
    <main className="min-h-screen pb-12">
      <header className="px-4 pt-5">
        <h1 className="text-2xl font-bold text-mezquite">Clientes</h1>
        <p className="mt-1 text-sm text-mezquite/60">
          Busca por telefono o nombre y consulta sus compras
        </p>
      </header>

      <section className="px-4 pt-5">
        <div className="rounded-2xl bg-white p-4 lg:max-w-2xl">
          <div className="flex gap-2">
            <input
              type="text"
              value={telPass}
              onChange={(e) => setTelPass(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && buscarClientePass()}
              placeholder="Telefono o nombre"
              className="flex-1 rounded-xl border border-cuero/30 px-4 py-3 text-mezquite outline-none focus:border-cuero"
            />
            <button
              onClick={buscarClientePass}
              disabled={buscandoPass}
              className="rounded-xl bg-cuero px-5 font-bold text-white transition active:scale-95 disabled:opacity-50"
            >
              {buscandoPass ? "..." : "Buscar"}
            </button>
          </div>

          <p className="mt-2 text-xs text-mezquite/50">
            Verifica la identidad de quien pide antes de borrar una contrasena.
          </p>

          {avisoPass && (
            <p className="mt-3 rounded-lg bg-oro/20 px-3 py-2 text-sm text-mezquite">
              {avisoPass}
            </p>
          )}
        </div>
      </section>

      {clientePass && (
        <section className="px-4 pt-4">
          <div className="rounded-2xl bg-white p-4 lg:max-w-2xl">
            <p className="text-lg font-bold text-mezquite">
              {clientePass.nombre} {clientePass.apellidos}
            </p>
            <p className="text-sm text-mezquite/60">{clientePass.estado}</p>
            <p className="font-mono text-sm text-mezquite/60">
              +{clientePass.lada} {clientePass.telefono}
            </p>

            {comprasCliente.length > 0 && (
              <div className="mt-4 border-t border-cuero/20 pt-4">
                <p className="mb-2 text-sm font-bold text-cuero">
                  Sus compras ({comprasCliente.length})
                </p>
                {comprasCliente.map((c, i) => (
                  <div
                    key={i}
                    className="mb-2 rounded-xl bg-pergamino/60 p-3 text-sm"
                  >
                    <div className="flex justify-between">
                      <span className="font-bold text-mezquite">
                        {c.rifaFolio
                          ? `No. ${String(c.rifaFolio).padStart(3, "0")} · `
                          : ""}
                        {c.rifa}
                      </span>
                      {c.folio && (
                        <span className="font-mono font-bold text-cuero">
                          Folio {c.folio}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-mezquite/60">
                      {c.numeros.length}{" "}
                      {c.numeros.length === 1 ? "boleto" : "boletos"}:{" "}
                      {c.numeros.join(", ")}
                    </p>
                    <p
                      className={`mt-1 text-xs font-bold ${
                        c.estado === "pagado" ? "text-pagado" : "text-apartado"
                      }`}
                    >
                      {c.finalizada
                        ? "Rifa ya sorteada"
                        : c.estado === "pagado"
                        ? "Pagado"
                        : "Pendiente de pago"}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {comprasCliente.length === 0 && (
              <p className="mt-3 text-sm text-mezquite/50">
                Este cliente todavia no tiene compras.
              </p>
            )}

            <div className="mt-4 border-t border-cuero/20 pt-4">
              {clientePass.password_creada_en ? (
                <>
                  <p className="text-xs text-mezquite/60">
                    Contrasena creada:{" "}
                    {new Date(clientePass.password_creada_en).toLocaleString(
                      "es-MX"
                    )}
                  </p>
                  <button
                    onClick={borrarPassword}
                    disabled={borrandoPass}
                    className="mt-2 w-full rounded-xl bg-oxido py-3 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50 lg:w-auto lg:px-6"
                  >
                    {borrandoPass ? "..." : "BORRAR CONTRASENA"}
                  </button>
                </>
              ) : (
                <p className="text-sm font-bold text-pagado">
                  Sin contrasena. Puede crear una al entrar.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}