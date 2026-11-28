"use client";

import { Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BOTON } from "@/lib/utilidades/botones";
import { copiarConAviso } from "@/lib/utilidades/portapapeles";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; resumen: string };

/** El texto del resumen para mandar al grupo, con el botón para copiarlo. */
export function ResumenTextoDialog({ open, onOpenChange, resumen }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-3rem)] max-w-[calc(100%-3rem)] overflow-y-auto rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-extrabold tracking-tight">Resumen para el grupo</DialogTitle>
        </DialogHeader>
        <pre className="rounded-2xl bg-accent p-4 font-sans text-xs/relaxed break-words whitespace-pre-wrap">{resumen}</pre>
        <Button type="button" className={`${BOTON.principal} w-full gap-2`} onClick={() => copiarConAviso(resumen, { exito: "Resumen copiado" })}>
          <Copy />
          Copiar resumen
        </Button>
      </DialogContent>
    </Dialog>
  );
}
