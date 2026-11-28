"use client";

import { BookOpen } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BOTON } from "@/lib/utilidades/botones";
import { TITULO } from "@/lib/utilidades/estilos";
import { MAX_CLAVES } from "@/lib/reunion/limites";

// El modal de la primera visita: explica los campos que más confundieron. Se abre solo la primera vez en este navegador;
// después queda el ícono ⓘ de la pantalla. Si el navegador no guarda datos, no se muestra para no repetirse en cada visita.
const CLAVE = "wemeet:visto";
const oyentes = new Set<() => void>();

const yaVisto = (): boolean => {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return true;
  }
};

function marcarVisto(): void {
  try {
    localStorage.setItem(CLAVE, "1");
  } catch {
    // Sin almacenamiento no se puede recordar: el modal no se vuelve a abrir mientras la pantalla siga abierta.
  }
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void): () => void {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}

/** Los campos más confusos, con una explicación un poco más larga que la línea que lleva cada campo. */
const CAMPOS = [
  { id: "bloque", titulo: "Cada bloque dura", texto: "Divide el día en casillas del mismo tiempo. Con 30 min, cada casilla vale media hora y se marca de una vez." },
  { id: "bloqueos", titulo: "Bloquear horarios", texto: "Horas que nadie podrá marcar, como el almuerzo. Un bloqueo puede valer para varios días." },
  {
    id: "claves",
    titulo: "Integrantes clave",
    texto: `Hasta ${MAX_CLAVES} personas sin las que no hay reunión, como profe y ayudante. Quien responda dirá si lo es, y verás en violeta cuándo pueden.`,
  },
  { id: "tags", titulo: "Tags (solo con cuenta)", texto: "Etiquetas privadas para encontrar tus reuniones en tu perfil." },
] as const;

export function PrimeraVisita() {
  // En el servidor (y antes de leer el navegador) se da por visto: así el modal no aparece y desaparece al cargar.
  const visto = useSyncExternalStore(suscribir, yaVisto, () => true);
  const [cerrado, setCerrado] = useState(false);
  const [abierto, setAbierto] = useState<string | null>("bloque");
  const cerrar = () => {
    marcarVisto();
    setCerrado(true);
  };

  return (
    <Dialog open={!visto && !cerrado} onOpenChange={(o) => !o && cerrar()}>
      {/* Alto fijo: arriba el título y el propósito, en medio la lista (se desplaza si hace falta) y abajo los botones, siempre a la vista. */}
      <DialogContent className="flex h-[min(31rem,calc(100dvh-2rem))] max-w-[calc(100%-2rem)] flex-col gap-0 rounded-3xl p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 px-5 pt-5">
          <DialogTitle className={TITULO.grande}>Así funciona WeMeet</DialogTitle>
        </DialogHeader>
        <p className="shrink-0 px-5 pt-2 pb-5 text-sm">Crea una encuesta de horarios: tu grupo marca cuándo puede y tú eliges el mejor.</p>
        <h3 className="shrink-0 px-5 pb-2 text-xs font-bold">Una explicación de los campos más confusos</h3>
        <div className="scroll-grueso min-h-0 flex-1 overflow-y-auto px-5 pb-3">
          <Accordion value={abierto ? [abierto] : []} onValueChange={(v) => setAbierto((v[0] as string | undefined) ?? null)} className="overflow-clip rounded-2xl border bg-muted">
            {CAMPOS.map((c) => (
              <AccordionItem key={c.id} value={c.id}>
                <AccordionTrigger className="min-h-12 items-center rounded-none px-3.5 py-3 text-sm font-semibold hover:no-underline">{c.titulo}</AccordionTrigger>
                <AccordionContent className="px-3.5 pb-3.5 text-sm text-muted-foreground">{c.texto}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <div className="flex shrink-0 flex-col gap-1 border-t px-5 pt-3 pb-4">
          <Button className={`${BOTON.principal} w-full`} onClick={cerrar}>
            Entendido
          </Button>
          <Link href="/how-to" onClick={marcarVisto} className="inline-flex min-h-9 items-center justify-center gap-1.5 text-sm font-bold text-primary hover:underline">
            <BookOpen className="size-4" aria-hidden="true" />
            Ver el How to completo ›
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
