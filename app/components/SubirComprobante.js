"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

async function comprimirImagen(archivo) {
  const MAX_LADO = 1400;

  const bitmap = await createImageBitmap(archivo);

  let ancho = bitmap.width;
  let alto = bitmap.height;

  if (ancho > MAX_LADO || alto > MAX_LADO) {
    if (ancho > alto) {
      alto = Math.round((alto * MAX_LADO) / ancho);
      ancho = MAX_LADO;
    } else {
      ancho = Math.round((ancho * MAX_LADO) / alto);
      alto = MAX_LADO;
    }
  }

  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;

  const ctx = lienzo.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close?.();

  const blob = await new Promise((resolve) =>
    lienzo.toBlob(resolve, "image/jpeg", 0.82)
  );

  if (!blob) return null;
  return blob;
}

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

    if (archivo.size > 15 * 1024 * 1024) {
      setAviso("La imagen es muy pesada. Maximo 15 MB.");
      return;
    }

    setSubiendo(true);
    setAviso("");

    let paraSubir = archivo;
    let extension = archivo.name.split(".").pop();

    try {
      const comprimida = await comprimirImagen(archivo);
      if (comprimida && comprimida.size < archivo.size) {
        paraSubir = comprimida;
        extension = "jpg";
      }
    } catch {
      paraSubir = archivo;
    }

    const nombre = `${grupo.id}-${Date.now()}.${extension}`;

    const { error: errorSubida } = await supabase.storage
      .from("comprobantes")
      .upload(nombre, paraSubir, { contentType: paraSubir.type });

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