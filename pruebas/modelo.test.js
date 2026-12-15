import { describe, expect, it } from 'vitest'
import {
  contacto, cvVacio, entradaVacia, ErrorImportacion, exportar, importar, migrar, normalizar, puntosDe,
  SECCIONES, seccionesVisibles, tieneContenido, VERSION,
} from '../src/logica/modelo.js'
import { cvEjemplo } from '../src/logica/ejemplo.js'

const codigoDe = (fn) => {
  try {
    fn()
  } catch (e) {
    return e instanceof ErrorImportacion ? e.codigo : `otro:${e.message}`
  }
  return null
}

describe('normalizar', () => {
  it('completa un objeto vacío con un CV válido', () => {
    expect(normalizar({})).toEqual(cvVacio())
    expect(normalizar(null)).toEqual(cvVacio())
    expect(normalizar('texto')).toEqual(cvVacio())
  })

  it('descarta campos desconocidos y tipos equivocados', () => {
    const cv = normalizar({
      plantilla: 'inexistente', acento: 'rojo', idioma: 'fr', hack: '<script>',
      datos: { nombre: 42, email: ['x'], hack: 1, experiencia: 'no es lista', educacion: [null, 7, 'x'] },
    })
    expect(cv.plantilla).toBe('clasica')
    expect(cv.acento).toBe(cvVacio().acento)
    expect(cv.idioma).toBe('es')
    expect(cv.datos.nombre).toBe('')
    expect(cv.datos.email).toBe('')
    expect(cv.datos.experiencia).toEqual([])
    expect(cv.datos.educacion).toHaveLength(3) // entradas vacías, nunca valores crudos
    expect(cv.datos.educacion.every((e) => e.titulo === '' && typeof e.id === 'string')).toBe(true)
    expect(cv).not.toHaveProperty('hack')
    expect(cv.datos).not.toHaveProperty('hack')
  })

  it('pone en minúscula el color y respeta uno válido', () => {
    expect(normalizar({ acento: '#0F766E' }).acento).toBe('#0f766e')
  })

  it('acota largos y cantidades', () => {
    const cv = normalizar({
      datos: {
        nombre: 'a'.repeat(1000), resumen: 'b'.repeat(9000),
        experiencia: Array.from({ length: 80 }, () => ({ puntos: Array.from({ length: 40 }, () => 'x'.repeat(900)) })),
      },
    })
    expect(cv.datos.nombre).toHaveLength(120)
    expect(cv.datos.resumen).toHaveLength(2500)
    expect(cv.datos.experiencia).toHaveLength(30)
    expect(cv.datos.experiencia[0].puntos).toHaveLength(12)
    expect(cv.datos.experiencia[0].puntos[0]).toHaveLength(300)
  })

  it('reordena secciones sin perder ni repetir ninguna', () => {
    const cv = normalizar({ orden: ['proyectos', 'proyectos', 'basura', 'resumen'], ocultas: ['idiomas', 'idiomas', 'x'] })
    expect(cv.orden.slice(0, 2)).toEqual(['proyectos', 'resumen'])
    expect([...cv.orden].sort()).toEqual([...SECCIONES].sort())
    expect(cv.ocultas).toEqual(['idiomas'])
  })

  it('conserva identificadores válidos y reemplaza los peligrosos', () => {
    const cv = normalizar({ datos: { idiomas: [{ id: 'ok-1', idioma: 'a' }, { id: '"><img src=x>', idioma: 'b' }] } })
    expect(cv.datos.idiomas[0].id).toBe('ok-1')
    expect(cv.datos.idiomas[1].id).toMatch(/^[\w-]+$/)
  })

  it('es idempotente', () => {
    const una = normalizar(cvEjemplo('es'))
    expect(normalizar(una)).toEqual(una)
  })
})

describe('migraciones', () => {
  const v1 = {
    version: 1,
    datos: { nombre: 'Ana', experiencia: [{ puesto: 'Dev', empresa: 'X', detalle: '- Hice A\n• Hice B\n\n  * Hice C  ' }] },
  }

  it('convierte el detalle de la v1 en una lista de logros', () => {
    const cv = importar(JSON.stringify(v1))
    expect(cv.version).toBe(VERSION)
    expect(cv.datos.experiencia[0].puntos).toEqual(['Hice A', 'Hice B', 'Hice C'])
    expect(cv.datos.experiencia[0]).not.toHaveProperty('detalle')
  })

  it('trata un archivo sin versión como v1', () => {
    expect(migrar({ datos: {} }).version).toBe(VERSION)
  })

  it('rechaza versiones futuras e inválidas', () => {
    expect(codigoDe(() => migrar({ version: VERSION + 1 }))).toBe('version_futura')
    expect(codigoDe(() => migrar({ version: 0 }))).toBe('version_invalida')
  })
})

describe('importar y exportar', () => {
  it('ida y vuelta sin pérdidas', () => {
    const cv = normalizar(cvEjemplo('en'))
    expect(importar(exportar(cv))).toEqual(cv)
  })

  it('traduce cada falla a un código estable', () => {
    expect(codigoDe(() => importar('{no es json'))).toBe('json_invalido')
    expect(codigoDe(() => importar('[1,2]'))).toBe('formato_invalido')
    expect(codigoDe(() => importar('null'))).toBe('formato_invalido')
    expect(codigoDe(() => importar('{"version":2}'))).toBe('formato_invalido')
    expect(codigoDe(() => importar('x'.repeat(600_000)))).toBe('archivo_grande')
    expect(codigoDe(() => importar(undefined))).toBe('archivo_grande')
  })

  it('ignora un prototipo envenenado', () => {
    const cv = importar('{"version":2,"datos":{"__proto__":{"polluted":true},"nombre":"Ana"}}')
    expect(cv.datos.nombre).toBe('Ana')
    expect({}.polluted).toBeUndefined()
  })
})

describe('lectura de secciones', () => {
  it('muestra solo las secciones con contenido, visibles y en orden', () => {
    const cv = normalizar(cvEjemplo('es'))
    expect(seccionesVisibles(cv)).toEqual(SECCIONES)
    const reordenado = { ...cv, orden: ['idiomas', ...SECCIONES.filter((s) => s !== 'idiomas')], ocultas: ['proyectos'] }
    expect(seccionesVisibles(reordenado)[0]).toBe('idiomas')
    expect(seccionesVisibles(reordenado)).not.toContain('proyectos')
  })

  it('una sección con entradas en blanco cuenta como vacía', () => {
    const cv = cvVacio()
    cv.datos.experiencia = [entradaVacia.experiencia()]
    expect(tieneContenido(cv, 'experiencia')).toBe(false)
    cv.datos.experiencia[0].puesto = '  Dev '
    expect(tieneContenido(cv, 'experiencia')).toBe(true)
  })

  it('arma el contacto sin huecos y los logros sin líneas vacías', () => {
    const cv = cvVacio()
    cv.datos.email = 'a@b.co'
    cv.datos.web = '  sitio.dev '
    expect(contacto(cv)).toEqual(['a@b.co', 'sitio.dev'])
    expect(puntosDe({ puntos: ['  uno ', '', '   ', 'dos'] })).toEqual(['uno', 'dos'])
  })
})
