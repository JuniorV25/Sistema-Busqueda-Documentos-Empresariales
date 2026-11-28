import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Busqueda from './Busqueda.jsx'
import Registro from './Registro.jsx'
import Estadisticas from './Estadisticas.jsx'
import { DetalleDocumento, Layout } from './components.jsx'
import './styles.css'

function currentPage() {
  const hash = window.location.hash.slice(1)
  return hash === 'registrar' || hash === 'estadisticas' ? hash : 'buscar'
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
