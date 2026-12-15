import { actualizarEntrada, agregarEntrada, moverEntrada, quitarEntrada } from '../logica/edicion.js'
import { Campo } from './Campo.jsx'

const resumenDe = {
  experiencia: (e) => [e.puesto, e.empresa].filter(Boolean).join(' · '),
  educacion: (e) => [e.titulo, e.institucion].filter(Boolean).join(' · '),
  habilidades: (e) => e.grupo,
  proyectos: (e) => e.nombre,
  idiomas: (e) => e.idioma,
}

/** Formulario de una entrada según su sección. `cambiar(cambios)` actualiza solo esa entrada. */
function Formulario({ seccion, entrada, cambiar, t }) {
  const c = t.campos
  if (seccion === 'experiencia') {
    return (
      <>
        <div className="fila">
          <Campo etiqueta={c.puesto} valor={entrada.puesto} alCambiar={(puesto) => cambiar({ puesto })} />
          <Campo etiqueta={c.empresa} valor={entrada.empresa} alCambiar={(empresa) => cambiar({ empresa })} />
        </div>
        <div className="fila">
          <Campo etiqueta={c.desde} valor={entrada.desde} alCambiar={(desde) => cambiar({ desde })} placeholder="2023" />
          <Campo etiqueta={c.hasta} valor={entrada.hasta} alCambiar={(hasta) => cambiar({ hasta })} placeholder={t.hoja.presente} />
        </div>
        <Campo etiqueta={c.puntos} filas={4} valor={entrada.puntos.join('\n')} alCambiar={(v) => cambiar({ puntos: v.split('\n') })} />
      </>
    )
  }
  if (seccion === 'educacion') {
    return (
      <>
        <div className="fila">
          <Campo etiqueta={c.carrera} valor={entrada.titulo} alCambiar={(titulo) => cambiar({ titulo })} />
          <Campo etiqueta={c.institucion} valor={entrada.institucion} alCambiar={(institucion) => cambiar({ institucion })} />
        </div>
        <div className="fila">
          <Campo etiqueta={c.desde} valor={entrada.desde} alCambiar={(desde) => cambiar({ desde })} />
          <Campo etiqueta={c.hasta} valor={entrada.hasta} alCambiar={(hasta) => cambiar({ hasta })} />
        </div>
        <Campo etiqueta={c.nota} valor={entrada.nota} alCambiar={(nota) => cambiar({ nota })} />
      </>
    )
  }
  if (seccion === 'habilidades') {
    return (
      <>
        <Campo etiqueta={c.grupo} valor={entrada.grupo} alCambiar={(grupo) => cambiar({ grupo })} />
        <Campo etiqueta={c.items} filas={2} valor={entrada.items} alCambiar={(items) => cambiar({ items })} />
      </>
    )
  }
  if (seccion === 'proyectos') {
    return (
      <>
        <div className="fila">
          <Campo etiqueta={c.proyecto} valor={entrada.nombre} alCambiar={(nombre) => cambiar({ nombre })} />
          <Campo etiqueta={c.enlace} valor={entrada.enlace} alCambiar={(enlace) => cambiar({ enlace })} />
        </div>
        <Campo etiqueta={c.descripcion} filas={2} valor={entrada.descripcion} alCambiar={(descripcion) => cambiar({ descripcion })} />
      </>
    )
  }
  return (
    <div className="fila">
      <Campo etiqueta={c.idioma} valor={entrada.idioma} alCambiar={(idioma) => cambiar({ idioma })} />
      <Campo etiqueta={c.nivel} valor={entrada.nivel} alCambiar={(nivel) => cambiar({ nivel })} />
    </div>
  )
}

/** Lista de entradas de una sección con alta, baja y reordenamiento por botones (usable con teclado). */
export function Entradas({ seccion, cv, setCv, t }) {
  const lista = cv.datos[seccion]
  return (
    <div className="entradas">
      {lista.map((entrada, i) => {
        const nombre = resumenDe[seccion](entrada) || t.entrada.sinTitulo
        return (
          <fieldset key={entrada.id} className="entrada">
            <legend>{nombre}</legend>
            <Formulario seccion={seccion} entrada={entrada} t={t} cambiar={(cambios) => setCv((cv) => actualizarEntrada(cv, seccion, entrada.id, cambios))} />
            <div className="acciones-entrada" role="group" aria-label={nombre}>
              <button type="button" className="chico" disabled={i === 0} aria-label={`${t.entrada.subir}: ${nombre}`} onClick={() => setCv((cv) => moverEntrada(cv, seccion, entrada.id, -1))}>↑</button>
              <button type="button" className="chico" disabled={i === lista.length - 1} aria-label={`${t.entrada.bajar}: ${nombre}`} onClick={() => setCv((cv) => moverEntrada(cv, seccion, entrada.id, 1))}>↓</button>
              <button type="button" className="chico peligro" aria-label={`${t.entrada.quitar}: ${nombre}`} onClick={() => setCv((cv) => quitarEntrada(cv, seccion, entrada.id))}>{t.entrada.quitar}</button>
            </div>
          </fieldset>
        )
      })}
      <button type="button" className="agregar" onClick={() => setCv((cv) => agregarEntrada(cv, seccion))}>
        + {t.entrada.agregar[seccion]}
      </button>
    </div>
  )
}
