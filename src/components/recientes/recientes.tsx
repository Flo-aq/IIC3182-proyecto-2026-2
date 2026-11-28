"use client";

import { ChevronLeft, Copy, Info, LogIn } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BarraSuperior } from "@/components/comunes/barra-superior";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Reciente, useRecientes } from "@/lib/cuenta/recientes";
import { urlDeLogin, useSesion } from "@/lib/cuenta/sesion";
import { BOTON } from "@/lib/utilidades/botones";
import { useOrigen } from "@/lib/utilidades/cliente";
import { PAD, PAGINA, TITULO } from "@/lib/utilidades/estilos";
import { copiarConAviso } from "@/lib/utilidades/portapapeles";
import { cantidad } from "@/lib/utilidades/plural";
import { cn } from "@/lib/utils";

const MS_DIA = 24 * 60 * 60 * 1000;

/** "hoy", "ayer" o "hace 3 días", contando días de calendario y no horas. */
function hace(fecha: number, ahora: number): string {
  const inicio = (t: number) => new Date(new Date(t).getFullYear(), new Date(t).getMonth(), new Date(t).getDate()).getTime();
  const dias = Math.round((inicio(ahora) - inicio(fecha)) / MS_DIA);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  return `hace ${cantidad(dias, "día", "días")}`;
}

function Fila({ r, ahora, origen }: { r: Reciente; ahora: number; origen: string }) {
  return (
    <li className="rounded-2xl border p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold break-words">{r.titulo}</p>
          <p className="text-sm text-muted-foreground">{hace(r.fecha, ahora)}</p>
        </div>
        <Badge variant={r.rol === "creada" ? "lima" : undefined}>{r.rol === "creada" ? "Creada" : "Respondida"}</Badge>
      </div>
      <div className="mt-3 flex gap-2">
        <Link href={`/e/${r.slug}`} className={cn(buttonVariants(), BOTON.compacto, "flex-1")}>
          Abrir
        </Link>
        <Button type="button" variant="outline" className={cn(BOTON.compacto, "flex-1")} onClick={() => copiarConAviso(`${origen}/e/${r.slug}`, { exito: "Link copiado" })}>
          <Copy />
          Copiar link
        </Button>
      </div>
    </li>
  );
}

/**
 * Las reuniones que este navegador creó o respondió. Se guardan solo aquí, así que se avisa que desaparecen si se limpia el
 * caché; sin cuenta, abajo (siempre a la vista) va la invitación a iniciar sesión.
 */
export function Recientes() {
  const recientes = useRecientes();
  const { conCuenta } = useSesion();
  const origen = useOrigen();
  // La fecha de "ahora" se lee una vez por visita; el servidor no la usa (la lista siempre llega vacía de allá).
  const [ahora] = useState(() => Date.now());

  return (
    <div className={PAGINA}>
      <BarraSuperior ayuda="crear" />
      <main className={`mx-auto flex w-full max-w-xl flex-1 flex-col ${PAD}`}>
        <Link href="/" className="inline-flex min-h-9 w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" />
          Crear una reunión
        </Link>
        <h1 className={cn(TITULO.grande, "mt-2")}>Reuniones recientes</h1>
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-lime px-3 py-2 text-sm font-semibold">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Se guardan en este navegador. Si limpias el caché, desaparecen.
        </p>

        {recientes.length ? (
          <ul className="mt-4 flex flex-col gap-3 pb-6">
            {recientes.map((r) => (
              <Fila key={r.slug} r={r} ahora={ahora} origen={origen} />
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-2xl border p-6 text-center">
            <p className="font-semibold">No hay reuniones recientes en este navegador</p>
            <p className="mt-1 text-sm text-muted-foreground">Las que crees o respondas aparecerán aquí.</p>
            <Link href="/" className={cn(buttonVariants(), BOTON.secundario, "mt-4 w-full")}>
              Crear una reunión
            </Link>
          </div>
        )}
      </main>

      {/* Fijo abajo: en el celular como una hoja inferior; en pantalla ancha, al final de la lista con una línea que la separa. */}
      <div
        className={cn(
          "sticky bottom-0 mt-auto border-t bg-background pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-md:rounded-t-2xl max-md:shadow-[0_-6px_20px_rgb(0_0_0/0.12)]",
          PAD,
        )}
      >
        <div className="mx-auto flex w-full max-w-xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {conCuenta ? (
            <>
              <p className="text-sm">
                <b>Con tu cuenta, tus reuniones están en tu perfil.</b>
              </p>
              <Link href="/perfil" className={cn(buttonVariants({ variant: "outline" }), BOTON.secundario, "px-6")}>
                Ir a mi perfil
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm">
                <b>¿Quieres conservarlas?</b>
                <span className="block text-muted-foreground md:inline"> Inicia sesión para no perderlas.</span>
              </p>
              <a href={urlDeLogin("/perfil")} className={cn(buttonVariants(), BOTON.secundario, "px-6 md:shrink-0")}>
                <LogIn />
                Iniciar sesión con Google
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
