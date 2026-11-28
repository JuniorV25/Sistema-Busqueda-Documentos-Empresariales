import { useEffect, useRef, useState } from 'react'
import { AlertCircle, BarChart3, CalendarDays, FilePlus2, FileText, FolderOpen, LoaderCircle, Search, X } from 'lucide-react'
import { obtenerDocumento } from './api.js'

const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'UTC' })

export function formatoFecha(fecha) {
  return fecha ? dateFormat.format(new Date(`${fecha}T00:00:00Z`)) : '—'
}

const links = [
  { id: 'buscar', label: 'Buscar documentos', Icon: Search },
  { id: 'registrar', label: 'Registrar documento', Icon: FilePlus2 },
  { id: 'estadisticas', label: 'Estadísticas', Icon: BarChart3 },
]

export function Layout({ page, children }) {
  return (
    <div className="shell">
      <a className="skip-link" href="#contenido-principal" onClick={(event) => {
        event.preventDefault()
        document.getElementById('contenido-principal').focus()
      }}>Ir al contenido</a>
      <aside className="sidebar">
        <a href="#buscar" className="brand" aria-label="Gestión documental, inicio">
          <span className="brand-icon"><FolderOpen size={23} /></span>
          <span>Gestión documental<small>Documentos empresariales</small></span>
        </a>
        <nav className="nav" aria-label="Navegación principal">
          {links.map(({ id, label, Icon }) => (
            <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
              <Icon size={19} aria-hidden="true" /><span>{label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <span>Repositorio documental</span>
          <a className="button button--small" href={page === 'registrar' ? '#buscar' : '#registrar'}>
            {page === 'registrar' ? <Search size={17} /> : <FilePlus2 size={17} />}
            {page === 'registrar' ? 'Buscar documentos' : 'Nuevo documento'}
          </a>
        </header>
        <main id="contenido-principal" className="main" tabIndex={-1}>{children}</main>
      </div>
    </div>
  )
}

export function Estado({ type, title, children, action, onAction }) {
  const Icon = { loading: LoaderCircle, error: AlertCircle, empty: Search, unavailable: BarChart3 }[type]
  return (
    <div className={`state state--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="state-icon"><Icon size={25} aria-hidden="true" /></span>
      <div>
        <h3>{title}</h3>
        {children && <p>{children}</p>}
      </div>
      {action && <button className="button button--secondary" type="button" onClick={onAction}>{action}</button>}
    </div>
  )
}

export function Resultado({ documento, onOpen }) {
  return (
    <li className="result">
      <span className="result-icon"><FileText size={22} aria-hidden="true" /></span>
      <div className="result-info">
        <h3><button type="button" className="text-button" onClick={() => onOpen(documento.id)}>{documento.titulo}</button></h3>
        <p className="snippet">{documento.resumen || documento.contenido}</p>
        <div className="result-meta">
          <span>{documento.departamento}</span>
          <span>{documento.responsable}</span>
          <span><CalendarDays size={14} aria-hidden="true" />{formatoFecha(documento.fecha_creacion)}</span>
        </div>
      </div>
      <span className="category">{documento.categoria}</span>
    </li>
  )
}

export function DetalleDocumento({ id, onClose }) {
  const dialog = useRef(null)
  const [result, setResult] = useState({ status: 'loading' })
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    obtenerDocumento(id, controller.signal).then(
      (document) => { if (!controller.signal.aborted) setResult({ status: 'success', document }) },
      (error) => { if (!controller.signal.aborted) setResult({ status: 'error', message: error.message }) },
    )
    return () => controller.abort()
  }, [id, retry])

  const document = result.document
  return (
    <dialog
      className="detail-dialog"
      ref={dialog}
      aria-labelledby="detail-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <div className="detail-header">
        <h2 id="detail-title">{document?.titulo || 'Detalle del documento'}</h2>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar detalle"><X size={22} /></button>
      </div>
      {result.status === 'loading' && <Estado type="loading" title="Cargando documento" />}
      {result.status === 'error' && (
        <Estado type="error" title="No se pudo abrir el documento" action="Reintentar" onAction={() => {
          setResult({ status: 'loading' })
          setRetry((count) => count + 1)
        }}>{result.message}</Estado>
      )}
      {document && (
        <div className="detail-body">
          <dl className="detail-meta">
            <div><dt>Categoría</dt><dd>{document.categoria}</dd></div>
            <div><dt>Departamento</dt><dd>{document.departamento}</dd></div>
            <div><dt>Responsable</dt><dd>{document.responsable}</dd></div>
            <div><dt>Fecha de creación</dt><dd>{formatoFecha(document.fecha_creacion)}</dd></div>
            {document.tipo_documento && <div><dt>Tipo de documento</dt><dd>{document.tipo_documento}</dd></div>}
            <div><dt>Versión</dt><dd>{document.version}</dd></div>
          </dl>
          {document.resumen && <section><h3>Resumen</h3><p>{document.resumen}</p></section>}
          <section><h3>Contenido</h3><p>{document.contenido}</p></section>
          {document.etiquetas?.length > 0 && (
            <ul className="tags" aria-label="Etiquetas">
              {document.etiquetas.map((tag, index) => <li key={`${tag}-${index}`} className="category">{tag}</li>)}
            </ul>
          )}
        </div>
      )}
    </dialog>
  )
}
