import { usuarioActual } from "@/lib/supabase/servidor";
import { leerJson, respuestaDeError } from "@/server/comun/errores";
import { limitar } from "@/server/comun/limite";
import { editarReunion, eliminarReunion, leerReunion, paraElNavegador } from "@/server/reuniones";

/** La reunión con las respuestas de todos. */
export async function GET(_req: Request, ctx: RouteContext<"/api/events/[slug]">) {
  try {
    const { slug } = await ctx.params;
    const datos = await leerReunion(slug);
    if (!datos) return Response.json({ error: "No encontramos esa reunión." }, { status: 404 });
    return Response.json(paraElNavegador(datos), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return respuestaDeError(e);
  }
}

/** Edita la reunión. Solo su creador (cuenta, llave o nombre) y solo si nadie respondió ni se concretó el horario. */
export async function PUT(req: Request, ctx: RouteContext<"/api/events/[slug]">) {
  try {
    const { slug } = await ctx.params;
    await limitar(req, "editar", 60, 3600);
    const usuario = await usuarioActual();
    await editarReunion(slug, await leerJson(req), usuario?.id ?? null);
    return Response.json({ ok: true });
  } catch (e) {
    return respuestaDeError(e);
  }
}

/** Elimina la reunión con todo lo que tiene. Solo su creador (cuenta, llave o nombre); el cuerpo lleva sus credenciales. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/events/[slug]">) {
  try {
    const { slug } = await ctx.params;
    await limitar(req, "eliminar", 60, 3600);
    const usuario = await usuarioActual();
    await eliminarReunion(slug, await leerJson(req), usuario?.id ?? null);
    return Response.json({ ok: true });
  } catch (e) {
    return respuestaDeError(e);
  }
}
