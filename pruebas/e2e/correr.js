// Recorre la aplicación compilada en Chromium real. Falla ante cualquier error de consola,
// violación de accesibilidad (axe) o desborde horizontal en pantallas de teléfono.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { preview } from 'vite'

const PUERTO = 8197
const URL_BASE = `http://127.0.0.1:${PUERTO}/`
const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) await mkdir(CAPTURAS, { recursive: true })

const servidor = await preview({ preview: { port: PUERTO, strictPort: true, host: '127.0.0.1' } })
const navegador = await chromium.launch()
let fallas = 0

async function escenario(nombre, ancho, alto, cuerpo) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, acceptDownloads: true })
  const pagina = await contexto.newPage()
  const errores = []
  pagina.on('pageerror', (e) => errores.push(e.message))
  pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  pagina.setDefaultTimeout(5000)
  try {
    await pagina.goto(URL_BASE)
    await cuerpo(pagina)
    assert.deepEqual(errores, [], 'errores en consola')
    console.log(`ok  ${nombre}`)
  } catch (error) {
    fallas++
    console.error(`FALLA  ${nombre}\n${error.stack ?? error.message}`)
  }
  await contexto.close()
}

const hoja = (p) => p.getByTestId('hoja')
const titulosDeLaHoja = (p) => hoja(p).locator('h2').allTextContents()
const capturar = (p, nombre) => CAPTURAS && p.screenshot({ path: join(CAPTURAS, `${nombre}.png`), fullPage: false })
const sinOverflow = async (p) => assert.ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, 'desborda horizontalmente')

async function accesibilidad(p, etiqueta) {
  const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), [], `axe en ${etiqueta}`)
}

await escenario('edición en vivo y plantillas', 1366, 850, async (p) => {
  await p.getByRole('heading', { name: 'Taller de CV', level: 1 }).waitFor()
  await p.getByLabel('Nombre completo').fill('Ana Pérez')
  assert.equal(await hoja(p).locator('h1').textContent(), 'Ana Pérez')
  assert.deepEqual(await titulosDeLaHoja(p), ['Resumen', 'Experiencia', 'Educación', 'Habilidades', 'Proyectos', 'Idiomas'])

  // Agregar un puesto nuevo y completarlo.
  await p.getByRole('button', { name: '+ Agregar puesto' }).click()
  const puestos = p.getByLabel('Puesto', { exact: true })
  await puestos.last().fill('Soporte técnico')
  await p.getByLabel('Logros (uno por línea)').last().fill('Resolví 120 tickets por mes\nDocumenté 15 procedimientos')
  assert.ok((await hoja(p).textContent()).includes('Soporte técnico'))
  assert.equal(await hoja(p).locator('li', { hasText: 'Documenté 15 procedimientos' }).count(), 1)

  // Un puesto sin fecha de fin muestra "Actualidad" solo si tiene fecha de inicio.
  await p.locator('fieldset.entrada').filter({ hasText: 'Soporte técnico' }).getByLabel('Desde').fill('2024')
  assert.ok((await hoja(p).textContent()).includes('2024 – Actualidad'))

  await p.getByRole('tab', { name: 'Diseño' }).click()
  for (const [etiqueta, clase] of [['Clásica', 'plantilla-clasica'], ['Compacta', 'plantilla-compacta'], ['Moderna', 'plantilla-moderna']]) {
    await p.getByRole('radio', { name: etiqueta }).check()
    assert.match(await hoja(p).getAttribute('class'), new RegExp(clase))
  }
  await capturar(p, '01-escritorio-moderna')
})

await escenario('orden y visibilidad de secciones', 1366, 850, async (p) => {
  await p.getByRole('tab', { name: 'Diseño' }).click()
  await p.getByRole('button', { name: 'Subir sección: Idiomas' }).click()
  await p.getByRole('button', { name: 'Subir sección: Idiomas' }).click()
  assert.deepEqual(await titulosDeLaHoja(p), ['Resumen', 'Experiencia', 'Educación', 'Idiomas', 'Habilidades', 'Proyectos'])
  // Los extremos no se pueden mover más allá.
  assert.ok(await p.getByRole('button', { name: 'Subir sección: Resumen' }).isDisabled())
  assert.ok(await p.getByRole('button', { name: 'Bajar sección: Proyectos' }).isDisabled())

  await p.getByRole('checkbox', { name: /Proyectos/ }).uncheck()
  assert.ok(!(await titulosDeLaHoja(p)).includes('Proyectos'))
  await p.getByRole('checkbox', { name: /Proyectos/ }).check()
  assert.ok((await titulosDeLaHoja(p)).includes('Proyectos'))
})

await escenario('revisión ATS reacciona a los cambios', 1366, 850, async (p) => {
  await p.getByRole('tab', { name: 'Revisión' }).click()
  const inicial = Number(await p.getByTestId('puntaje').textContent())
  assert.ok(inicial >= 90, `el ejemplo debería puntuar alto, dio ${inicial}`)

  await p.getByRole('tab', { name: 'Contenido' }).click()
  await p.getByLabel('Correo electrónico').fill('esto-no-es-un-correo')
  await p.getByRole('tab', { name: 'Revisión' }).click()
  assert.ok(Number(await p.getByTestId('puntaje').textContent()) < inicial)
  assert.equal(await p.locator('[data-codigo="email_invalido"].error').count(), 1)
  // Lo que hay que corregir aparece primero.
  assert.equal(await p.locator('.hallazgo').first().getAttribute('data-codigo'), 'email_invalido')
  await capturar(p, '02-revision')
})

await escenario('persistencia al recargar', 1366, 850, async (p) => {
  await p.getByLabel('Nombre completo').fill('Persona Persistente')
  await p.getByRole('tab', { name: 'Diseño' }).click()
  await p.getByRole('radio', { name: 'Compacta' }).check()
  await p.getByText('Guardado en este navegador').waitFor()
  await p.waitForTimeout(450) // la escritura tiene 300 ms de demora
  await p.reload()
  assert.equal(await hoja(p).locator('h1').textContent(), 'Persona Persistente')
  assert.match(await hoja(p).getAttribute('class'), /plantilla-compacta/)
})

await escenario('datos corruptos en el almacenamiento no rompen la app', 1366, 850, async (p) => {
  await p.evaluate(() => localStorage.setItem('taller-de-cv:v2', '{esto no es json'))
  await p.reload()
  await p.getByRole('alert').filter({ hasText: 'no se pudieron leer' }).waitFor()
  assert.equal(await hoja(p).locator('h1').textContent(), 'Valentina Rojas')
})

await escenario('exportar e importar JSON', 1366, 850, async (p) => {
  await p.getByLabel('Nombre completo').fill('Marta Quiroga')
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Exportar JSON' }).click()])
  assert.equal(descarga.suggestedFilename(), 'cv-marta-quiroga.json')
  const ruta = join(tmpdir(), `taller-${Date.now()}.json`)
  await descarga.saveAs(ruta)
  const exportado = JSON.parse(await readFile(ruta, 'utf8'))
  assert.equal(exportado.version, 2)
  assert.equal(exportado.datos.nombre, 'Marta Quiroga')

  // Cambiar el nombre y volver a importar lo exportado.
  await p.getByLabel('Nombre completo').fill('Otro Nombre')
  await p.locator('input[type=file]').setInputFiles(ruta)
  await p.getByText('CV importado correctamente.').waitFor()
  assert.equal(await hoja(p).locator('h1').textContent(), 'Marta Quiroga')

  // Un archivo de la versión 1 se migra al importarlo.
  const v1 = join(tmpdir(), `taller-v1-${Date.now()}.json`)
  await writeFile(v1, JSON.stringify({ version: 1, datos: { nombre: 'Legado', experiencia: [{ puesto: 'Dev', empresa: 'Vieja SA', desde: '2019', detalle: '- Migré 3 sistemas\n- Capacité a 5 personas' }] } }))
  await p.locator('input[type=file]').setInputFiles(v1)
  await p.getByText('CV importado correctamente.').waitFor()
  assert.equal(await hoja(p).locator('li', { hasText: 'Capacité a 5 personas' }).count(), 1)

  // Archivos inválidos: mensaje claro, y el CV actual no se pierde.
  for (const [contenido, mensaje] of [['{roto', 'no es un JSON válido'], ['[1,2,3]', 'no tiene el formato'], [JSON.stringify({ version: 99, datos: {} }), 'versión más nueva']]) {
    const malo = join(tmpdir(), `taller-malo-${Date.now()}.json`)
    await writeFile(malo, contenido)
    await p.locator('input[type=file]').setInputFiles(malo)
    await p.getByRole('alert').filter({ hasText: mensaje }).waitFor()
    assert.equal(await hoja(p).locator('h1').textContent(), 'Legado')
  }
})

await escenario('idioma inglés', 1366, 850, async (p) => {
  await p.getByRole('button', { name: 'EN', exact: true }).click()
  assert.deepEqual(await titulosDeLaHoja(p), ['Summary', 'Experience', 'Education', 'Skills', 'Projects', 'Languages'])
  assert.equal(await p.evaluate(() => document.documentElement.lang), 'en')
  assert.ok(await p.getByRole('button', { name: 'Export JSON' }).isVisible())
})

await escenario('accesibilidad en escritorio (axe) y teclado', 1366, 850, async (p) => {
  await accesibilidad(p, 'contenido')
  for (const [pestana, etiqueta] of [['Diseño', 'diseño'], ['Revisión', 'revisión']]) {
    await p.getByRole('tab', { name: pestana }).click()
    await accesibilidad(p, etiqueta)
  }
  // Las pestañas se recorren con flechas.
  await p.getByRole('tab', { name: 'Contenido' }).click()
  await p.getByRole('tab', { name: 'Contenido' }).focus()
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.getByRole('tab', { name: 'Diseño' }).getAttribute('aria-selected'), 'true')
  await p.keyboard.press('End')
  assert.equal(await p.getByRole('tab', { name: 'Revisión' }).getAttribute('aria-selected'), 'true')
  // Con un color de acento claro, el texto de la hoja se oscurece hasta ser legible.
  await p.getByRole('tab', { name: 'Diseño' }).click()
  await p.locator('input[type=color]').fill('#ffee00')
  const aplicado = await hoja(p).evaluate((el) => getComputedStyle(el).getPropertyValue('--acento').trim())
  assert.notEqual(aplicado, '#ffee00')
  await p.getByText('Se oscurece un poco').waitFor()
  await accesibilidad(p, 'color claro')
})

await escenario('impresión: solo la hoja, texto real, A4', 1366, 850, async (p) => {
  await p.emulateMedia({ media: 'print' })
  for (const selector of ['.barra', '.editor-col', '.vista-cabecera']) assert.equal(await p.locator(selector).isVisible(), false, `${selector} visible al imprimir`)
  assert.ok(await hoja(p).isVisible())
  const ruta = join(tmpdir(), `taller-${Date.now()}.pdf`)
  await p.pdf({ path: ruta, preferCSSPageSize: true, printBackground: true })
  const pdf = await readFile(ruta)
  assert.ok(pdf.length > 5000)
  if (CAPTURAS) await writeFile(join(CAPTURAS, 'impresion.pdf'), pdf)
  assert.equal(await p.getByTestId('paginas').textContent(), '1 página')
})

await escenario('un CV largo se reparte en varias páginas', 1366, 850, async (p) => {
  await p.getByRole('tab', { name: 'Diseño' }).click()
  await p.getByRole('radio', { name: 'Clásica' }).check()
  await p.getByRole('tab', { name: 'Contenido' }).click()
  for (let i = 0; i < 6; i++) await p.getByRole('button', { name: '+ Agregar puesto' }).click()
  const campos = p.getByLabel('Puesto', { exact: true })
  const logros = p.getByLabel('Logros (uno por línea)')
  const total = await campos.count()
  for (let i = 2; i < total; i++) {
    await campos.nth(i).fill(`Puesto número ${i}`)
    await logros.nth(i).fill(Array.from({ length: 5 }, (_, k) => `Logro ${k + 1} del puesto ${i} con 20% de mejora`).join('\n'))
  }
  const texto = await p.getByTestId('paginas').textContent()
  assert.match(texto, /^[2-9] páginas$/)
  await p.getByRole('tab', { name: 'Revisión' }).click()
  assert.equal(await p.locator('[data-codigo="paginas_varias"].aviso').count(), 1)
})

await escenario('teléfono (360 px): sin desborde y con selector de vista', 360, 740, async (p) => {
  await sinOverflow(p)
  assert.equal(await p.locator('.vista-col').isVisible(), false)
  await accesibilidad(p, 'móvil editar')
  await capturar(p, '03-movil-editar')
  await p.getByRole('button', { name: 'Vista previa' }).click()
  assert.equal(await p.locator('.editor-col').isVisible(), false)
  await sinOverflow(p)
  // La hoja se escala para entrar en el ancho de la pantalla.
  const { derecha, ancho } = await hoja(p).evaluate((el) => ({ derecha: el.getBoundingClientRect().right, ancho: window.innerWidth }))
  assert.ok(derecha <= ancho + 1, `la hoja se sale por ${derecha - ancho}px`)
  await accesibilidad(p, 'móvil vista')
  await capturar(p, '04-movil-vista')
})

await navegador.close()
await servidor.close()
process.exit(fallas ? 1 : 0)
