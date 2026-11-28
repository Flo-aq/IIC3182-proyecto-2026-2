import Link from "next/link";

const CLASE = "inline-flex min-h-9 items-center rounded-full px-2 text-[0.8125rem] font-bold text-primary hover:underline";

/**
 * Vínculos a "How to" y a las preguntas frecuentes (FAQ), iguales en todas las pantallas. Con `seccion`, abren directo en la
 * sección que corresponde a la pantalla donde estás (crear, responder, respuestas, compartir o perfil).
 */
export function EnlacesAyuda({ seccion }: { seccion?: string }) {
  const hash = seccion ? `#${seccion}` : "";
  return (
    <nav aria-label="Ayuda" className="flex items-center">
      <Link href={`/how-to${hash}`} className={CLASE}>
        How to
      </Link>
      <Link href={`/faq${hash}`} className={CLASE}>
        FAQ
      </Link>
    </nav>
  );
}
