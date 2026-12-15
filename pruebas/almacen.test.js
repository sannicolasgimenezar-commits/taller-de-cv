import { describe, expect, it } from 'vitest'
import { cargar, CLAVE, guardar } from '../src/logica/almacen.js'
import { normalizar } from '../src/logica/modelo.js'
import { cvEjemplo } from '../src/logica/ejemplo.js'

const falso = (inicial = {}) => {
  const datos = { ...inicial }
  return { datos, getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v } }
}

describe('almacén local', () => {
  it('guarda y recupera el mismo CV', () => {
    const destino = falso()
    const cv = normalizar(cvEjemplo('es'))
    expect(guardar(cv, destino)).toBe(true)
    expect(cargar(destino)).toEqual({ cv, estado: 'cargado' })
  })

  it('primera visita: no hay nada guardado', () => {
    expect(cargar(falso())).toEqual({ cv: null, estado: 'vacio' })
  })

  it('datos corruptos: avisa en vez de romper', () => {
    expect(cargar(falso({ [CLAVE]: '{roto' })).estado).toBe('corrupto')
    expect(cargar(falso({ [CLAVE]: '[]' })).estado).toBe('corrupto')
  })

  it('sin almacenamiento o con cuota llena: devuelve false y no lanza', () => {
    expect(guardar(normalizar({}), null)).toBe(false)
    const lleno = { getItem: () => null, setItem: () => { throw new DOMException('lleno', 'QuotaExceededError') } }
    expect(guardar(normalizar({}), lleno)).toBe(false)
  })

  it('si leer lanza (navegación privada estricta), se comporta como primera visita', () => {
    const bloqueado = { getItem: () => { throw new Error('SecurityError') } }
    expect(cargar(bloqueado)).toEqual({ cv: null, estado: 'vacio' })
  })
})
