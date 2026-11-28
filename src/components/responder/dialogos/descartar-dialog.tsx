"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BOTON } from "@/lib/utilidades/botones";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; onSalir: () => void };

/** Al cancelar la edición con cambios sin guardar: seguir editando (lo seguro, arriba) o salir sin guardar. */
export function DescartarDialog({ open, onOpenChange, onSalir }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-3rem)] rounded-3xl p-6 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold tracking-tight">Tienes cambios sin guardar</DialogTitle>
          <DialogDescription>Si sales ahora, se pierden.</DialogDescription>
        </DialogHeader>
        <div className="mt-2 flex flex-col gap-2">
          <Button className={`${BOTON.principal} w-full`} onClick={() => onOpenChange(false)}>
            Seguir editando
          </Button>
          <Button
            variant="outline"
            className={`${BOTON.secundario} w-full text-destructive hover:text-destructive`}
            onClick={() => {
              onSalir();
              onOpenChange(false);
            }}
          >
            Salir sin guardar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
