import { describe, expect, it } from 'vitest'
import { nombreDeArchivo } from '../src/logica/archivo.js'

describe('nombreDeArchivo', () => {
  it('quita tildes, espacios y símbolos', () => {
    expect(nombreDeArchivo('Valentina Rojas')).toBe('cv-valentina-rojas.json')
    expect(nombreDeArchivo('  Ñandú  Pérez-Gómez!! ')).toBe('cv-nandu-perez-gomez.json')
  })

  it('no deja pasar rutas ni caracteres peligrosos', () => {
    expect(nombreDeArchivo('../../etc/passwd')).toBe('cv-etc-passwd.json')
    expect(nombreDeArchivo('a"b<c>.json')).toBe('cv-a-b-c-json.json')
  })

  it('usa un nombre por defecto si no queda nada', () => {
    for (const vacio of ['', '   ', '###', null, undefined]) expect(nombreDeArchivo(vacio)).toBe('cv-sin-nombre.json')
  })

  it('acota el largo y respeta la extensión pedida', () => {
    expect(nombreDeArchivo('x'.repeat(200))).toBe(`cv-${'x'.repeat(40)}.json`)
    expect(nombreDeArchivo('Ana', 'pdf')).toBe('cv-ana.pdf')
  })
})
