"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Campo } from "@/components/comunes/campo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { editarReunion } from "@/lib/api/reuniones";
import { ErrorHttp } from "@/lib/api";
import { type Reunion, mananaDe, problemas } from "@/lib/reunion";
import { BOTON } from "@/lib/utilidades/botones";
import { CAMPO_TEXTO } from "@/lib/utilidades/estilos";
import { cn } from "@/lib/utils";
import { avisar } from "../crear-reunion/avisos-crear";
import { filasDeCrear } from "../crear-reunion/filas-crear";
import { FilasAcordeon, useFilasConfiguracion } from "../formularios/filas-configuracion";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  /** La reunión como está ahora: el formulario parte con estos datos. */
  reunion: Reunion;
  /** El nombre con que quien organiza entró a la reunión: con él (sin cuenta) se puede editar desde cualquier dispositivo. */
  nombre?: string;
};

/** El formulario de crear reunión, con los datos de la reunión, para cambiarlos mientras nadie haya respondido. */
function Formulario({ slug, reunion, nombre, onCerrar }: Omit<Props, "open" | "onOpenChange"> & { onCerrar: () => void }) {
  const router = useRouter();
  const [r, setR] = useState<Reunion>(reunion);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [intento, setIntento] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const contador = useRef(0);
  const manana = useMemo(() => mananaDe(new Date()), []);

  const nuevoId = () => `e${++contador.current}`;
  const cambiar = (parcial: Partial<Reunion>) => setR((prev) => ({ ...prev, ...parcial }));

  // Después del primer intento de guardar, los campos con problemas quedan marcados hasta que se corrijan.
  const pendientes = intento ? problemas(r) : [];
  const camposMalos = new Set<string>(pendientes.map((p) => p.campo));
  const reglasMalas = new Set(pendientes.flatMap((p) => (p.regla ? [p.regla] : [])));

  const filasConfig = useFilasConfiguracion({ r, cambiar, nuevoId, reglasMalas });
  const filas = filasDeCrear({ r, cambiar, manana, filasConfig, conCuenta: false, etiquetas: [], onEtiquetas: () => {}, tagsDeLaCuenta: [] });

  const guardar = async () => {
    if (guardando) return;
    const faltan = problemas(r);
    if (faltan.length) {
      setIntento(true);
      avisar(faltan);
      const primero = faltan[0].campo;
      if (primero !== "nombre") setAbierto(primero);
      return;
    }
    setGuardando(true);
    try {
      await editarReunion(slug, r, { nombre });
      toast.success("Cambios guardados");
      onCerrar();
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
      // Si ya hay respuestas o se concretó el horario, la pantalla se actualiza y el botón Editar queda bloqueado.
      if (e instanceof ErrorHttp && e.estado === 409) {
        onCerrar();
        router.refresh();
      }
      setGuardando(false);
    }
  };

  return (
    <>
      <DialogHeader className="shrink-0 px-5 pt-5 pb-3">
        <DialogTitle className="font-heading text-xl font-extrabold tracking-tight">Editar reunión</DialogTitle>
        <DialogDescription>Puedes cambiar todo mientras nadie haya respondido.</DialogDescription>
      </DialogHeader>
      <div className="scroll-grueso flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pb-3">
        <Campo id="editar-nombre" etiqueta="Nombre de la reunión" obligatorio errorAlLado error={camposMalos.has("nombre") ? "Escribe un nombre" : undefined}>
          {(campo) => (
            <Input
              {...campo}
              value={r.titulo}
              maxLength={80}
              autoComplete="off"
              placeholder="Ej: Reunión de equipo IHC"
              className={CAMPO_TEXTO}
              onChange={(e) => cambiar({ titulo: e.target.value })}
            />
          )}
        </Campo>
        <FilasAcordeon filas={filas} abierto={abierto} onAbierto={setAbierto} malos={camposMalos} />
      </div>
      <div className="flex shrink-0 gap-2 border-t px-5 py-4">
        <Button type="button" variant="outline" className={cn(BOTON.secundario, "flex-1")} onClick={onCerrar}>
          Cancelar
        </Button>
        <Button type="button" className={cn(BOTON.principal, "flex-[1.3]")} disabled={guardando} onClick={guardar}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </>
  );
}

export function EditarReunionDialog({ open, onOpenChange, slug, reunion, nombre }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(46rem,calc(100dvh-2rem))] max-w-[calc(100%-2rem)] flex-col gap-0 rounded-3xl p-0 sm:max-w-lg">
        {/* Solo se monta abierto: así el formulario parte siempre con los datos actuales de la reunión. */}
        {open && <Formulario slug={slug} reunion={reunion} nombre={nombre} onCerrar={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
