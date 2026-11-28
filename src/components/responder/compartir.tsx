"use client";

import { cantidad, plural } from "@/lib/utilidades/plural";
import { Bell, BellOff, CalendarCheck, Copy, Eye, Link2, Pencil, Trash2, TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { avisoPendiente, borrarAvisoLocal, guardarAvisoLocal, leerAvisoLocal, pedirAviso, quitarAviso } from "@/lib/api/avisos";
import { BOTON } from "@/lib/utilidades/botones";
import { copiarConAviso } from "@/lib/utilidades/portapapeles";
import type { Reunion } from "@/lib/reunion";
import { type PersonaSet, textoResumen } from "@/lib/reunion/respuestas";
import { quitarReciente } from "@/lib/cuenta/recientes";
import { cn } from "@/lib/utils";
import { CerrarDialog } from "../compartidos/cerrar-dialog";
import { Confirmada } from "../compartidos/confirmada";
import { EditarReunionDialog } from "../compartidos/editar-reunion-dialog";
import { EliminarDialog } from "../compartidos/eliminar-dialog";
import { type Aviso, NotificarDialog, textoAviso } from "../compartidos/notificar-dialog";
import { PuntoClave } from "./grilla/punto-clave";
import { ResumenTextoDialog } from "./dialogos/resumen-texto-dialog";

/** Alto de dos filas de burbujas: 2 × 1.875rem + el espacio entre ellas (0.375rem), en píxeles. */
const DOS_LINEAS_PX = 66;

const copiar = (texto: string, aviso: string) => copiarConAviso(texto, { exito: aviso });

type Props = {
  slug: string;
  reunion: Reunion;
  personas: PersonaSet[];
  enlace: string;
  /** El bloque elegido si el horario ya se concretó. */
  cerrada: string | null;
  /** Quien creó la reunión (con cuenta, con su llave o con el nombre de organizador) puede concretar el horario, editarla y eliminarla desde aquí. */
  esDueno: boolean;
  /** El nombre con que se entró a la reunión (se manda al concretar, editar o eliminar, por si es el del organizador). */
  nombre?: string;
};

/** El título de cada grupo de botones de Compartir. */
function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h3 className="text-[0.6875rem] font-bold tracking-wider text-muted-foreground uppercase">{titulo}</h3>
      {children}
    </section>
  );
}

/**
 * Compartir, en tres grupos: compartir (link, resumen y quién respondió), seguimiento (avisos) y, para quien creó la reunión,
 * gestionar (concretar el horario, editar y eliminar).
 */
export function Compartir({ slug, reunion: r, personas, enlace, cerrada, esDueno, nombre }: Props) {
  const [verResumen, setVerResumen] = useState(false);
  const [verAviso, setVerAviso] = useState(false);
  const [verCierre, setVerCierre] = useState(false);
  const [verEditar, setVerEditar] = useState(false);
  const [verEliminar, setVerEliminar] = useState(false);
  /** Editar bloqueado (ya hay respuestas): el motivo aparece al tocar, enfocar o pasar el mouse por el botón. */
  const [explicarBloqueo, setExplicarBloqueo] = useState(false);
  const idBloqueo = useId();
  /** El aviso por correo pendiente de esta persona: con `token` si lo pidió sin cuenta (con cuenta se quita con la sesión). */
  const [pedido, setPedido] = useState<{ aviso: Aviso; id: string; token?: string } | null>(null);
  const aviso = pedido?.aviso ?? null;
  /** La lista de quién respondió muestra a lo más dos líneas; con "Ver más" se ve el resto. */
  const [abierta, setAbierta] = useState(false);
  const [hayMas, setHayMas] = useState(false);
  const lista = useRef<HTMLUListElement>(null);
  const idLista = useId();

  useEffect(() => {
    const el = lista.current;
    if (!el) return;
    const medir = () => setHayMas(el.scrollHeight > DOS_LINEAS_PX + 1);
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [personas.length]);
  // Al abrir, se busca si ya había pedido un aviso: el de su cuenta, o el que pidió sin cuenta desde este navegador.
  useEffect(() => {
    if (cerrada) return;
    let vigente = true;
    const local = leerAvisoLocal(slug);
    avisoPendiente(slug, local ? { id: local.id, token: local.token } : undefined)
      .then((p) => {
        if (!vigente) return;
        if (p) setPedido({ aviso: p.aviso, id: p.id, token: local?.id === p.id ? local.token : undefined });
        else if (local) borrarAvisoLocal(slug); // ya se envió o se quitó
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [slug, cerrada]);

  const quitarMiAviso = async () => {
    if (!pedido) return;
    try {
      await quitarAviso(pedido.id, pedido.token);
      borrarAvisoLocal(slug);
      setPedido(null);
      toast.success("Aviso quitado");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const claves = personas.filter((p) => p.clave);
  const resumen = textoResumen(r, personas, enlace);
  /** Solo se puede editar mientras nadie haya respondido y el horario no se haya concretado. */
  const hayRespuestas = personas.length > 0;

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto pb-3">
      {cerrada && <Confirmada compacta slug={slug} reunion={r} bloque={cerrada} enlace={enlace} />}

      <Grupo titulo="Compartir">
        <div className="flex gap-2">
          <Button type="button" className="h-12 min-w-0 flex-1 gap-1.5 rounded-full px-3 text-[0.9375rem] font-extrabold" onClick={() => copiar(enlace, "Link copiado")}>
            <Link2 />
            Copiar link
          </Button>
          {/* Un solo control con dos zonas: Resumen copia el texto y el ojo lo muestra en un popup. */}
          <div className="flex h-12 min-w-0 flex-1 overflow-hidden rounded-full border bg-background">
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 text-[0.9375rem] font-bold hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              onClick={() => copiar(resumen, "Resumen copiado")}
            >
              <Copy className="size-4 shrink-0" />
              Resumen
            </button>
            <button
              type="button"
              aria-label="Ver el texto del resumen"
              aria-haspopup="dialog"
              className="grid w-11 shrink-0 place-items-center border-l hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              onClick={() => setVerResumen(true)}
            >
              <Eye className="size-4" />
            </button>
          </div>
        </div>

        <section className="rounded-2xl border p-3" aria-label="Quién respondió">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-[0.95rem] font-bold">Respuestas</h2>
            <span className="text-[0.8125rem] text-muted-foreground">{cantidad(personas.length, "persona", "personas")}</span>
          </div>
          <ul ref={lista} id={idLista} className={`flex flex-wrap gap-1.5 ${abierta ? "" : "max-h-[4.125rem] overflow-hidden"}`}>
            {personas.map((p) => (
              <li
                key={p.nombre + (p.yo ? "-yo" : "")}
                // Los integrantes clave van en amarillo; quien responde (tú) lleva un borde violeta.
                className={`flex h-[1.875rem] max-w-full items-center rounded-full px-2.5 text-[0.8125rem] font-semibold ${p.clave ? "bg-lime" : "bg-accent"} ${p.yo ? "ring-2 ring-primary" : ""}`}
              >
                <span className="truncate">{p.nombre}</span>
              </li>
            ))}
          </ul>
          {hayMas && (
            <Button type="button" variant="ghost" className={`${BOTON.texto} mt-1`} aria-expanded={abierta} aria-controls={idLista} onClick={() => setAbierta((a) => !a)}>
              {abierta ? "Ver menos" : "Ver más"}
            </Button>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            {r.claves > 0 && <PuntoClave />}
            {r.claves
              ? `${claves.length} de ${r.claves} integrantes clave ${plural(claves.length, "ha respondido", "han respondido")}.`
              : "Esta reunión no tiene integrantes clave."}
          </p>
        </section>
      </Grupo>

      {/* Con el horario concretado ya no se esperan respuestas: no tiene sentido pedir un aviso. */}
      {!cerrada && (
        <Grupo titulo="Seguimiento">
          {aviso ? (
            // Un aviso no se edita: se quita y se pide uno nuevo.
            <>
              <Button
                type="button"
                variant="outline"
                className={cn(BOTON.secundario, "border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive")}
                onClick={quitarMiAviso}
              >
                <BellOff />
                Quitar mi aviso
              </Button>
              <p role="status" className="px-2 text-xs text-muted-foreground">
                Te avisaremos {textoAviso(aviso)} a {aviso.correo}. Para cambiarlo, quítalo y pide uno nuevo.
              </p>
            </>
          ) : (
            <Button type="button" variant="outline" className={BOTON.secundario} aria-haspopup="dialog" onClick={() => setVerAviso(true)}>
              <Bell />
              Notificarme
            </Button>
          )}
        </Grupo>
      )}

      {esDueno && (
        <Grupo titulo="Gestionar">
          {!cerrada && (
            <Button type="button" variant="outline" className={cn(BOTON.secundario, "border-transparent bg-lime text-foreground hover:bg-lime/80")} aria-haspopup="dialog" onClick={() => setVerCierre(true)}>
              <CalendarCheck />
              Concretar horario
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            {!cerrada &&
              (hayRespuestas ? (
                // Bloqueado pero tocable: no se apaga del todo, para poder explicar por qué no se puede.
                <Button
                  type="button"
                  variant="outline"
                  aria-disabled="true"
                  aria-describedby={idBloqueo}
                  className={cn(BOTON.secundario, "cursor-not-allowed text-muted-foreground opacity-60 hover:bg-background hover:text-muted-foreground")}
                  onClick={() => setExplicarBloqueo(true)}
                  onPointerEnter={(ev) => ev.pointerType === "mouse" && setExplicarBloqueo(true)}
                  onPointerLeave={(ev) => ev.pointerType === "mouse" && setExplicarBloqueo(false)}
                  onFocus={() => setExplicarBloqueo(true)}
                  onBlur={() => setExplicarBloqueo(false)}
                >
                  <Pencil />
                  Editar
                </Button>
              ) : (
                <Button type="button" variant="outline" className={BOTON.secundario} aria-haspopup="dialog" onClick={() => setVerEditar(true)}>
                  <Pencil />
                  Editar
                </Button>
              ))}
            <Button
              type="button"
              variant="outline"
              className={cn(BOTON.secundario, "border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive", cerrada && "col-span-2")}
              aria-haspopup="dialog"
              onClick={() => setVerEliminar(true)}
            >
              <Trash2 />
              Eliminar
            </Button>
          </div>
          {/* El lugar del motivo está siempre reservado: así nada se mueve cuando aparece. */}
          {!cerrada && hayRespuestas && (
            <div className="min-h-9 text-sm font-semibold text-destructive">
              <span id={idBloqueo} className="sr-only">
                Ya hay respuestas: no se puede editar la reunión.
              </span>
              {explicarBloqueo && (
                <p role="status" className="flex items-start gap-1.5">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>Ya hay respuestas: no se puede editar.</span>
                </p>
              )}
            </div>
          )}
        </Grupo>
      )}

      <ResumenTextoDialog open={verResumen} onOpenChange={setVerResumen} resumen={resumen} />
      {esDueno && <CerrarDialog open={verCierre} onOpenChange={setVerCierre} slug={slug} reunion={r} personas={personas} nombre={nombre} />}
      {esDueno && !cerrada && (verEditar || !hayRespuestas) && <EditarReunionDialog open={verEditar} onOpenChange={setVerEditar} slug={slug} reunion={r} nombre={nombre} />}
      {esDueno && <EliminarDialog open={verEliminar} onOpenChange={setVerEliminar} slug={slug} respondieron={personas.length} nombre={nombre} onEliminada={() => quitarReciente(slug)} />}
      <NotificarDialog
        open={verAviso}
        onOpenChange={setVerAviso}
        respondieron={personas.length}
        inicial={null}
        zona={r.zona}
        onGuardar={async (a) => {
          const c = await pedirAviso(slug, a);
          guardarAvisoLocal(slug, { aviso: a, id: c.id, token: c.tokenCancelar });
          setPedido({ aviso: a, id: c.id, token: c.tokenCancelar });
          toast.success("Aviso activado", { description: `Te avisaremos ${textoAviso(a)} a ${a.correo}.` });
        }}
      />
    </div>
  );
}
