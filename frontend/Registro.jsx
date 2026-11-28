import { useRef, useState } from 'react'
import { CheckCircle2, FilePlus2, LoaderCircle } from 'lucide-react'
import { registrarDocumento } from './api.js'
import { Estado } from './components.jsx'

function hoy() {
  const fecha = new Date()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

const camposObligatorios = {
  titulo: 'Ingresa un título de al menos 3 caracteres.',
  contenido: 'Ingresa el contenido del documento.',
  categoria: 'Ingresa una categoría.',
  departamento: 'Ingresa un departamento.',
  responsable: 'Ingresa el responsable.',
  fecha_creacion: 'Selecciona la fecha de creación.',
}

function Campo({ name, label, error, hint, multiline, ...props }) {
  const Control = multiline ? 'textarea' : 'input'
  const description = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ')
  return (
    <div className="form-field">
      <label htmlFor={name}>{label}{props.required && ' *'}</label>
      <Control id={name} name={name} aria-invalid={Boolean(error) || undefined} aria-describedby={description || undefined} {...props} />
      {hint && <small id={`${name}-hint`}>{hint}</small>}
      {error && <p className="field-error" id={`${name}-error`}>{error}</p>}
    </div>
  )
}

export default function Registro({ onOpen }) {
  const [state, setState] = useState({ status: 'idle' })
  const form = useRef(null)
  const pending = useRef(false)
  const errorFields = state.fields || {}

  function showErrors(message, fields) {
    setState({ status: 'error', message, fields })
    const firstField = form.current?.elements.namedItem(Object.keys(fields)[0])
    if (firstField) requestAnimationFrame(() => firstField.focus())
  }

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return

    const values = Object.fromEntries(new FormData(event.currentTarget))
    const document = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))
    const invalidFields = Object.fromEntries(Object.entries(camposObligatorios).filter(([key]) => !document[key]))
    if (document.titulo.length < 3) invalidFields.titulo = camposObligatorios.titulo
    if (Object.keys(invalidFields).length) {
      showErrors('Completa los campos marcados.', invalidFields)
      return
    }

    document.etiquetas = [...new Set(document.etiquetas.split(',').map((tag) => tag.trim()).filter(Boolean))]
    if (!document.tipo_documento) delete document.tipo_documento
    if (!document.resumen) delete document.resumen

    pending.current = true
    setState({ status: 'loading' })
    try {
      const created = await registrarDocumento(document)
      setState({ status: 'success', document: created })
    } catch (error) {
      showErrors(error.message, error.fields || {})
    } finally {
      pending.current = false
    }
  }

  return (
    <div className="secondary-page">
      <div className="page-heading">
        <span className="heading-icon"><FilePlus2 size={24} aria-hidden="true" /></span>
        <div><h1>Registrar documento</h1><p>Agrega un documento al repositorio para que pueda encontrarse en las búsquedas.</p></div>
      </div>
      {state.status === 'success' ? (
        <div className="panel receipt">
          <span className="receipt-icon"><CheckCircle2 size={28} aria-hidden="true" /></span>
          <div role="status"><h2>Documento registrado</h2><p>«{state.document.titulo}» se guardó en el repositorio.</p></div>
          <div className="receipt-actions">
            <button className="button" type="button" onClick={() => onOpen(state.document.id)}>Ver documento</button>
            <button className="button button--secondary" type="button" onClick={() => setState({ status: 'idle' })}>Registrar otro</button>
          </div>
        </div>
      ) : (
        <form className="panel registration-form" onSubmit={submit} ref={form} aria-busy={state.status === 'loading'}>
          <fieldset disabled={state.status === 'loading'}>
            <legend>Datos del documento</legend>
            <p className="form-intro">Los campos marcados con * son obligatorios.</p>
            <div className="form-grid">
              <div className="full-width"><Campo name="titulo" label="Título" required minLength={3} maxLength={200} error={errorFields.titulo} placeholder="Ej. Política de vacaciones" /></div>
              <Campo name="categoria" label="Categoría" required error={errorFields.categoria} placeholder="Ej. Políticas" />
              <Campo name="departamento" label="Departamento" required error={errorFields.departamento} placeholder="Ej. Recursos Humanos" />
              <Campo name="responsable" label="Responsable" required error={errorFields.responsable} placeholder="Ej. Ana Torres" />
              <Campo name="fecha_creacion" label="Fecha de creación" type="date" defaultValue={hoy()} required error={errorFields.fecha_creacion} />
              <Campo name="tipo_documento" label="Tipo de documento" error={errorFields.tipo_documento} placeholder="Ej. Manual" />
              <Campo name="etiquetas" label="Etiquetas" error={errorFields.etiquetas} hint="Separa las etiquetas con comas." placeholder="Ej. vacaciones, rrhh" />
              <div className="full-width"><Campo name="resumen" label="Resumen" multiline rows={2} error={errorFields.resumen} placeholder="Describe brevemente el documento" /></div>
              <div className="full-width"><Campo name="contenido" label="Contenido" multiline rows={5} required error={errorFields.contenido} placeholder="Escribe o pega el texto del documento" /></div>
            </div>
            {state.status === 'error' && <Estado type="error" title="No se pudo registrar el documento">{state.message}</Estado>}
            <div className="form-actions">
              <a className="button button--secondary" href="#buscar">Volver a búsqueda</a>
              <button className="button" type="submit">
                {state.status === 'loading' ? <LoaderCircle size={18} className="spin" /> : <FilePlus2 size={18} />}
                {state.status === 'loading' ? 'Guardando…' : 'Registrar documento'}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </div>
  )
}
