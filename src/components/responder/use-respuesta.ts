"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { pedir } from "@/lib/api";
import { useTieneLlave } from "@/lib/cuenta/dueno";
import { MAX_NOMBRE } from "@/lib/reunion/limites";
import { type PersonaSet, type ReunionConRespuestas, conjuntos } from "@/lib/reunion/respuestas";
import { useSesion } from "@/lib/cuenta/sesion";
import { agregarReciente } from "@/lib/cuenta/recientes";
import { cantidad } from "@/lib/utilidades/plural";
import { avisarGuardado } from "./dialogos/aviso-guardado";

/** El nombre de la cuenta como se usa al responder: sin espacios de más y con el largo permitido. */
const nombreDeCuenta = (n: string): string => n.replace(/\s+/g, " ").trim().slice(0, MAX_NOMBRE);

/**
 * Con cuenta no se pide el nombre: si el servidor ya sabe que hay una (`cuentaNombre`), Mi horario parte lista desde la primera
 * pantalla, con la respuesta que ya había con ese nombre, si la había. Lo mismo vale para quien creó la reunión sin cuenta en
 * este navegador (`nombreGuardado`, el nombre que escribió al crearla). Así no se ve un instante la pantalla de acceso.
 */
function entradaInicial(datos: ReunionConRespuestas, cuentaNombre: string | null, nombreGuardado: string | null) {
  const entrante = cuentaNombre ?? nombreGuardado;
  if (entrante === null || datos.cerrada) return null;
  const nombre = nombreDeCuenta(entrante);
  const previa = datos.personas.find((p) => p.nombre.trim().toLowerCase() === nombre.toLowerCase());
  return { nombre: previa?.nombre ?? nombre, retomada: previa?.nombre ?? null, disp: previa?.disp ?? null };
}

/** Las respuestas de los demás llegan solas: se actualizan al volver a la pestaña y cada 10 segundos. */
export function useRefrescoAutomatico() {
  const router = useRouter();
  useEffect(() => {
    const actualizar = () => document.visibilityState === "visible" && router.refresh();
    const cada = setInterval(actualizar, 10_000);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearInterval(cada);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [router]);
}

/** Quién eres, qué marcaste y cómo se guarda: todo lo de la respuesta propia en la pantalla de responder. */
export function useRespuesta(datos: ReunionConRespuestas, esDuenoCuenta: boolean, cuentaNombre: string | null, nombreGuardado: string | null) {
  const { slug, cerrada } = datos;
  // Cierra la reunión quien la creó: con su cuenta, desde el navegador donde la creó (guardó una llave) o entrando con el
  // nombre que puso como organizador (se calcula cuando ya se sabe con qué nombre se entró).
  const tieneLlave = useTieneLlave(slug);
  const [entrada] = useState(() => entradaInicial(datos, cuentaNombre, nombreGuardado));
  const [mias, setMias] = useState<Set<string>>(() => new Set(entrada?.disp ?? []));
  const [guardadas, setGuardadas] = useState<string[] | null>(entrada?.disp ?? null);
  const [nombre, setNombre] = useState(entrada?.nombre ?? "");
  /** Casilla "Soy integrante clave" de quien responde por primera vez. */
  const [clave, setClave] = useState(false);
  /** Ya dijiste quién eres: se muestra la grilla en vez de la pantalla de acceso. */
  const [listo, setListo] = useState(entrada !== null);
  /** Nombre de la respuesta que ya existía y se está editando (escribir el mismo nombre equivale a entrar). */
  const [retomada, setRetomada] = useState<string | null>(entrada?.retomada ?? null);
  const entroComoOrganizador = listo && Boolean(datos.organizador) && nombre.trim().toLowerCase() === datos.organizador?.trim().toLowerCase();
  const esDueno = esDuenoCuenta || tieneLlave || entroComoOrganizador;
  /** Con una respuesta guardada, Mi horario se ve en "Solo lectura" hasta que se aprieta "Editar mi respuesta". */
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  /** Si lo que acabas de guardar quedó como integrante clave (hasta que llegue la lista actualizada del servidor). */
  const [claveGuardada, setClaveGuardada] = useState(false);
  const router = useRouter();
  const { conCuenta, nombre: nombreCuenta } = useSesion();
  /** Para entrar con el nombre de la cuenta una sola vez (si después se pulsa "Cambiar", no se vuelve a entrar sola). */
  const entroSola = useRef(entrada !== null);
  const hayCuenta = cuentaNombre !== null || conCuenta;
  /** La casilla "Soy integrante clave" va en el pie cuando no se pasó por la pantalla de acceso (cuenta o nombre guardado). */
  const [entroSinAcceso, setEntroSinAcceso] = useState(entrada !== null);
  const claveEnElPie = hayCuenta || entroSinAcceso;

  const buscado = nombre.trim().toLowerCase();
  const existente = buscado ? datos.personas.find((p) => p.nombre.trim().toLowerCase() === buscado) : undefined;

  // Si edito una respuesta que ya existía, esa persona soy yo: no se cuenta dos veces ni ocupa un lugar clave extra.
  const otros = useMemo(
    () => datos.personas.filter((p) => p.nombre.trim().toLowerCase() !== retomada?.toLowerCase()),
    [datos.personas, retomada],
  );
  const hayClaves = datos.reunion.claves > 0;
  const clavesLlenas = !hayClaves || otros.filter((p) => p.clave).length >= datos.reunion.claves;
  const propia = retomada ? datos.personas.find((p) => p.nombre.trim().toLowerCase() === retomada.toLowerCase()) : undefined;
  const esClave = retomada ? (propia?.clave ?? claveGuardada) : clave && !clavesLlenas;

  const personas: PersonaSet[] = useMemo(() => {
    const demas = conjuntos(otros);
    if (!guardadas) return demas;
    const set = new Set(guardadas);
    const yo: PersonaSet = { nombre: nombre.trim() || "Tú", clave: esClave, yo: true, puede: (dia, fila) => set.has(`${dia}|${fila}`) };
    return [...demas, yo];
  }, [otros, guardadas, nombre, esClave]);

  /** Solo lectura: ya hay una respuesta guardada y no se está editando. Una primera respuesta siempre se puede marcar. */
  const solectura = guardadas !== null && !editando;

  const cambiar = (claves: string[], poner: boolean) =>
    setMias((prev) => {
      if (solectura || claves.every((k) => prev.has(k) === poner)) return prev;
      const sig = new Set(prev);
      for (const k of claves) {
        if (poner) sig.add(k);
        else sig.delete(k);
      }
      return sig;
    });

  const marcados = mias.size;
  const horas = (marcados * datos.reunion.bloqueMin) / 60;
  const textoHoras = `${Number.isInteger(horas) ? horas : horas.toFixed(1).replace(".", ",")} h`;
  const sinCambios = guardadas !== null && guardadas.length === mias.size && guardadas.every((k) => mias.has(k));

  /** Cuántos bloques cambiaron respecto de lo guardado (los que se agregaron más los que se quitaron). */
  const cambios = (() => {
    if (guardadas === null) return 0;
    const g = new Set(guardadas);
    return guardadas.filter((k) => !mias.has(k)).length + [...mias].filter((k) => !g.has(k)).length;
  })();

  const empezarEditar = () => setEditando(true);
  /** Sale de la edición y vuelve a lo que estaba guardado. */
  const cancelarEdicion = () => {
    toast.dismiss(avisoBorrado.current ?? undefined);
    setMias(new Set(guardadas ?? []));
    setEditando(false);
  };
  /** Quita todos los bloques marcados; el aviso permite deshacerlo mientras sigue a la vista. */
  const avisoBorrado = useRef<string | number | null>(null);
  const borrarSeleccion = () => {
    if (solectura || mias.size === 0) return;
    const previo = mias;
    setMias(new Set());
    avisoBorrado.current = toast.success(`Se borraron ${cantidad(previo.size, "bloque", "bloques")}`, {
      duration: 8000,
      action: { label: "Deshacer", onClick: () => setMias(previo) },
    });
  };

  /** Entra a Mi horario con ese nombre; si ya había una respuesta con él, la carga para editarla. */
  const entrarComo = (escrito: string) => {
    const buscar = escrito.trim().toLowerCase();
    const previa = datos.personas.find((p) => p.nombre.trim().toLowerCase() === buscar);
    if (previa) {
      setRetomada(previa.nombre);
      setNombre(previa.nombre);
      setMias(new Set(previa.disp));
      setGuardadas(previa.disp);
      setEditando(false);
      toast.success(`Cargamos la respuesta de ${previa.nombre}`, { description: "Para cambiar tus horarios, aprieta “Editar mi respuesta”." });
    } else {
      setNombre(escrito.trim());
      setRetomada(null);
    }
    setListo(true);
  };

  const continuar = () => entrarComo(nombre);

  // Con cuenta no se pide el nombre: se entra solo con el de la cuenta (después se puede cambiar desde el menú de arriba).
  useEffect(() => {
    if (!conCuenta || entroSola.current || cerrada) return;
    entroSola.current = true;
    entrarComo(nombreDeCuenta(nombreCuenta));
    // Solo cuando se sabe que hay cuenta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conCuenta]);

  /** Volver a la pantalla de acceso para cambiar el nombre (lo que marcaste de cero se mantiene). */
  const cambiarNombre = () => {
    if (retomada) {
      setRetomada(null);
      setNombre("");
      setClave(false);
      setMias(new Set());
      setGuardadas(null);
    }
    setEditando(false);
    setListo(false);
    setEntroSinAcceso(false);
  };

  const guardar = async () => {
    toast.dismiss(avisoBorrado.current ?? undefined);
    if (guardando) return;
    setGuardando(true);
    try {
      const cuerpo = await pedir<{ clave: boolean; claveDenegada: boolean }>(`/api/events/${slug}/responses`, {
        method: "PUT",
        body: JSON.stringify({ nombre: nombre.trim(), clave: esClave || clave, bloques: [...mias] }),
        porDefecto: "No pudimos guardar tus horarios.",
      });
      setGuardadas([...mias]);
      // Lo guardado queda en "Solo lectura" hasta que se vuelva a apretar "Editar mi respuesta".
      setEditando(false);
      // Desde ahora esta respuesta existe en el servidor: seguimos editándola y no se cuenta dos veces.
      setRetomada(nombre.trim().replace(/\s+/g, " "));
      setClaveGuardada(cuerpo.clave);
      agregarReciente({ slug, titulo: datos.reunion.titulo, rol: "respondida" });
      if (cuerpo.claveDenegada) {
        toast.warning("Guardado ✓, pero ya no quedaban lugares de integrante clave", { description: "Quedaste como participante normal." });
      } else {
        avisarGuardado();
      }
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return {
    mias,
    cambiar,
    guardadas,
    nombre,
    setNombre,
    clave,
    setClave,
    listo,
    retomada,
    esDueno,
    guardando,
    esClave,
    hayCuenta,
    claveEnElPie,
    existente,
    hayClaves,
    clavesLlenas,
    personas,
    marcados,
    textoHoras,
    sinCambios,
    cambios,
    solectura,
    editando,
    empezarEditar,
    cancelarEdicion,
    borrarSeleccion,
    continuar,
    cambiarNombre,
    guardar,
  };
}
