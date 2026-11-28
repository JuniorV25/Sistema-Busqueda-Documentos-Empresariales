import { useEffect, useState } from 'react'
import { BarChart3, Layers3, LibraryBig } from 'lucide-react'
import { obtenerEstadisticas } from './api.js'
import { Estado } from './components.jsx'

const numberFormat = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 })
const monthFormat = new Intl.DateTimeFormat('es-PE', { month: 'short', year: '2-digit', timeZone: 'UTC' })
const categoryColors = ['#1558b6', '#2884db', '#48b6d7', '#183969', '#84aef0', '#4378c2', '#579bad', '#6173bb', '#4687a1', '#7792b8']

const grupos = [
  ['por_tipo_documento', 'Por tipo de documento'],
  ['por_responsable', 'Por responsable'],
]

function Grafico({ title, items, className = '', children }) {
  return (
    <section className={`panel stats-chart ${className}`}>
      <h2>{title}</h2>
      {items.length ? children : <p className="stats-no-data">Sin datos para esta distribución.</p>}
    </section>
  )
}

function ActividadMensual({ items }) {
  const peak = items.reduce((max, item) => Math.max(max, item.total), 1)
  const limit = Math.ceil(peak / 2) * 2
  const height = 120
  const width = items.length * 80
  const points = items.map(({ total }, index) => `${index * 80 + 40},${height - total / limit * height}`)

  return (
    <Grafico title="Documentos por mes" items={items}>
      <div className="stats-trend">
        <div className="stats-trend-axis" aria-hidden="true">
          {[limit, limit / 2, 0].map((tick) => <span key={tick}>{numberFormat.format(tick)}</span>)}
        </div>
        <div className="stats-scroll" tabIndex={items.length > 3 ? 0 : undefined} role="group" aria-label="Serie mensual">
          <div className="stats-trend-content" style={{ '--count': items.length }}>
            <div className="stats-trend-plot" aria-hidden="true">
              <svg viewBox={`0 -6 ${width} ${height + 12}`} preserveAspectRatio="none" focusable="false">
                {points.length > 1 && <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
              </svg>
              <div className="stats-trend-points">
                {items.map(({ clave, total }) => <span key={clave} style={{ '--position': `${total / limit * 100}%` }} />)}
              </div>
            </div>
            <ol className="stats-trend-values" aria-label="Documentos por mes">
              {items.map(({ clave, total }) => (
                <li key={clave}><span>{monthFormat.format(new Date(`${clave}-01T00:00:00Z`))}</span><strong>{numberFormat.format(total)}</strong></li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </Grafico>
  )
}

function Categorias({ items, total }) {
  const unlisted = total - items.reduce((sum, item) => sum + item.total, 0)
  const slices = items.map((item, index) => ({ ...item, color: categoryColors[index % categoryColors.length] }))
  if (items.length && unlisted > 0) slices.push({ clave: 'Categorías restantes', total: unlisted, color: '#c8d6ea' })
  let percent = 0
  const stops = slices.map((slice) => {
    const start = percent
    percent += slice.total / total * 100
    return `${slice.color} ${start}% ${percent}%`
  })

  return (
    <Grafico title="Por categoría" items={items}>
      <div className="stats-category">
        <div className="stats-donut" aria-hidden="true" style={{
          backgroundColor: slices[0]?.color,
          backgroundImage: stops.length > 1 ? `conic-gradient(${stops.join(', ')})` : undefined,
        }}>
          <div><strong>{numberFormat.format(total)}</strong><span>documentos</span></div>
        </div>
        <ul className="stats-legend" aria-label="Por categoría">
          {slices.map((slice) => (
            <li key={slice.color}><i aria-hidden="true" style={{ backgroundColor: slice.color }} /><span>{slice.clave}</span><strong>{numberFormat.format(slice.total)}</strong></li>
          ))}
        </ul>
      </div>
    </Grafico>
  )
}

function Departamentos({ items }) {
  const limit = items.reduce((max, item) => Math.max(max, item.total), 1)

  return (
    <Grafico title="Por departamento" items={items}>
      <div className="stats-scroll" tabIndex={items.length > 3 ? 0 : undefined} role="group" aria-label="Comparación de departamentos">
        <ul className="stats-columns" style={{ '--count': items.length }} aria-label="Por departamento">
          {items.map(({ clave, total }) => (
            <li key={clave}>
              <div className="stats-column-plot">
                <strong>{numberFormat.format(total)}</strong>
                <div aria-hidden="true" className="stats-column-bar" style={{ '--height': `${total / limit * 100}%` }} />
              </div>
              <span>{clave}</span>
            </li>
          ))}
        </ul>
      </div>
    </Grafico>
  )
}

function Distribucion({ title, items }) {
  return (
    <Grafico title={title} items={items}>
      <dl className="stats-breakdown" aria-label={title}>
        {items.map(({ clave, total }) => (
          <div key={clave}><dt>{clave}</dt><dd>{numberFormat.format(total)}</dd></div>
        ))}
      </dl>
    </Grafico>
  )
}

function Etiquetas({ items }) {
  return (
    <Grafico title="Por etiqueta" items={items}>
      <ul className="stats-tags" aria-label="Por etiqueta">
        {items.map(({ clave, total }) => (
          <li key={clave}><span>{clave}</span><strong>{numberFormat.format(total)}</strong></li>
        ))}
      </ul>
    </Grafico>
  )
}

function PanelEstadisticas({ data }) {
  return (
    <>
      <div className="stats-metrics">
        <div className="panel stats-metric">
          <span className="heading-icon"><LibraryBig size={21} aria-hidden="true" /></span>
          <dl><dt>Documentos registrados</dt><dd>{numberFormat.format(data.total_documentos)}</dd></dl>
        </div>
        <div className="panel stats-metric">
          <span className="heading-icon"><Layers3 size={21} aria-hidden="true" /></span>
          <dl><dt>Versión promedio</dt><dd>{data.version_promedio == null ? 'Sin datos' : numberFormat.format(data.version_promedio)}</dd></dl>
        </div>
      </div>
      {data.total_documentos === 0 ? (
        <div className="panel">
          <Estado type="empty" title="Aún no hay documentos">Registra un documento para empezar a ver las estadísticas.</Estado>
        </div>
      ) : (
        <div className="stats-distributions">
          <div className="stats-overview">
            <ActividadMensual items={data.por_mes} />
            <Categorias items={data.por_categoria} total={data.total_documentos} />
          </div>
          <Departamentos items={data.por_departamento} />
          {grupos.map(([key, title]) => <Distribucion key={key} title={title} items={data[key]} />)}
          <Etiquetas items={data.por_etiqueta} />
        </div>
      )}
    </>
  )
}

export default function Estadisticas() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    obtenerEstadisticas(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResult({ status: 'success', data }) },
      (error) => { if (!controller.signal.aborted) setResult({ status: 'error', message: error.message }) },
    )
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setResult({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  return (
    <div>
      <div className="page-heading">
        <span className="heading-icon"><BarChart3 size={24} aria-hidden="true" /></span>
        <div><h1>Estadísticas</h1><p>Distribución de documentos en el repositorio.</p></div>
      </div>
      {result.status === 'success' ? (
        <PanelEstadisticas data={result.data} />
      ) : (
        <div className="panel">
          {result.status === 'loading' ? (
            <Estado type="loading" title="Cargando estadísticas" />
          ) : (
            <Estado type="error" title="No se pudieron cargar las estadísticas" action="Reintentar" onAction={retry}>{result.message}</Estado>
          )}
        </div>
      )}
    </div>
  )
}
