import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, FileText, Search, SlidersHorizontal } from 'lucide-react'
import { buscarDocumentos } from './api.js'
import { Estado, Resultado } from './components.jsx'

const filtrosIniciales = { q: '', categoria: '', responsable: '', fecha_desde: '', fecha_hasta: '' }

export default function Busqueda({ onOpen }) {
  const [draft, setDraft] = useState(filtrosIniciales)
  const [request, setRequest] = useState({ filtros: filtrosIniciales, pagina: 1 })
  const [result, setResult] = useState({ status: 'loading' })
  const [dateError, setDateError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    buscarDocumentos(request.filtros, request.pagina, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ status: 'success', data }) },
      (error) => { if (!controller.signal.aborted) setResult({ status: 'error', message: error.message }) },
    )
    return () => controller.abort()
  }, [request])

  function changeField(event) {
    const { name, value } = event.target
    const next = { ...draft, [name]: value }
    setDraft(next)
    if (dateError && (!next.fecha_desde || !next.fecha_hasta || next.fecha_desde <= next.fecha_hasta)) {
      setDateError(false)
    }
  }

  function search(filtros, pagina = 1) {
    setResult({ status: 'loading' })
    setRequest({ filtros, pagina })
  }

  function applyFilters(event) {
    event.preventDefault()
    if (draft.fecha_desde && draft.fecha_hasta && draft.fecha_desde > draft.fecha_hasta) {
      setDateError(true)
      event.currentTarget.elements.fecha_hasta.focus()
      return
    }
    setDateError(false)
    search(draft)
  }

  function clearFilters() {
    const next = { ...filtrosIniciales, q: draft.q }
    setDraft(next)
    setDateError(false)
    search(next)
  }

  const data = result.data
  const query = request.filtros.q.trim()
  const pageCount = data ? Math.ceil(data.total / data.tamano) : 0
  const first = data ? (data.pagina - 1) * data.tamano + 1 : 0

  return (
    <form className="search-page" onSubmit={applyFilters} role="search" aria-label="Búsqueda de documentos">
      <div className="search-hero">
        <div className="hero-content">
          <h1>Buscar documentos</h1>
          <p>Encuentra documentos por palabras o frases del título, resumen o contenido.</p>
          <div className="search-line">
            <div className="search-field">
              <Search size={21} aria-hidden="true" />
              <input type="search" name="q" value={draft.q} onChange={changeField} aria-label="Texto de búsqueda" placeholder="Escribe una palabra o frase…" />
            </div>
            <button className="button" type="submit">Buscar</button>
          </div>
        </div>
      </div>

      <div className="search-grid">
        <section className="panel filter-panel" aria-labelledby="filter-title">
          <div className="filter-heading">
            <span className="filter-icon"><SlidersHorizontal size={19} aria-hidden="true" /></span>
            <h2 id="filter-title">Filtros</h2>
          </div>
          <div className="filter-fields">
            <label>Categoría<input name="categoria" value={draft.categoria} onChange={changeField} placeholder="Ej. Políticas" /></label>
            <label>Responsable<input name="responsable" value={draft.responsable} onChange={changeField} placeholder="Ej. Ana Torres" /></label>
            <fieldset className="date-fields">
              <legend>Fecha de creación</legend>
              <label>Desde<input type="date" name="fecha_desde" value={draft.fecha_desde} onChange={changeField} /></label>
              <label>Hasta<input type="date" name="fecha_hasta" value={draft.fecha_hasta} onChange={changeField} aria-invalid={dateError || undefined} aria-describedby={dateError ? 'date-error' : undefined} /></label>
              {dateError && <p id="date-error" className="field-error" role="alert">La fecha final debe ser igual o posterior a la inicial.</p>}
            </fieldset>
          </div>
          <div className="filter-actions">
            <button className="button button--secondary" type="submit">Aplicar filtros</button>
            <button className="text-button" type="button" onClick={clearFilters}>Limpiar filtros</button>
          </div>
        </section>

        <section className="results-section" aria-labelledby="results-title" aria-busy={result.status === 'loading'}>
          <div className="results-heading">
            <div>
              <h2 id="results-title">Resultados</h2>
              {data && (
                <p aria-live="polite">{data.total} {data.total === 1 ? 'documento encontrado' : 'documentos encontrados'}{query && <> para <strong>«{query}»</strong></>}</p>
              )}
            </div>
            <span className="heading-icon"><FileText size={20} aria-hidden="true" /></span>
          </div>
          <div className="panel result-panel">
            {result.status === 'loading' && <Estado type="loading" title="Buscando documentos" />}
            {result.status === 'error' && (
              <Estado type="error" title="No se pudo cargar la búsqueda" action="Reintentar" onAction={() => search(request.filtros, request.pagina)}>{result.message}</Estado>
            )}
            {data?.resultados.length === 0 && (
              <Estado type="empty" title="No hay documentos en esta búsqueda">Prueba con otro texto o modifica los filtros.</Estado>
            )}
            {data?.resultados.length > 0 && (
              <ul className="results-list">
                {data.resultados.map((documento) => <Resultado key={documento.id} documento={documento} onOpen={onOpen} />)}
              </ul>
            )}
            {pageCount > 1 && (
              <div className="pagination" role="group" aria-label="Paginación de resultados">
                <span>{data.resultados.length ? `${first}–${first + data.resultados.length - 1} de ${data.total}` : `Página ${data.pagina} de ${pageCount}`}</span>
                <div>
                  <button className="icon-button" type="button" aria-label="Página anterior" disabled={data.pagina <= 1} onClick={() => search(request.filtros, data.pagina - 1)}><ChevronLeft size={19} /></button>
                  <button className="icon-button" type="button" aria-label="Página siguiente" disabled={data.pagina >= pageCount} onClick={() => search(request.filtros, data.pagina + 1)}><ChevronRight size={19} /></button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </form>
  )
}
