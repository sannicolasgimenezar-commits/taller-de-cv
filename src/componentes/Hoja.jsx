import { legibleSobreBlanco } from '../logica/color.js'
import { contacto, puntosDe, seccionesVisibles } from '../logica/modelo.js'

// Un puesto sin fecha de fin sigue vigente ("Actualidad"); un estudio sin fecha de fin solo muestra el inicio.
const periodo = (e, finPorDefecto = '') => {
  const desde = e.desde.trim()
  const hasta = e.hasta.trim() || (desde ? finPorDefecto : '')
  return [desde, hasta].filter(Boolean).join(' – ')
}

const lleno = (e, ...campos) => campos.some((c) => String(e[c]).trim())

function Seccion({ id, titulo, children }) {
  return (
    <section className="hoja-seccion" aria-labelledby={`hoja-${id}`}>
      <h2 id={`hoja-${id}`}>{titulo}</h2>
      {children}
    </section>
  )
}

/** La hoja del currículum. Solo texto semántico: así el PDF sale con texto seleccionable y legible por un ATS. */
export function Hoja({ cv, t }) {
  const d = cv.datos
  const datosContacto = contacto(cv)
  const titulos = t.secciones

  const cuerpo = {
    resumen: () => <p className="resumen">{d.resumen.trim()}</p>,
    experiencia: () =>
      d.experiencia.filter((e) => lleno(e, 'puesto', 'empresa')).map((e) => (
        <article key={e.id} className="item">
          <header>
            <h3>{[e.puesto, e.empresa].map((v) => v.trim()).filter(Boolean).join(' — ')}</h3>
            <span className="periodo">{periodo(e, t.hoja.presente)}</span>
          </header>
          {puntosDe(e).length > 0 && <ul>{puntosDe(e).map((p, i) => <li key={i}>{p}</li>)}</ul>}
        </article>
      )),
    educacion: () =>
      d.educacion.filter((e) => lleno(e, 'titulo', 'institucion')).map((e) => (
        <article key={e.id} className="item">
          <header>
            <h3>{[e.titulo, e.institucion].map((v) => v.trim()).filter(Boolean).join(' — ')}</h3>
            <span className="periodo">{periodo(e)}</span>
          </header>
          {e.nota.trim() && <p>{e.nota.trim()}</p>}
        </article>
      )),
    habilidades: () => (
      <dl className="habilidades">
        {d.habilidades.filter((e) => lleno(e, 'items')).map((e) => (
          <div key={e.id}>
            {e.grupo.trim() && <dt>{e.grupo.trim()}</dt>}
            <dd>{e.items.trim()}</dd>
          </div>
        ))}
      </dl>
    ),
    proyectos: () =>
      d.proyectos.filter((e) => lleno(e, 'nombre')).map((e) => (
        <article key={e.id} className="item">
          <header>
            <h3>{e.nombre.trim()}</h3>
            {e.enlace.trim() && <span className="periodo">{e.enlace.trim()}</span>}
          </header>
          {e.descripcion.trim() && <p>{e.descripcion.trim()}</p>}
        </article>
      )),
    idiomas: () => (
      <ul className="idiomas">
        {d.idiomas.filter((e) => lleno(e, 'idioma')).map((e) => (
          <li key={e.id}>{[e.idioma.trim(), e.nivel.trim()].filter(Boolean).join(' · ')}</li>
        ))}
      </ul>
    ),
  }

  return (
    <article className={`hoja plantilla-${cv.plantilla}`} style={{ '--acento': legibleSobreBlanco(cv.acento) }} lang={cv.idioma} data-testid="hoja">
      <header className="hoja-cabecera">
        <h1>{d.nombre.trim() || ' '}</h1>
        {d.titulo.trim() && <p className="hoja-titulo">{d.titulo.trim()}</p>}
        {datosContacto.length > 0 && (
          <ul className="hoja-contacto">
            {datosContacto.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        )}
      </header>
      {seccionesVisibles(cv).map((s) => (
        <Seccion key={s} id={s} titulo={titulos[s]}>{cuerpo[s]()}</Seccion>
      ))}
    </article>
  )
}
