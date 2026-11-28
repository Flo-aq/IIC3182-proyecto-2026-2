"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { eliminarReunion } from "@/lib/api/reuniones";
import { BOTON } from "@/lib/utilidades/botones";
import { cantidad, plural } from "@/lib/utilidades/plural";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  /** Cuántas personas ya respondieron (se borran con la reunión). */
  respondieron: number;
  /** El nombre con que quien organiza entró a la reunión: con él (sin cuenta) se puede eliminar desde cualquier dispositivo. */
  nombre?: string;
  /** Se llama cuando la reunión ya se eliminó, antes de salir de la pantalla. */
  onEliminada?: () => void;
};

/** Pide confirmar antes de eliminar la reunión para siempre: casilla, y cuántas respuestas se pierden. */
export function EliminarDialog({ open, onOpenChange, slug, respondieron, nombre, onEliminada }: Props) {
  const router = useRouter();
  const [entiendo, setEntiendo] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  const cambiarAbierto = (abierto: boolean) => {
    if (!abierto) setEntiendo(false);
    onOpenChange(abierto);
  };

  const eliminar = async () => {
    if (!entiendo || eliminando) return;
    setEliminando(true);
    try {
      await eliminarReunion(slug, { nombre });
      onEliminada?.();
      toast.success("Reunión eliminada");
      router.push("/");
    } catch (e) {
      toast.error((e as Error).message);
      setEliminando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={cambiarAbierto}>
      <DialogContent className="max-w-[calc(100%-3rem)] rounded-3xl p-6 sm:max-w-sm">
        <DialogHeader className="gap-2">
          <DialogTitle className="font-heading text-lg font-extrabold tracking-tight">¿Eliminar la reunión?</DialogTitle>
          <DialogDescription>
            {respondieron > 0 ? (
              <>
                <b className="font-semibold text-foreground">
                  {cantidad(respondieron, "persona", "personas")} {plural(respondieron, "ya respondió", "ya respondieron")}.
                </b>{" "}
                Se borra para todos.
              </>
            ) : (
              "Nadie ha respondido todavía. Se borra y el link deja de funcionar."
            )}
          </DialogDescription>
        </DialogHeader>
        <label className="my-3 flex cursor-pointer items-center gap-2.5 text-sm">
          <input type="checkbox" checked={entiendo} className="size-5 shrink-0 accent-primary" onChange={(e) => setEntiendo(e.target.checked)} />
          <span>Entiendo que se borra para siempre.</span>
        </label>
        <div className="flex gap-2">
          <Button type="button" variant="outline" className={cn(BOTON.secundario, "flex-1")} onClick={() => cambiarAbierto(false)}>
            Volver
          </Button>
          <Button
            type="button"
            variant="outline"
            className={cn(BOTON.secundario, "flex-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive")}
            disabled={!entiendo || eliminando}
            onClick={eliminar}
          >
            {eliminando ? "Eliminando…" : "Eliminar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
