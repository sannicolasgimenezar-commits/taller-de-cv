import { describe, expect, it } from 'vitest'
import {
  actualizarEntrada, agregarEntrada, alternarSeccion, conDatos, mover, moverEntrada, moverSeccion, quitarEntrada,
} from '../src/logica/edicion.js'
import { cvVacio, SECCIONES } from '../src/logica/modelo.js'

describe('mover', () => {
  it('intercambia con el vecino', () => {
    expect(mover(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(mover(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
  })

  it('no cambia nada en los bordes ni con índices inválidos (y devuelve la misma lista)', () => {
    const lista = ['a', 'b']
    expect(mover(lista, 0, -1)).toBe(lista)
    expect(mover(lista, 1, 1)).toBe(lista)
    expect(mover(lista, -1, 1)).toBe(lista)
    expect(mover(lista, 9, -1)).toBe(lista)
  })

  it('no muta la lista original', () => {
    const lista = ['a', 'b', 'c']
    mover(lista, 0, 1)
    expect(lista).toEqual(['a', 'b', 'c'])
  })
})

describe('entradas', () => {
  it('agrega, actualiza, mueve y quita sin tocar el CV original', () => {
    const original = cvVacio()
    let cv = agregarEntrada(original, 'idiomas')
    cv = agregarEntrada(cv, 'idiomas')
    expect(original.datos.idiomas).toHaveLength(0)
    const [a, b] = cv.datos.idiomas.map((e) => e.id)
    expect(a).not.toBe(b)

    cv = actualizarEntrada(cv, 'idiomas', a, { idioma: 'Inglés' })
    expect(cv.datos.idiomas[0].idioma).toBe('Inglés')
    expect(cv.datos.idiomas[1].idioma).toBe('')

    cv = moverEntrada(cv, 'idiomas', a, 1)
    expect(cv.datos.idiomas.map((e) => e.id)).toEqual([b, a])

    cv = quitarEntrada(cv, 'idiomas', b)
    expect(cv.datos.idiomas.map((e) => e.id)).toEqual([a])
  })

  it('ignora secciones que no tienen entradas y ids que no existen', () => {
    const cv = cvVacio()
    expect(agregarEntrada(cv, 'resumen')).toBe(cv)
    expect(moverEntrada(cv, 'idiomas', 'no-existe', 1).datos.idiomas).toEqual([])
  })

  it('conDatos conserva el resto de los datos', () => {
    const cv = conDatos(cvVacio(), { nombre: 'Ana' })
    expect(cv.datos.nombre).toBe('Ana')
    expect(cv.datos.resumen).toBe('')
  })
})

describe('secciones', () => {
  it('reordena sin perder secciones', () => {
    const cv = moverSeccion(cvVacio(), 'idiomas', -2)
    expect(cv.orden.indexOf('idiomas')).toBe(SECCIONES.length - 3)
    expect([...cv.orden].sort()).toEqual([...SECCIONES].sort())
  })

  it('oculta y vuelve a mostrar', () => {
    const oculta = alternarSeccion(cvVacio(), 'proyectos')
    expect(oculta.ocultas).toEqual(['proyectos'])
    expect(alternarSeccion(oculta, 'proyectos').ocultas).toEqual([])
    expect(alternarSeccion(cvVacio(), 'inventada').ocultas).toEqual([])
  })
})
