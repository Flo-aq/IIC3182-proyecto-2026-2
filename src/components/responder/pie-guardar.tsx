"use client";

import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BOTON } from "@/lib/utilidades/botones";
import { cantidad } from "@/lib/utilidades/plural";

type Props = {
  /** Con cuenta no se pasa por la pantalla de acceso, así que aquí se declara si eres integrante clave (solo la primera vez). */
  pideClave: boolean;
  clave: boolean;
  onClave: (clave: boolean) => void;
  marcados: number;
  bloqueMin: number;
  textoHoras: string;
  /** Todavía no se guardó nada. */
  sinGuardar: boolean;
  sinCambios: boolean;
  /** Cuántos bloques cambiaron respecto de lo guardado. */
  cambios: number;
  /** Hay una respuesta guardada y no se está editando: Mi horario se ve en solo lectura. */
  solectura: boolean;
  guardando: boolean;
  onGuardar: () => void;
  onEditar: () => void;
  /** Salir de la edición ("Dejar de editar" si no hay cambios, "Cancelar" si los hay). */
  onSalir: () => void;
  onBorrar: () => void;
};

/**
 * Lo que va bajo la grilla de Mi horario: cuánto marcaste y los botones. Sin respuesta guardada, "Guardar mis horarios";
 * con una guardada, "Editar mi respuesta" (solo lectura) y, al editar, "Cancelar" o "Dejar de editar" junto a "Guardar cambios".
 */
export function PieGuardar({ pideClave, clave, onClave, marcados, bloqueMin, textoHoras, sinGuardar, sinCambios, cambios, solectura, guardando, onGuardar, onEditar, onSalir, onBorrar }: Props) {
  const bloques = cantidad(marcados, "bloque", "bloques");
  const linea = solectura
    ? `${bloques} guardados · ${textoHoras}`
    : sinGuardar
      ? `${bloques} de ${bloqueMin} min · ${textoHoras}`
      : `${bloques} · ${sinCambios ? "sin cambios" : `${cantidad(cambios, "cambio", "cambios")} sin guardar`}`;
  return (
    <>
      {pideClave && (
        <label className="mb-2 flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm">
          <input type="checkbox" checked={clave} className="size-5 shrink-0 accent-primary" onChange={(e) => onClave(e.target.checked)} />
          <span>
            <b className="font-semibold">Soy integrante clave</b>
            <span className="block text-xs text-muted-foreground">Solo si la reunión depende de ti.</span>
          </span>
        </label>
      )}
      <div className="mb-1.5 text-center text-xs text-muted-foreground">
        <p>{linea}</p>
        {/* La segunda línea se reserva siempre (también sin nada que borrar) para que los botones no se muevan. */}
        {!solectura && (
          <div className="flex min-h-6 items-center justify-center">
            {marcados > 0 && (
              <button type="button" className="inline-flex min-h-6 items-center px-2 text-xs font-bold whitespace-nowrap text-primary underline underline-offset-2 hover:opacity-80" onClick={onBorrar}>
                Borrar selección
              </button>
            )}
          </div>
        )}
      </div>
      {solectura ? (
        <Button className={`${BOTON.principal} w-full`} onClick={onEditar}>
          <Pencil />
          Editar mi respuesta
        </Button>
      ) : sinGuardar ? (
        <Button className={`${BOTON.principal} w-full`} disabled={marcados === 0 || guardando} onClick={onGuardar}>
          {guardando ? "Guardando…" : "Guardar mis horarios"}
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button variant="outline" className={`${BOTON.secundario} flex-1`} onClick={onSalir}>
            {sinCambios ? "Dejar de editar" : "Cancelar"}
          </Button>
          <Button className={`${BOTON.principal} flex-[1.3]`} disabled={sinCambios || guardando} onClick={onGuardar}>
            {guardando ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      )}
    </>
  );
}
