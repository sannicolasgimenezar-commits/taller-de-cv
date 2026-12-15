import { useId } from 'react'

/** Campo de formulario con etiqueta asociada. `filas` lo convierte en área de texto. */
export function Campo({ etiqueta, valor, alCambiar, filas, tipo = 'text', autoCompletar, ...resto }) {
  const id = useId()
  const comun = { id, value: valor, onChange: (e) => alCambiar(e.target.value), autoComplete: autoCompletar, ...resto }
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      {filas ? <textarea rows={filas} {...comun} /> : <input type={tipo} {...comun} />}
    </div>
  )
}
