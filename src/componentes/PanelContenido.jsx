import { conDatos } from '../logica/edicion.js'
import { Campo } from './Campo.jsx'
import { Entradas } from './Entradas.jsx'

const SECCIONES_CON_LISTA = ['experiencia', 'educacion', 'habilidades', 'proyectos', 'idiomas']

export function PanelContenido({ cv, setCv, t }) {
  const d = cv.datos
  const poner = (campo) => (valor) => setCv((actual) => conDatos(actual, { [campo]: valor }))
  const c = t.campos

  return (
    <div className="panel">
      <details open>
        <summary>{t.secciones.datos}</summary>
        <div className="cuerpo-seccion">
          <div className="fila">
            <Campo etiqueta={c.nombre} valor={d.nombre} alCambiar={poner('nombre')} autoCompletar="name" />
            <Campo etiqueta={c.titulo} valor={d.titulo} alCambiar={poner('titulo')} autoCompletar="organization-title" />
          </div>
          <div className="fila">
            <Campo etiqueta={c.email} tipo="email" valor={d.email} alCambiar={poner('email')} autoCompletar="email" />
            <Campo etiqueta={c.telefono} tipo="tel" valor={d.telefono} alCambiar={poner('telefono')} autoCompletar="tel" />
          </div>
          <Campo etiqueta={c.ubicacion} valor={d.ubicacion} alCambiar={poner('ubicacion')} autoCompletar="address-level2" />
          <div className="fila">
            <Campo etiqueta={c.web} valor={d.web} alCambiar={poner('web')} autoCompletar="url" />
            <Campo etiqueta={c.linkedin} valor={d.linkedin} alCambiar={poner('linkedin')} />
          </div>
          <Campo etiqueta={c.github} valor={d.github} alCambiar={poner('github')} />
        </div>
      </details>

      <details open>
        <summary>{t.secciones.resumen}</summary>
        <div className="cuerpo-seccion">
          <Campo etiqueta={c.resumen} filas={5} valor={d.resumen} alCambiar={poner('resumen')} />
          <p className="contador" aria-live="off">{d.resumen.trim().length} / 600</p>
        </div>
      </details>

      {SECCIONES_CON_LISTA.map((seccion) => (
        <details key={seccion} open={seccion === 'experiencia'}>
          <summary>
            {t.secciones[seccion]} <span className="cantidad">{d[seccion].length}</span>
          </summary>
          <div className="cuerpo-seccion">
            <Entradas seccion={seccion} cv={cv} setCv={setCv} t={t} />
          </div>
        </details>
      ))}
    </div>
  )
}
