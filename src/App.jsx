import { useCallback, useEffect, useRef, useState } from 'react'
import { PanelContenido } from './componentes/PanelContenido.jsx'
import { PanelDiseno } from './componentes/PanelDiseno.jsx'
import { PanelRevision } from './componentes/PanelRevision.jsx'
import { Vista } from './componentes/Vista.jsx'
import { cargar, guardar } from './logica/almacen.js'
import { nombreDeArchivo } from './logica/archivo.js'
import { cvEjemplo } from './logica/ejemplo.js'
import { cvVacio, ErrorImportacion, exportar, importar, normalizar } from './logica/modelo.js'
import { textosDe } from './textos.js'

const PANELES = ['contenido', 'diseno', 'revision']

function iniciar() {
  const { cv, estado } = cargar()
  return { cv: cv ?? normalizar(cvEjemplo('es')), corrupto: estado === 'corrupto' }
}

export default function App() {
  const [inicio] = useState(iniciar)
  const [cv, setCv] = useState(inicio.cv)
  const [panel, setPanel] = useState('contenido')
  const [modoMovil, setModoMovil] = useState('editar')
  const [guardado, setGuardado] = useState(true)
  const [paginas, setPaginas] = useState(1)
  const [mensaje, setMensaje] = useState(inicio.corrupto ? { tipo: 'error', clave: 'corrupto' } : null)
  const entradaArchivo = useRef(null)
  const t = textosDe(cv.idioma)

  // Guardado con pequeña demora para no escribir en cada tecla.
  useEffect(() => {
    const espera = setTimeout(() => setGuardado(guardar(cv)), 300)
    return () => clearTimeout(espera)
  }, [cv])

  useEffect(() => {
    document.documentElement.lang = cv.idioma
  }, [cv.idioma])

  // El PDF que sugiere el navegador toma el título de la pestaña.
  useEffect(() => {
    const titulo = document.title
    const antes = () => { document.title = nombreDeArchivo(cv.datos.nombre, '').replace(/\.$/, '') }
    const despues = () => { document.title = titulo }
    window.addEventListener('beforeprint', antes)
    window.addEventListener('afterprint', despues)
    return () => {
      window.removeEventListener('beforeprint', antes)
      window.removeEventListener('afterprint', despues)
    }
  }, [cv.datos.nombre])

  const cambiarIdioma = (idioma) => setCv((actual) => ({ ...actual, idioma }))

  const exportarJson = useCallback(() => {
    const enlace = document.createElement('a')
    const url = URL.createObjectURL(new Blob([exportar(cv)], { type: 'application/json' }))
    enlace.href = url
    enlace.download = nombreDeArchivo(cv.datos.nombre)
    document.body.append(enlace)
    enlace.click()
    enlace.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [cv])

  const importarArchivo = async (evento) => {
    const archivo = evento.target.files?.[0]
    evento.target.value = '' // permite volver a elegir el mismo archivo
    if (!archivo) return
    try {
      if (archivo.size > 500_000) throw new ErrorImportacion('archivo_grande')
      setCv(importar(await archivo.text()))
      setMensaje({ tipo: 'ok', clave: 'importado' })
    } catch (error) {
      setMensaje({ tipo: 'error', clave: error instanceof ErrorImportacion ? error.codigo : 'lectura' })
    }
  }

  const textoMensaje = mensaje && (mensaje.clave in t.errores ? t.errores[mensaje.clave] : t[mensaje.clave])

  const teclasPestanas = (evento) => {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
    if (paso === undefined && evento.key !== 'Home' && evento.key !== 'End') return
    evento.preventDefault()
    const actual = PANELES.indexOf(panel)
    const siguiente = evento.key === 'Home' ? 0 : evento.key === 'End' ? PANELES.length - 1 : (actual + paso + PANELES.length) % PANELES.length
    setPanel(PANELES[siguiente])
    document.getElementById(`pestana-${PANELES[siguiente]}`)?.focus()
  }

  return (
    <div className="app">
      <header className="barra">
        <div className="marca">
          <span className="logo" aria-hidden="true" />
          <div>
            <h1>{t.app}</h1>
            <p>{t.lema}</p>
          </div>
        </div>
        <div className="barra-acciones">
          <div className="idioma" role="group" aria-label={t.idiomaEtiqueta}>
            {['es', 'en'].map((id) => (
              <button key={id} type="button" aria-pressed={cv.idioma === id} onClick={() => cambiarIdioma(id)} lang={id}>{id.toUpperCase()}</button>
            ))}
          </div>
          <button type="button" onClick={() => entradaArchivo.current?.click()}>{t.acciones.importar}</button>
          <input ref={entradaArchivo} className="visually-hidden" type="file" accept="application/json,.json" tabIndex={-1} aria-label={t.acciones.importar} onChange={importarArchivo} />
          <button type="button" onClick={exportarJson}>{t.acciones.exportar}</button>
          <button type="button" className="principal" onClick={() => window.print()}>{t.acciones.imprimir}</button>
        </div>
      </header>

      <div className="estado" aria-live="polite">
        {mensaje?.tipo === 'ok' && <p className="aviso ok">{textoMensaje}</p>}
      </div>
      {mensaje?.tipo === 'error' && (
        <p className="aviso error" role="alert">
          {textoMensaje}
          <button type="button" className="chico" onClick={() => setMensaje(null)}>×<span className="visually-hidden"> Cerrar</span></button>
        </p>
      )}

      <div className="selector-movil" role="group" aria-label={t.movil.aria}>
        {['editar', 'vista'].map((m) => (
          <button key={m} type="button" aria-pressed={modoMovil === m} onClick={() => setModoMovil(m)}>{t.movil[m]}</button>
        ))}
      </div>

      <main className="cuerpo" data-modo={modoMovil}>
        <div className="editor-col">
          <div className="pestanas" role="tablist" aria-label={t.pestanas.aria} onKeyDown={teclasPestanas}>
            {PANELES.map((p) => (
              <button key={p} id={`pestana-${p}`} role="tab" type="button" aria-selected={panel === p} aria-controls={`panel-${p}`} tabIndex={panel === p ? 0 : -1} onClick={() => setPanel(p)}>
                {t.pestanas[p]}
              </button>
            ))}
          </div>
          <div id={`panel-${panel}`} role="tabpanel" aria-labelledby={`pestana-${panel}`} tabIndex={0} className="area-panel">
            {panel === 'contenido' && <PanelContenido cv={cv} setCv={setCv} t={t} />}
            {panel === 'diseno' && (
              <PanelDiseno cv={cv} setCv={setCv} t={t}
                alCargarEjemplo={() => setCv((actual) => ({ ...normalizar(cvEjemplo(actual.idioma)), plantilla: actual.plantilla, acento: actual.acento }))}
                alVaciar={() => setCv((actual) => ({ ...cvVacio(actual.idioma), plantilla: actual.plantilla, acento: actual.acento }))} />
            )}
            {panel === 'revision' && <PanelRevision cv={cv} t={t} paginas={paginas} />}
          </div>
          <p className={`guardado${guardado ? '' : ' fallo'}`} role="status">{guardado ? t.guardado : t.sinGuardar}</p>
        </div>
        <Vista cv={cv} t={t} alMedirPaginas={setPaginas} />
      </main>
    </div>
  )
}
