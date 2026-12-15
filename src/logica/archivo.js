/** Nombre de archivo seguro y legible a partir del nombre de la persona: "Valentina Rojas" → "cv-valentina-rojas.json". */
export function nombreDeArchivo(nombre, extension = 'json') {
  const base = String(nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  return `cv-${base || 'sin-nombre'}.${extension}`
}
