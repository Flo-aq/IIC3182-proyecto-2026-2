"use client";

import Link from "next/link";
import { toast } from "sonner";

/** El aviso al guardar: confirma y lleva a la ayuda de cómo editar. Dura lo suficiente para leerlo y tocar el enlace. */
export function avisarGuardado() {
  toast.success("Respuesta guardada", {
    duration: 10_000,
    description: (
      <>
        ¿Te equivocaste?{" "}
        <Link href="/faq#editar-respuesta" className="font-bold text-primary underline underline-offset-2">
          Mira cómo editar
        </Link>
      </>
    ),
  });
}
