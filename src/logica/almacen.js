// Persistencia en localStorage tolerante a fallos: navegación privada, cuota llena o datos corruptos
// nunca deben romper la aplicación.

import { exportar, importar, VERSION } from './modelo.js'

export const CLAVE = 'taller-de-cv:v2'

const almacenamiento = () => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/** Guarda el CV. Devuelve true si quedó guardado. */
export function guardar(cv, destino = almacenamiento()) {
  if (!destino) return false
  try {
    destino.setItem(CLAVE, exportar({ ...cv, version: VERSION }))
    return true
  } catch {
    return false
  }
}

/** Devuelve { cv, estado } con estado: 'vacio' (primera visita), 'cargado' o 'corrupto'. */
export function cargar(destino = almacenamiento()) {
  let guardado = null
  try {
    guardado = destino?.getItem(CLAVE) ?? null
  } catch {
    return { cv: null, estado: 'vacio' }
  }
  if (guardado === null) return { cv: null, estado: 'vacio' }
  try {
    return { cv: importar(guardado), estado: 'cargado' }
  } catch {
    return { cv: null, estado: 'corrupto' }
  }
}
