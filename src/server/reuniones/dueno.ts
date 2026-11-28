import "server-only";
import { timingSafeEqual } from "node:crypto";
import { db } from "../comun/db";
import { ErrorApi } from "../comun/errores";
import { SLUG_VALIDO, mismoNombre, nombreDelOrganizador } from "./filas";

/** Lo mínimo de una reunión para saber quién la creó y si sigue abierta. */
export type FilaDueno = { id: string; status: "open" | "closed"; owner_id: string | null; owner_token: string };

export const COLUMNAS_DUENO = "id, status, owner_id, owner_token";

/**
 * Carga la reunión y comprueba que quien pide es su creador: por su cuenta, por la llave que se guardó al crearla o por el
 * nombre de quien organizaba (como al editar una respuesta, basta con escribir el mismo nombre). Sirve para cerrar, reabrir,
 * editar y eliminar la reunión. `columnas` permite pedir más datos de la reunión además de los que hacen falta para comprobar.
 */
export async function reunionDelDueno<T extends FilaDueno = FilaDueno>(
  slug: string,
  tokenDueno: string | undefined,
  userId: string | null,
  nombre?: string,
  columnas: string = COLUMNAS_DUENO,
): Promise<T> {
  const { data, error } = SLUG_VALIDO.test(slug)
    ? await db().from("events").select(columnas).eq("slug", slug).maybeSingle()
    : { data: null, error: null };
  if (error) throw error;
  if (!data) throw new ErrorApi(404, "No encontramos esa reunión.");
  const e = data as unknown as T;
  const porCuenta = userId !== null && e.owner_id === userId;
  const a = Buffer.from(tokenDueno ?? "");
  const b = Buffer.from(e.owner_token);
  const porLlave = a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
  const porNombre = !porCuenta && !porLlave && mismoNombre(nombre, await nombreDelOrganizador(e.id));
  if (!porCuenta && !porLlave && !porNombre) throw new ErrorApi(403, "Solo quien creó la reunión puede hacerlo.");
  return e;
}
