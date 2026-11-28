import "server-only";
import { type Reunion, problemas } from "@/lib/reunion";
import { db } from "../comun/db";
import { ErrorApi } from "../comun/errores";
import { reunionDelDueno } from "./dueno";
import { esquemaEdicion, esquemaEliminar } from "./esquemas";

const YA_CONCRETADA = "Esta reunión ya tiene su horario concretado: no se puede editar.";
const YA_RESPONDIERON = "Ya hay respuestas, por eso no se puede editar la reunión.";

/**
 * Edita todos los datos de la reunión, pero solo mientras nadie haya respondido: cambiar los días, el horario o el bloque dejaría
 * respuestas que ya no calzan. La comprobación y el cambio van juntos en la función `update_event` de la base, que bloquea la
 * reunión mientras tanto, así no se cuela una respuesta entre una cosa y la otra.
 */
export async function editarReunion(slug: string, entrada: unknown, userId: string | null): Promise<void> {
  const parsed = esquemaEdicion.safeParse(entrada);
  if (!parsed.success) throw new ErrorApi(400, "Los datos de la reunión no son válidos.");
  const { tokenDueno, nombre, ...datos } = parsed.data;
  const r: Reunion = datos;
  // Las mismas reglas que valida la pantalla antes de enviar.
  if (problemas(r).length) throw new ErrorApi(400, "Los datos de la reunión no son válidos.");

  const e = await reunionDelDueno(slug, tokenDueno, userId, nombre);
  if (e.status === "closed") throw new ErrorApi(409, YA_CONCRETADA);

  const { data, error } = await db().rpc("update_event", {
    p_event: e.id,
    p_title: r.titulo.trim(),
    p_description: r.descripcion?.trim() ?? "",
    p_timezone: r.zona,
    p_days: [...new Set(r.dias)].sort(),
    p_start: r.desde,
    p_end: r.hasta,
    p_slot: r.bloqueMin,
    p_max_key: r.claves,
    p_blocked: r.bloqueos.map((b) => ({ days: [...new Set(b.dias)].sort(), start: b.desde, end: b.hasta })),
  });
  if (error) {
    // Si todavía no se corrió la migración que crea la función, se avisa sin tirar el resto de la app.
    if (error.code === "PGRST202") throw new ErrorApi(503, "Editar la reunión todavía no está disponible.");
    throw error;
  }
  if (data === "has_responses") throw new ErrorApi(409, YA_RESPONDIERON);
  if (data === "closed") throw new ErrorApi(409, YA_CONCRETADA);
  if (data === "not_found") throw new ErrorApi(404, "No encontramos esa reunión.");
}

/** Elimina la reunión para siempre, con sus respuestas, bloqueos, tags y avisos (la base los borra en cascada). */
export async function eliminarReunion(slug: string, entrada: unknown, userId: string | null): Promise<void> {
  const parsed = esquemaEliminar.safeParse(entrada);
  if (!parsed.success) throw new ErrorApi(400, "La petición no se entendió.");
  const e = await reunionDelDueno(slug, parsed.data.tokenDueno, userId, parsed.data.nombre);
  const { error } = await db().from("events").delete().eq("id", e.id);
  if (error) throw error;
}
