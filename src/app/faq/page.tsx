import { TITULO } from "@/lib/utilidades/estilos";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";

import { PaginaAyuda } from "@/components/ayuda/pagina-ayuda";
import { TextoRico } from "@/components/ayuda/texto-rico";
import { GRUPOS_PREGUNTAS } from "@/lib/ayuda/textos";

export const metadata: Metadata = { title: "FAQ · WeMeet" };

export default function Page() {
  return (
    <PaginaAyuda
      titulo="FAQ"
      intro="Preguntas frecuentes. Elige una pantalla."
      otra={{
        href: "/how-to",
        texto: "Ver cómo funciona, pantalla por pantalla →",
      }}
      secciones={GRUPOS_PREGUNTAS.map((g) => ({
        id: g.id,
        corto: g.corto,
        contenido: (
          <section
            aria-labelledby={`faq-${g.id}`}
            className="flex flex-col gap-2"
          >
            <h2
              id={`faq-${g.id}`}
              className={TITULO.medio}
            >
              {g.vista}
            </h2>
            <div className="overflow-clip rounded-2xl border">
              {g.preguntas.map((p) => (
                <details
                  key={p.pregunta}
                  // Con `id`, la pregunta se puede enlazar (por ejemplo /faq#editar-respuesta) y se abre sola.
                  id={p.id}
                  // Un script de la página puede abrirla antes de pintar (si la dirección lleva su id): ese `open` no viene del servidor.
                  suppressHydrationWarning
                  // Todas comparten el nombre: solo una pregunta queda abierta a la vez.
                  name="faq"
                  className="group border-b last:border-b-0"
                >
                  <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-[0.95rem] font-semibold [&::-webkit-details-marker]:hidden">
                    <span>
                      <TextoRico texto={p.pregunta} />
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="px-3.5 pb-3.5 text-sm text-muted-foreground">
                    <TextoRico texto={p.respuesta} />
                  </p>
                </details>
              ))}
            </div>
          </section>
        ),
      }))}
    />
  );
}
