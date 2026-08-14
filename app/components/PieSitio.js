import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default async function PieSitio() {
  const { data: config } = await supabase
    .from("configuracion")
    .select("facebook")
    .eq("id", 1)
    .single();

  const facebook = config?.facebook || "";

  return (
    <footer className="mt-10 bg-mezquite px-4 py-6">
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-center">
        <Link href="/ganadores" className="text-xs text-oro underline">
          Ganadores
        </Link>
        <Link href="/faq" className="text-xs text-oro underline">
          Preguntas frecuentes
        </Link>
        <Link href="/contacto" className="text-xs text-oro underline">
          Contacto
        </Link>
        <Link href="/terminos" className="text-xs text-oro underline">
          Terminos y condiciones
        </Link>
        <Link href="/privacidad" className="text-xs text-oro underline">
          Aviso de privacidad
        </Link>
      </div>

      {facebook && (
        <div className="mt-4 text-center">
          <a
            href={facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-pergamino/80 underline"
          >
            Siguenos en Facebook
          </a>
        </div>
      )}

      <p className="mt-4 text-center text-[10px] text-pergamino/40">
        Rifas Vaqueras
      </p>
      <div className="h-20" />
    </footer>
  );
}