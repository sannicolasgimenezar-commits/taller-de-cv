import { useMemo } from 'react'
import { revisar } from '../logica/ats.js'

const ORDEN = { error: 0, aviso: 1, ok: 2 }

export function PanelRevision({ cv, t, paginas }) {
  const { puntaje, hallazgos, palabras } = useMemo(() => revisar(cv, { paginas }), [cv, paginas])
  const ordenados = [...hallazgos].sort((a, b) => ORDEN[a.nivel] - ORDEN[b.nivel])
  const tono = puntaje >= 85 ? 'alto' : puntaje >= 60 ? 'medio' : 'bajo'

  return (
    <div className="panel">
      <h3 className="titulo-panel">{t.revision.titulo}</h3>
      <p className="nota">{t.revision.ayuda}</p>
      <div className={`puntaje ${tono}`}>
        <div className="medidor" role="meter" aria-label={t.revision.puntaje} aria-valuemin={0} aria-valuemax={100} aria-valuenow={puntaje} aria-valuetext={`${puntaje} ${t.revision.sobre}`}>
          <span style={{ width: `${puntaje}%` }} />
        </div>
        <p>
          <strong data-testid="puntaje">{puntaje}</strong> <span>{t.revision.sobre}</span>
          <span className="palabras"> · {t.revision.palabras(palabras)}</span>
        </p>
      </div>
      <ul className="hallazgos">
        {ordenados.map((h) => (
          <li key={h.codigo} className={`hallazgo ${h.nivel}`} data-codigo={h.codigo}>
            <span className="etiqueta-nivel">{t.revision.niveles[h.nivel]}</span>
            <span>{t.ats[h.codigo](h.datos ?? {})}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
