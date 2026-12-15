import { describe, expect, it } from 'vitest'
import { ACENTOS } from '../src/logica/modelo.js'
import { contraste, esHex, legibleSobreBlanco } from '../src/logica/color.js'

describe('contraste', () => {
  it('coincide con los valores de referencia de WCAG', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 1)
    expect(contraste('#ffffff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contraste('#767676')).toBeCloseTo(4.54, 1) // el gris mínimo que aprueba AA sobre blanco
  })

  it('es simétrico', () => {
    expect(contraste('#1d4ed8', '#fef3c7')).toBeCloseTo(contraste('#fef3c7', '#1d4ed8'), 10)
  })
})

describe('legibleSobreBlanco', () => {
  it('no modifica un color que ya se lee bien', () => {
    expect(legibleSobreBlanco('#1d4ed8')).toBe('#1d4ed8')
  })

  it('oscurece un color claro hasta llegar al contraste pedido', () => {
    const resultado = legibleSobreBlanco('#facc15')
    expect(resultado).not.toBe('#facc15')
    expect(contraste(resultado)).toBeGreaterThanOrEqual(4.5)
  })

  it('cae a un gris oscuro si el valor no es un color', () => {
    expect(legibleSobreBlanco('rojo')).toBe('#1f2937')
    expect(legibleSobreBlanco(undefined)).toBe('#1f2937')
  })

  it('todos los acentos ofrecidos ya cumplen AA sin ajuste', () => {
    for (const acento of ACENTOS) expect(contraste(acento), acento).toBeGreaterThanOrEqual(4.5)
  })
})

describe('esHex', () => {
  it('acepta solo #rrggbb', () => {
    expect(esHex('#A1b2C3')).toBe(true)
    for (const malo of ['#fff', 'a1b2c3', '#12345g', '#1234567', 12, null]) expect(esHex(malo)).toBe(false)
  })
})
