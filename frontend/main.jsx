import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart3 } from 'lucide-react'
import Busqueda from './Busqueda.jsx'
import Registro from './Registro.jsx'
import { DetalleDocumento, Estado, Layout } from './components.jsx'
import './styles.css'

function currentPage() {
  const hash = window.location.hash.slice(1)
  return hash === 'registrar' || hash === 'estadisticas' ? hash : 'buscar'
}

function Estadisticas() {
  return (
    <div className="secondary-page">
      <div className="page-heading">
        <span className="heading-icon"><BarChart3 size={24} aria-hidden="true" /></span>
        <div><h1>Estadísticas</h1><p>Distribución de documentos en el repositorio.</p></div>
      </div>
      <div className="panel">
        <Estado type="unavailable" title="Estadísticas pendientes de integración">
          Los totales aparecerán aquí cuando la API publique el endpoint de estadísticas.
        </Estado>
      </div>
    </div>
  )
}

function App() {
  const [page, setPage] = useState(currentPage)
  const [documentId, setDocumentId] = useState(null)

  useEffect(() => {
    function navigate() {
      setPage(currentPage())
      setDocumentId(null)
      window.scrollTo(0, 0)
      document.getElementById('contenido-principal').focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  return (
    <Layout page={page}>
      {page === 'buscar' && <Busqueda onOpen={setDocumentId} />}
      {page === 'registrar' && <Registro onOpen={setDocumentId} />}
      {page === 'estadisticas' && <Estadisticas />}
      {documentId && <DetalleDocumento key={documentId} id={documentId} onClose={() => setDocumentId(null)} />}
    </Layout>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
)
