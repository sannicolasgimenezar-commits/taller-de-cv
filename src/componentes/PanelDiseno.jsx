import { useState } from 'react'
import { alternarSeccion, moverSeccion } from '../logica/edicion.js'
import { contraste, esHex } from '../logica/color.js'
import { ACENTOS, PLANTILLAS } from '../logica/modelo.js'

/** Botón de dos pasos para acciones que reemplazan el trabajo de la persona. */
function ConConfirmacion({ etiqueta, t, alConfirmar }) {
  const [pidiendo, setPidiendo] = useState(false)
  if (!pidiendo) return <button type="button" onClick={() => setPidiendo(true)}>{etiqueta}</button>
  return (
    <span className="confirmar" role="group" aria-label={etiqueta}>
      <span>{t.diseno.confirmar}</span>
      <button type="button" className="peligro" onClick={() => { setPidiendo(false); alConfirmar() }}>{t.diseno.si}</button>
      <button type="button" onClick={() => setPidiendo(false)}>{t.diseno.no}</button>
    </span>
  )
}

export function PanelDiseno({ cv, setCv, t, alCargarEjemplo, alVaciar }) {
  const baja = esHex(cv.acento) && contraste(cv.acento) < 4.5
  return (
    <div className="panel">
      <section className="grupo-diseno" aria-labelledby="h-plantilla">
        <h3 id="h-plantilla">{t.diseno.plantilla}</h3>
        <div className="opciones" role="radiogroup" aria-labelledby="h-plantilla">
          {PLANTILLAS.map((p) => (
            <label key={p} className={`opcion plantilla-${p}${cv.plantilla === p ? ' activa' : ''}`}>
              <input type="radio" name="plantilla" value={p} checked={cv.plantilla === p} onChange={() => setCv((c) => ({ ...c, plantilla: p }))} />
              <span className="miniatura" aria-hidden="true"><i /><i /><i /></span>
              <span>{t.plantillas[p]}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="grupo-diseno" aria-labelledby="h-acento">
        <h3 id="h-acento">{t.diseno.acento}</h3>
        <div className="colores" role="radiogroup" aria-labelledby="h-acento">
          {ACENTOS.map((color) => (
            <label key={color} className={`color${cv.acento === color ? ' activo' : ''}`} style={{ '--c': color }}>
              <input type="radio" name="acento" value={color} checked={cv.acento === color} onChange={() => setCv((c) => ({ ...c, acento: color }))} />
              <span className="visually-hidden">{color}</span>
            </label>
          ))}
          <label className="color-libre">
            <span>{t.diseno.acentoPersonal}</span>
            <input type="color" value={cv.acento} onChange={(e) => setCv((c) => ({ ...c, acento: e.target.value.toLowerCase() }))} />
          </label>
        </div>
        {baja && <p className="nota">{t.diseno.acentoAjustado}</p>}
      </section>

      <section className="grupo-diseno" aria-labelledby="h-orden">
        <h3 id="h-orden">{t.diseno.orden}</h3>
        <ol className="orden">
          {cv.orden.map((s, i) => (
            <li key={s}>
              <label className="visible">
                <input type="checkbox" checked={!cv.ocultas.includes(s)} onChange={() => setCv((c) => alternarSeccion(c, s))} />
                <span>{t.secciones[s]}</span>
                <span className="visually-hidden"> — {t.diseno.visible}</span>
              </label>
              <span className="acciones-entrada">
                <button type="button" className="chico" disabled={i === 0} aria-label={`${t.diseno.subirSeccion}: ${t.secciones[s]}`} onClick={() => setCv((c) => moverSeccion(c, s, -1))}>↑</button>
                <button type="button" className="chico" disabled={i === cv.orden.length - 1} aria-label={`${t.diseno.bajarSeccion}: ${t.secciones[s]}`} onClick={() => setCv((c) => moverSeccion(c, s, 1))}>↓</button>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grupo-diseno" aria-labelledby="h-datos">
        <h3 id="h-datos">{t.diseno.datos}</h3>
        <div className="acciones-datos">
          <ConConfirmacion etiqueta={t.diseno.cargarEjemplo} t={t} alConfirmar={alCargarEjemplo} />
          <ConConfirmacion etiqueta={t.diseno.vaciar} t={t} alConfirmar={alVaciar} />
        </div>
      </section>
    </div>
  )
}
