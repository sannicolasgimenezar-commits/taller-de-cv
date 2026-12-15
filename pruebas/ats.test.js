import { describe, expect, it } from 'vitest'
import { palabrasDelCv, revisar } from '../src/logica/ats.js'
import { cvEjemplo } from '../src/logica/ejemplo.js'
import { cvVacio, normalizar } from '../src/logica/modelo.js'

const codigos = (cv) => revisar(cv).hallazgos.map((h) => h.codigo)
const nivelDe = (cv, codigo) => revisar(cv).hallazgos.find((h) => h.codigo === codigo)?.nivel

describe('revisar', () => {
  it('el ejemplo completo no tiene errores y puntúa alto', () => {
    const resultado = revisar(normalizar(cvEjemplo('es')))
    expect(resultado.hallazgos.filter((h) => h.nivel === 'error')).toEqual([])
    expect(resultado.puntaje).toBeGreaterThanOrEqual(90)
  })

  it('un CV vacío falla en lo esencial', () => {
    const resultado = revisar(cvVacio())
    expect(codigos(cvVacio())).toEqual(expect.arrayContaining(['nombre_falta', 'email_falta', 'experiencia_falta']))
    expect(resultado.puntaje).toBeLessThanOrEqual(40)
  })

  it('el puntaje nunca baja de cero', () => {
    expect(revisar(cvVacio()).puntaje).toBeGreaterThanOrEqual(0)
  })

  it('valida el formato del email', () => {
    const cv = normalizar(cvEjemplo('es'))
    for (const malo of ['ana', 'ana@', '@x.com', 'ana@x', 'a b@x.com']) {
      expect(nivelDe({ ...cv, datos: { ...cv.datos, email: malo } }, 'email_invalido'), malo).toBe('error')
    }
    expect(nivelDe({ ...cv, datos: { ...cv.datos, email: 'ana@x.com' } }, 'email_ok')).toBe('ok')
  })

  it('mide el resumen por tramos', () => {
    const cv = normalizar(cvEjemplo('es'))
    const con = (resumen) => ({ ...cv, datos: { ...cv.datos, resumen } })
    expect(codigos(con(''))).toContain('resumen_falta')
    expect(codigos(con('corto'))).toContain('resumen_corto')
    expect(codigos(con('x'.repeat(700)))).toContain('resumen_largo')
    expect(codigos(con('x'.repeat(300)))).toContain('resumen_ok')
  })

  it('pide métricas cuando casi ningún logro tiene números', () => {
    const cv = normalizar(cvEjemplo('es'))
    const sinNumeros = {
      ...cv,
      datos: { ...cv.datos, experiencia: cv.datos.experiencia.map((e) => ({ ...e, puntos: e.puntos.map(() => 'Mejoré el rendimiento del sistema') })) },
    }
    expect(nivelDe(sinNumeros, 'metricas_pocas')).toBe('aviso')
    expect(nivelDe(cv, 'metricas_ok')).toBe('ok')
  })

  it('detecta puestos sin fechas, sin logros y logros larguísimos', () => {
    const cv = normalizar(cvEjemplo('es'))
    const roto = {
      ...cv,
      datos: {
        ...cv.datos,
        experiencia: [{ ...cv.datos.experiencia[0], desde: '', puntos: [] }, { ...cv.datos.experiencia[1], puntos: ['x'.repeat(250)] }],
      },
    }
    const hallazgos = revisar(roto).hallazgos
    expect(hallazgos.find((h) => h.codigo === 'fechas_faltan').datos.cantidad).toBe(1)
    expect(hallazgos.find((h) => h.codigo === 'logros_faltan').datos.cantidad).toBe(1)
    expect(hallazgos.find((h) => h.codigo === 'puntos_largos').datos.cantidad).toBe(1)
  })

  it('usa las páginas medidas por la vista previa cuando existen', () => {
    const cv = normalizar(cvEjemplo('es'))
    expect(nivelDe(cv, 'largo_ok')).toBe('ok')
    const dos = revisar(cv, { paginas: 2 }).hallazgos
    const paginasVarias = dos.find((h) => h.codigo === 'paginas_varias')
    expect(paginasVarias).toMatchObject({ nivel: 'aviso', datos: { paginas: 2 } })
    expect(dos.some((h) => h.codigo === 'largo_ok')).toBe(false)
    const una = revisar(cv, { paginas: 1 }).hallazgos
    expect(una.some((h) => h.codigo === 'paginas_varias')).toBe(false)
    expect(una.find((h) => h.codigo === 'largo_ok').nivel).toBe('ok')
  })

  it('ignora un valor de páginas inválido y cae a las palabras', () => {
    const cv = normalizar(cvEjemplo('es'))
    for (const raro of [0, -1, 1.5, '2', null]) expect(codigos(cv)).toEqual(revisar(cv, { paginas: raro }).hallazgos.map((h) => h.codigo))
  })

  it('avisa si el texto excede una página', () => {
    const cv = normalizar(cvEjemplo('es'))
    const largo = { ...cv, datos: { ...cv.datos, resumen: 'palabra '.repeat(400).trim().slice(0, 2500) + ' ' + 'extra '.repeat(900) } }
    const largoDos = { ...largo, datos: { ...largo.datos, proyectos: Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, nombre: `Proyecto ${i}`, enlace: '', descripcion: 'detalle '.repeat(40) })) } }
    expect(nivelDe(largoDos, 'largo_excedido')).toBe('aviso') // sin medición, estima por palabras
  })

  it('ocultar la experiencia es un error, porque los ATS la buscan primero', () => {
    const cv = normalizar(cvEjemplo('es'))
    expect(nivelDe({ ...cv, ocultas: ['experiencia'] }, 'experiencia_oculta')).toBe('error')
  })
})

describe('palabrasDelCv', () => {
  it('no cuenta las secciones ocultas', () => {
    const cv = normalizar(cvEjemplo('es'))
    expect(palabrasDelCv({ ...cv, ocultas: ['experiencia'] })).toBeLessThan(palabrasDelCv(cv))
  })

  it('un CV vacío tiene cero palabras', () => {
    expect(palabrasDelCv(cvVacio())).toBe(0)
  })
})
