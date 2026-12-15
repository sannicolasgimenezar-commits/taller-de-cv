// Modelo de datos del currículum: versionado, migración desde formatos viejos y saneamiento.
// Todo lo que entra al estado (archivo importado, almacenamiento local) pasa por `normalizar`.

import { esHex } from './color.js'

export const VERSION = 2
export const SECCIONES = ['resumen', 'experiencia', 'educacion', 'habilidades', 'proyectos', 'idiomas']
export const PLANTILLAS = ['clasica', 'moderna', 'compacta']
export const IDIOMAS = ['es', 'en']
export const ACENTOS = ['#1d4ed8', '#0f766e', '#9f1239', '#6d28d9', '#b45309', '#1f2937']

const MAX = { corto: 120, medio: 300, largo: 2500, entradas: 30, puntos: 12 }

export class ErrorImportacion extends Error {
  constructor(codigo) {
    super(codigo)
    this.name = 'ErrorImportacion'
    this.codigo = codigo
  }
}

let contador = 0
export const nuevoId = () => `e${Date.now().toString(36)}${(contador++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const entradaVacia = {
  experiencia: () => ({ id: nuevoId(), puesto: '', empresa: '', desde: '', hasta: '', puntos: [''] }),
  educacion: () => ({ id: nuevoId(), titulo: '', institucion: '', desde: '', hasta: '', nota: '' }),
  habilidades: () => ({ id: nuevoId(), grupo: '', items: '' }),
  proyectos: () => ({ id: nuevoId(), nombre: '', enlace: '', descripcion: '' }),
  idiomas: () => ({ id: nuevoId(), idioma: '', nivel: '' }),
}

export function cvVacio(idioma = 'es') {
  return {
    version: VERSION,
    idioma,
    plantilla: 'clasica',
    acento: ACENTOS[0],
    orden: [...SECCIONES],
    ocultas: [],
    datos: {
      nombre: '', titulo: '', email: '', telefono: '', ubicacion: '', web: '', linkedin: '', github: '',
      resumen: '',
      experiencia: [], educacion: [], habilidades: [], proyectos: [], idiomas: [],
    },
  }
}

// --- Normalización -------------------------------------------------------------------------------

const texto = (valor, tope) => (typeof valor === 'string' ? valor.replace(/\r\n?/g, '\n').slice(0, tope) : '')
const lista = (valor) => (Array.isArray(valor) ? valor.slice(0, MAX.entradas) : [])
const objeto = (valor) => (valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {})
const idDe = (valor) => (typeof valor === 'string' && /^[\w-]{1,40}$/.test(valor) ? valor : nuevoId())

const normalizadores = {
  experiencia: (e) => ({
    id: idDe(e.id),
    puesto: texto(e.puesto, MAX.corto), empresa: texto(e.empresa, MAX.corto),
    desde: texto(e.desde, 20), hasta: texto(e.hasta, 20),
    puntos: (Array.isArray(e.puntos) ? e.puntos : []).slice(0, MAX.puntos).map((p) => texto(p, MAX.medio).replace(/\n/g, ' ')),
  }),
  educacion: (e) => ({
    id: idDe(e.id),
    titulo: texto(e.titulo, MAX.corto), institucion: texto(e.institucion, MAX.corto),
    desde: texto(e.desde, 20), hasta: texto(e.hasta, 20), nota: texto(e.nota, MAX.medio),
  }),
  habilidades: (e) => ({ id: idDe(e.id), grupo: texto(e.grupo, MAX.corto), items: texto(e.items, MAX.medio) }),
  proyectos: (e) => ({
    id: idDe(e.id), nombre: texto(e.nombre, MAX.corto), enlace: texto(e.enlace, MAX.medio), descripcion: texto(e.descripcion, MAX.medio),
  }),
  idiomas: (e) => ({ id: idDe(e.id), idioma: texto(e.idioma, MAX.corto), nivel: texto(e.nivel, MAX.corto) }),
}

/** Devuelve un CV válido y completo a partir de cualquier objeto de versión actual; descarta lo que sobre. */
export function normalizar(crudo) {
  const base = cvVacio()
  const entrada = objeto(crudo)
  const d = objeto(entrada.datos)

  const ordenValido = (Array.isArray(entrada.orden) ? entrada.orden : []).filter((s, i, todas) => SECCIONES.includes(s) && todas.indexOf(s) === i)
  const orden = [...ordenValido, ...SECCIONES.filter((s) => !ordenValido.includes(s))]

  const datos = { ...base.datos }
  for (const campo of ['nombre', 'titulo', 'email', 'telefono', 'ubicacion', 'web', 'linkedin', 'github']) datos[campo] = texto(d[campo], MAX.corto)
  datos.resumen = texto(d.resumen, MAX.largo)
  for (const seccion of Object.keys(normalizadores)) datos[seccion] = lista(d[seccion]).map((e) => normalizadores[seccion](objeto(e)))

  return {
    version: VERSION,
    idioma: IDIOMAS.includes(entrada.idioma) ? entrada.idioma : base.idioma,
    plantilla: PLANTILLAS.includes(entrada.plantilla) ? entrada.plantilla : base.plantilla,
    acento: esHex(entrada.acento) ? entrada.acento.toLowerCase() : base.acento,
    orden,
    ocultas: (Array.isArray(entrada.ocultas) ? entrada.ocultas : []).filter((s, i, todas) => SECCIONES.includes(s) && todas.indexOf(s) === i),
    datos,
  }
}

// --- Migraciones ---------------------------------------------------------------------------------
// Cada paso lleva de la versión N a la N+1. Así un archivo exportado hace meses sigue abriéndose.

const migraciones = {
  // v1 guardaba los logros de cada puesto en un único texto ("detalle"), uno por línea.
  1: (v1) => {
    const d = objeto(v1.datos ?? v1)
    return {
      ...v1,
      version: 2,
      datos: {
        ...d,
        experiencia: lista(d.experiencia).map((e) => {
          const { detalle, ...resto } = objeto(e)
          return { ...resto, puntos: typeof detalle === 'string' ? detalle.split('\n').map((l) => l.trim().replace(/^[-•*]\s*/, '').trim()).filter(Boolean) : resto.puntos }
        }),
      },
    }
  },
}

export function migrar(crudo) {
  let actual = objeto(crudo)
  let version = Number.isInteger(actual.version) ? actual.version : 1
  if (version < 1) throw new ErrorImportacion('version_invalida')
  if (version > VERSION) throw new ErrorImportacion('version_futura')
  while (version < VERSION) {
    actual = migraciones[version](actual)
    version += 1
  }
  return actual
}

/** Texto JSON → CV válido, o `ErrorImportacion` con un código que la interfaz traduce. */
export function importar(textoJson) {
  if (typeof textoJson !== 'string' || textoJson.length > 500_000) throw new ErrorImportacion('archivo_grande')
  let crudo
  try {
    crudo = JSON.parse(textoJson)
  } catch {
    throw new ErrorImportacion('json_invalido')
  }
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) throw new ErrorImportacion('formato_invalido')
  const migrado = migrar(crudo)
  if (!('datos' in migrado)) throw new ErrorImportacion('formato_invalido')
  return normalizar(migrado)
}

export const exportar = (cv) => JSON.stringify(cv, null, 2)

// --- Lectura de secciones ------------------------------------------------------------------------

const llena = (s) => typeof s === 'string' && s.trim() !== ''

export function tieneContenido(cv, seccion) {
  const d = cv.datos
  if (seccion === 'resumen') return llena(d.resumen)
  if (seccion === 'experiencia') return d.experiencia.some((e) => llena(e.puesto) || llena(e.empresa))
  if (seccion === 'educacion') return d.educacion.some((e) => llena(e.titulo) || llena(e.institucion))
  if (seccion === 'habilidades') return d.habilidades.some((e) => llena(e.items))
  if (seccion === 'proyectos') return d.proyectos.some((e) => llena(e.nombre))
  if (seccion === 'idiomas') return d.idiomas.some((e) => llena(e.idioma))
  return false
}

/** Secciones que se dibujan en la hoja: en orden, sin las ocultas y sin las vacías. */
export const seccionesVisibles = (cv) => cv.orden.filter((s) => !cv.ocultas.includes(s) && tieneContenido(cv, s))

export const puntosDe = (entrada) => entrada.puntos.map((p) => p.trim()).filter(Boolean)

export function contacto(cv) {
  const d = cv.datos
  return [d.email, d.telefono, d.ubicacion, d.web, d.linkedin, d.github].map((v) => v.trim()).filter(Boolean)
}
