"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SubirComprobante({ grupo, alSubir }) {
  const [subiendo, setSubiendo] = useState(false);
  const [aviso, setAviso] = useState("");

  async function manejarArchivo(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
      setAviso("Solo se aceptan imagenes.");
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setAviso("La imagen es muy pesada. Maximo 5 MB.");
      return;
    }

    setSubiendo(true);
    setAviso("");

    const extension = archivo.name.split(".").pop();
    const nombre = `${grupo.id}-${Date.now()}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from("comprobantes")
      .upload(nombre, archivo);

    if (errorSubida) {
      console.log("ERROR STORAGE:", errorSubida);
      setAviso("No se pudo subir. Intenta de nuevo.");
      setSubiendo(false);
      return;
    }

    const { data } = supabase.storage
      .from("comprobantes")
      .getPublicUrl(nombre);

    const { error: errorBoletos } = await supabase
      .from("boletos")
      .update({
        comprobante_url: data.publicUrl,
        comprobante_en: new Date().toISOString(),
      })
      .eq("grupo_compra", grupo.id);

    setSubiendo(false);

    if (errorBoletos) {
      console.log("ERROR BOLETOS:", errorBoletos);
      setAviso("Se subio la imagen pero no se ligo a tus boletos.");
      return;
    }

    alSubir?.();
  }

  if (grupo.comprobante) {
    return (
      <div className="rounded-xl bg-pagado/15 p-3 text-center">
        <p className="text-sm font-bold text-pagado">
          Comprobante enviado
        </p>
        <p className="mt-1 text-xs text-mezquite/60">
          Estamos revisando tu pago
        </p>
        {aviso && (
          <p className="mt-2 rounded-lg bg-oro/20 px-3 py-2 text-xs text-mezquite">
            {aviso}
          </p>
        )}
        <label className="mt-2 inline-block cursor-pointer text-xs text-cuero underline">
          {subiendo ? "Subiendo..." : "Cambiar comprobante"}
          <input
            type="file"
            accept="image/*"
            onChange={manejarArchivo}
            disabled={subiendo}
            className="hidden"
          />
        </label>
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-dashed border-cuero/40 p-3 text-center">
      {aviso && (
        <p className="mb-2 rounded-lg bg-oro/20 px-3 py-2 text-xs text-mezquite">
          {aviso}
        </p>
      )}

      <label className="block cursor-pointer rounded-lg bg-cuero py-3 text-sm font-bold text-white active:bg-mezquite">
        {subiendo ? "Subiendo..." : "SUBIR COMPROBANTE"}
        <input
          type="file"
          accept="image/*"
          onChange={manejarArchivo}
          disabled={subiendo}
          className="hidden"
        />
      </label>
    </div>
  );
}