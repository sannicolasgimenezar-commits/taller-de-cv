// Cálculo de contraste según WCAG 2.x: el color de acento se usa como texto sobre papel blanco,
// así que debe llegar a 4.5:1 aunque la persona elija un color claro.

const HEX = /^#[0-9a-f]{6}$/i

export const esHex = (valor) => typeof valor === 'string' && HEX.test(valor)

const canales = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

const luminancia = (hex) => {
  const [r, g, b] = canales(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contraste(a, b = '#ffffff') {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}

function mezclar(hex, otro, parte) {
  const origen = canales(hex)
  const destino = canales(otro)
  const mezcla = origen.map((c, i) => Math.round(c + (destino[i] - c) * parte))
  return `#${mezcla.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/** Oscurece el color de a poco hasta que se lea bien sobre blanco. Si ya se lee bien, no lo toca. */
export function legibleSobreBlanco(hex, minimo = 4.5) {
  if (!esHex(hex)) return '#1f2937'
  let actual = hex.toLowerCase()
  for (let i = 0; i < 40 && contraste(actual) < minimo; i++) actual = mezclar(actual, '#000000', 0.06)
  return actual
}
