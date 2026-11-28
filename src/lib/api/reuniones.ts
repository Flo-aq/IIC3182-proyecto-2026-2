import type { Reunion } from "../reunion";
import { leerLlave } from "../cuenta/dueno";
import { pedir } from "./index";

/** Lo que identifica a quien organiza: la llave de este navegador y el nombre con que entró (con cuenta no hace falta). */
type Credenciales = { nombre?: string };

const credenciales = (slug: string, { nombre }: Credenciales) => ({ tokenDueno: leerLlave(slug), nombre });

/** Edita la reunión (solo si nadie respondió). Falla con un 409 si ya hay respuestas o el horario ya se concretó. */
export function editarReunion(slug: string, reunion: Reunion, cred: Credenciales = {}): Promise<void> {
  return pedir<void>(`/api/events/${slug}`, {
    method: "PUT",
    body: JSON.stringify({ ...reunion, ...credenciales(slug, cred) }),
    porDefecto: "No pudimos guardar los cambios.",
  });
}

/** Elimina la reunión para siempre. */
export function eliminarReunion(slug: string, cred: Credenciales = {}): Promise<void> {
  return pedir<void>(`/api/events/${slug}`, {
    method: "DELETE",
    body: JSON.stringify(credenciales(slug, cred)),
    porDefecto: "No pudimos eliminar la reunión.",
  });
}
