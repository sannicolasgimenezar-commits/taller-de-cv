// Operaciones inmutables sobre el CV: cada una devuelve un objeto nuevo y deja el anterior intacto.

import { entradaVacia, SECCIONES } from './modelo.js'

/** Mueve un elemento `delta` posiciones sin salirse de los límites. Devuelve la misma lista si no hay cambio. */
export function mover(lista, indice, delta) {
  const destino = indice + delta
  if (indice < 0 || indice >= lista.length || destino < 0 || destino >= lista.length) return lista
  const copia = [...lista]
  ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
  return copia
}

export const conDatos = (cv, cambios) => ({ ...cv, datos: { ...cv.datos, ...cambios } })

export function agregarEntrada(cv, seccion) {
  if (!(seccion in entradaVacia)) return cv
  return conDatos(cv, { [seccion]: [...cv.datos[seccion], entradaVacia[seccion]()] })
}

export function actualizarEntrada(cv, seccion, id, cambios) {
  return conDatos(cv, { [seccion]: cv.datos[seccion].map((e) => (e.id === id ? { ...e, ...cambios } : e)) })
}

export const quitarEntrada = (cv, seccion, id) => conDatos(cv, { [seccion]: cv.datos[seccion].filter((e) => e.id !== id) })

export function moverEntrada(cv, seccion, id, delta) {
  const indice = cv.datos[seccion].findIndex((e) => e.id === id)
  return conDatos(cv, { [seccion]: mover(cv.datos[seccion], indice, delta) })
}

export const moverSeccion = (cv, seccion, delta) => ({ ...cv, orden: mover(cv.orden, cv.orden.indexOf(seccion), delta) })

export function alternarSeccion(cv, seccion) {
  if (!SECCIONES.includes(seccion)) return cv
  const ocultas = cv.ocultas.includes(seccion) ? cv.ocultas.filter((s) => s !== seccion) : [...cv.ocultas, seccion]
  return { ...cv, ocultas }
}
