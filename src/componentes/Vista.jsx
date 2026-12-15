import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Hoja } from './Hoja.jsx'

// A4 a 96 dpi. Los márgenes de la hoja (14 mm arriba y abajo) coinciden con los de @page al imprimir.
const ANCHO = 793.7
const ALTO_PAGINA = 1122.5
const MARGEN_VERTICAL = 52.9
const CONTENIDO_POR_PAGINA = ALTO_PAGINA - 2 * MARGEN_VERTICAL

export const paginasPara = (altoHoja) => Math.max(1, Math.ceil((altoHoja - 2 * MARGEN_VERTICAL - 1) / CONTENIDO_POR_PAGINA))

export function Vista({ cv, t, alMedirPaginas }) {
  const marco = useRef(null)
  const hoja = useRef(null)
  const [medidas, setMedidas] = useState({ escala: 1, alto: ALTO_PAGINA })

  useLayoutEffect(() => {
    const medir = () => {
      const ancho = marco.current?.clientWidth ?? 0
      if (!ancho || !hoja.current) return // el panel está oculto (vista móvil de edición): se mide al mostrarse
      const escala = Math.min(1, ancho / ANCHO)
      const alto = hoja.current.offsetHeight
      setMedidas((m) => (m.escala === escala && m.alto === alto ? m : { escala, alto }))
    }
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(marco.current)
    observador.observe(hoja.current)
    return () => observador.disconnect()
  }, [])

  const paginas = paginasPara(medidas.alto)
  useEffect(() => alMedirPaginas?.(paginas), [paginas, alMedirPaginas])

  return (
    <section className="vista-col" aria-label={t.vista.titulo} tabIndex={0}>
      <div className="vista-cabecera">
        <h2>{t.vista.titulo}</h2>
        <span className="insignia" data-testid="paginas">{t.vista.paginas(paginas)}</span>
      </div>
      <div className="marco" ref={marco} style={{ height: medidas.alto * medidas.escala }}>
        <div className="escala" ref={hoja} style={{ transform: `scale(${medidas.escala})` }}>
          <Hoja cv={cv} t={t} />
        </div>
      </div>
    </section>
  )
}
