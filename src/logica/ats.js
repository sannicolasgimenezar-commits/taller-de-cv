// Revisión orientada a sistemas de selección automática (ATS) y a quien lee el CV en 30 segundos.
// Devuelve códigos + datos, no frases: la interfaz las traduce al idioma elegido.

import { contacto, puntosDe, seccionesVisibles } from './modelo.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const TIENE_NUMERO = /\d/

export function palabrasDelCv(cv) {
  const d = cv.datos
  const visibles = new Set(seccionesVisibles(cv))
  const partes = [d.nombre, d.titulo, ...contacto(cv)]
  if (visibles.has('resumen')) partes.push(d.resumen)
  if (visibles.has('experiencia')) d.experiencia.forEach((e) => partes.push(e.puesto, e.empresa, ...puntosDe(e)))
  if (visibles.has('educacion')) d.educacion.forEach((e) => partes.push(e.titulo, e.institucion, e.nota))
  if (visibles.has('habilidades')) d.habilidades.forEach((e) => partes.push(e.grupo, e.items))
  if (visibles.has('proyectos')) d.proyectos.forEach((e) => partes.push(e.nombre, e.descripcion))
  if (visibles.has('idiomas')) d.idiomas.forEach((e) => partes.push(e.idioma, e.nivel))
  return partes.join(' ').split(/\s+/).filter(Boolean).length
}

/**
 * Cada hallazgo: { codigo, nivel: 'error' | 'aviso' | 'ok', datos? }.
 * Puntaje: 100 menos 20 por error y 7 por aviso, con piso en 0.
 * `paginas` es lo que midió la vista previa con la plantilla elegida; las palabras no lo predicen bien,
 * así que solo se usan como estimación cuando no hay medición.
 */
export function revisar(cv, { paginas } = {}) {
  const d = cv.datos
  const hallazgos = []
  const agregar = (codigo, nivel, datos) => hallazgos.push({ codigo, nivel, ...(datos ? { datos } : {}) })

  agregar(d.nombre.trim() ? 'nombre_ok' : 'nombre_falta', d.nombre.trim() ? 'ok' : 'error')

  const email = d.email.trim()
  if (!email) agregar('email_falta', 'error')
  else if (!EMAIL.test(email)) agregar('email_invalido', 'error')
  else agregar('email_ok', 'ok')

  agregar(d.telefono.trim() ? 'telefono_ok' : 'telefono_falta', d.telefono.trim() ? 'ok' : 'aviso')
  const enlaces = [d.linkedin, d.github, d.web].filter((v) => v.trim()).length
  agregar(enlaces ? 'enlaces_ok' : 'enlaces_faltan', enlaces ? 'ok' : 'aviso')

  const largoResumen = d.resumen.trim().length
  if (!largoResumen) agregar('resumen_falta', 'aviso')
  else if (largoResumen < 120) agregar('resumen_corto', 'aviso', { largo: largoResumen })
  else if (largoResumen > 600) agregar('resumen_largo', 'aviso', { largo: largoResumen })
  else agregar('resumen_ok', 'ok')

  const puestos = d.experiencia.filter((e) => e.puesto.trim() || e.empresa.trim())
  if (!puestos.length) agregar('experiencia_falta', 'error')
  else {
    agregar('experiencia_ok', 'ok')
    const sinFechas = puestos.filter((e) => !e.desde.trim()).length
    if (sinFechas) agregar('fechas_faltan', 'aviso', { cantidad: sinFechas })

    const sinLogros = puestos.filter((e) => puntosDe(e).length === 0).length
    if (sinLogros) agregar('logros_faltan', 'aviso', { cantidad: sinLogros })

    const puntos = puestos.flatMap(puntosDe)
    const largos = puntos.filter((p) => p.length > 220).length
    if (largos) agregar('puntos_largos', 'aviso', { cantidad: largos })

    if (puntos.length) {
      const porcentaje = Math.round((puntos.filter((p) => TIENE_NUMERO.test(p)).length / puntos.length) * 100)
      agregar(porcentaje >= 30 ? 'metricas_ok' : 'metricas_pocas', porcentaje >= 30 ? 'ok' : 'aviso', { porcentaje })
    }
  }

  const palabras = palabrasDelCv(cv)
  const medido = Number.isInteger(paginas) && paginas > 0
  if (palabras > 0 && palabras < 150) agregar('largo_escaso', 'aviso', { palabras })
  else if (medido ? paginas > 1 : palabras > 700) agregar(medido ? 'paginas_varias' : 'largo_excedido', 'aviso', { paginas, palabras })
  else if (palabras > 0) agregar('largo_ok', 'ok', { palabras })

  const ocultasConContenido = cv.ocultas.filter((s) => !seccionesVisibles(cv).includes(s) && s !== 'resumen')
  if (ocultasConContenido.length && cv.ocultas.includes('experiencia')) agregar('experiencia_oculta', 'error')

  const errores = hallazgos.filter((h) => h.nivel === 'error').length
  const avisos = hallazgos.filter((h) => h.nivel === 'aviso').length
  return { puntaje: Math.max(0, 100 - errores * 20 - avisos * 7), hallazgos, palabras }
}
