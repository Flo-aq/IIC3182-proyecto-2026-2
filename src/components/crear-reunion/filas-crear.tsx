import type { ReactNode } from "react";

import { Textarea } from "@/components/ui/textarea";
import { type Reunion, podarBloqueos, textoCantidadDias, zonaCorta } from "@/lib/reunion";
import { MAX_DESCRIPCION } from "@/lib/reunion/limites";
import { DiasEditor } from "../formularios/dias-editor";
import { Etiquetas } from "../formularios/etiquetas";
import { ZonaHoraria } from "../formularios/zona-horaria";

/** `explicacion` es la línea breve que se ve arriba cuando la fila está abierta. */
type Fila = { id: string; etiqueta: string; obligatorio: boolean; resumen: string; explicacion?: string; contenido: ReactNode };

type Opciones = {
  r: Reunion;
  cambiar: (parcial: Partial<Reunion>) => void;
  /** Mañana, para el calendario de días; es null mientras no se lee la fecha del navegador. */
  manana: Date | null;
  /** Las filas que comparte con editar una plantilla: horario, bloque, bloqueos e integrantes clave. */
  filasConfig: Fila[];
  conCuenta: boolean;
  etiquetas: string[];
  onEtiquetas: (etiquetas: string[]) => void;
  tagsDeLaCuenta: string[];
};

/** Las filas plegables de crear una reunión, en orden: días, la configuración compartida, zona horaria, descripción y tags (solo con cuenta). */
export function filasDeCrear({ r, cambiar, manana, filasConfig, conCuenta, etiquetas, onEtiquetas, tagsDeLaCuenta }: Opciones): Fila[] {
  const descripcion = r.descripcion ?? "";
  return [
    {
      id: "dias",
      etiqueta: "Días",
      obligatorio: true,
      resumen: textoCantidadDias(r.dias.length),
      explicacion: "Los días en que tu grupo puede marcar su disponibilidad.",
      contenido: manana ? (
        <DiasEditor
          dias={r.dias}
          manana={manana}
          onChange={(dias) => cambiar({ dias, bloqueos: podarBloqueos(r.bloqueos, dias) })}
        />
      ) : null,
    },
    ...filasConfig,
    {
      id: "zona",
      etiqueta: "Zona horaria",
      obligatorio: false,
      resumen: zonaCorta(r.zona),
      explicacion: "Cada persona verá los horarios en su zona.",
      contenido: <ZonaHoraria value={r.zona} onChange={(zona) => cambiar({ zona })} />,
    },
    {
      id: "descripcion",
      etiqueta: "Descripción",
      obligatorio: false,
      resumen: descripcion.trim() || "Opcional",
      explicacion: "La verá quien responda.",
      // Alto fijo de 3 líneas: si el texto es más largo, se desplaza dentro del cuadro y la fila no cambia de tamaño.
      contenido: (
        <div className="flex flex-col gap-1.5">
          <Textarea
            id="descripcion"
            aria-label="Descripción de la reunión"
            value={descripcion}
            maxLength={MAX_DESCRIPCION}
            placeholder="Ej: Cerramos la Entrega 3: revisar hallazgos y repartir tareas."
            className="field-sizing-fixed h-[5.75rem] min-h-0 resize-none overflow-y-auto rounded-2xl border-[1.5px] px-3.5 md:h-[4.9rem]"
            onChange={(e) => cambiar({ descripcion: e.target.value })}
          />
          <p className="text-right text-xs text-muted-foreground" aria-live="polite">
            {descripcion.length} / {MAX_DESCRIPCION}
          </p>
        </div>
      ),
    },
    // Los tags son de la cuenta: sin cuenta no se ofrecen.
    ...(conCuenta
      ? [
          {
            id: "etiquetas",
            etiqueta: "Tags",
            obligatorio: false,
            resumen: etiquetas.length ? etiquetas.join(", ") : "Ninguno",
            explicacion: "Solo tú los ves; sirven para encontrar tus reuniones en tu perfil.",
            contenido: <Etiquetas elegidos={etiquetas} onChange={onEtiquetas} deLaCuenta={tagsDeLaCuenta} />,
          },
        ]
      : []),
  ];
}
