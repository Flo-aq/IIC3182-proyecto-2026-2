"use client";

import { useSyncExternalStore } from "react";

// Las reuniones recientes de este navegador: las que se crearon o respondieron sin necesidad de una cuenta. Viven solo en
// el navegador (localStorage): si se limpia el caché o se cambia de dispositivo, desaparecen. Con cuenta, el perfil las guarda.

const CLAVE = "wemeet:recientes";
/** Cuántas se recuerdan; al pasarse, se olvidan las más antiguas. */
const MAXIMO = 20;

export type Reciente = {
  slug: string;
  titulo: string;
  /** "creada" si este navegador la creó; "respondida" si solo respondió. */
  rol: "creada" | "respondida";
  /** Cuándo se creó o respondió por última vez (ms desde 1970). */
  fecha: number;
};

const VACIA: Reciente[] = [];
const oyentes = new Set<() => void>();
/** La última lista leída, con el texto del que salió: así `useSyncExternalStore` recibe siempre la misma referencia si nada cambió. */
let memoria: { crudo: string | null; lista: Reciente[] } = { crudo: null, lista: VACIA };

const leerCrudo = (): string | null => {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
};

function leerLista(): Reciente[] {
  const crudo = leerCrudo();
  if (crudo === memoria.crudo) return memoria.lista;
  let lista = VACIA;
  try {
    const dato: unknown = crudo ? JSON.parse(crudo) : [];
    if (Array.isArray(dato)) {
      lista = dato.filter(
        (x): x is Reciente => typeof x?.slug === "string" && typeof x?.titulo === "string" && (x?.rol === "creada" || x?.rol === "respondida") && typeof x?.fecha === "number",
      );
    }
  } catch {
    // Un valor dañado se trata como "sin reuniones recientes".
  }
  memoria = { crudo, lista };
  return lista;
}

function guardar(lista: Reciente[]): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Sin almacenamiento (modo privado, por ejemplo): la reunión funciona igual, solo que no queda en "recientes".
  }
  oyentes.forEach((avisar) => avisar());
}

/** Anota una reunión como reciente (la más nueva primero). Si ya estaba como "creada", sigue así aunque después se responda. */
export function agregarReciente({ slug, titulo, rol }: Pick<Reciente, "slug" | "titulo" | "rol">): void {
  const lista = leerLista();
  const previa = lista.find((r) => r.slug === slug);
  const nueva: Reciente = { slug, titulo, rol: previa?.rol === "creada" ? "creada" : rol, fecha: Date.now() };
  guardar([nueva, ...lista.filter((r) => r.slug !== slug)].slice(0, MAXIMO));
}

/** Olvida una reunión (por ejemplo, la que se acaba de eliminar). */
export function quitarReciente(slug: string): void {
  const lista = leerLista();
  if (lista.some((r) => r.slug === slug)) guardar(lista.filter((r) => r.slug !== slug));
}

function suscribir(avisar: () => void): () => void {
  oyentes.add(avisar);
  // Si otra pestaña cambia la lista, esta se entera.
  window.addEventListener("storage", avisar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** Las reuniones recientes de este navegador (en el servidor y antes de leer el navegador, ninguna). */
export function useRecientes(): Reciente[] {
  return useSyncExternalStore(suscribir, leerLista, () => VACIA);
}
