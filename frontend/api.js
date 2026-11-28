const apiUrl = (import.meta.env.VITE_API_URL?.trim() || 'http://127.0.0.1:8000')
  .replace(/\/+$/, '')
const documentos = '/api/v1/documentos'

export class ApiError extends Error {
  constructor(message, status, fields = {}, options) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: { Accept: 'application/json', ...options.headers },
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('No se pudo conectar con la API. Verifica que el backend esté iniciado.', 0, {}, { cause: error })
  }

  const data = await response.json().catch((error) => {
    if (error.name === 'AbortError') throw error
    return null
  })
  if (response.ok && data !== null) return data

  if (response.status === 422 && Array.isArray(data?.detail)) {
    const fields = Object.fromEntries(
      data.detail.map(({ loc, msg }) => [loc.at(1), msg]),
    )
    throw new ApiError('Revisa los datos ingresados e inténtalo nuevamente.', 422, fields)
  }

  const detail = typeof data?.detail === 'string' ? data.detail : ''
  const message = response.ok
    ? 'La API devolvió una respuesta inválida.'
    : detail || `No se pudo completar la operación (HTTP ${response.status}).`
  throw new ApiError(message, response.status)
}

export async function buscarDocumentos(filtros, pagina = 1, signal) {
  const params = new URLSearchParams({ pagina, tamano: 10 })
  for (const [campo, valor] of Object.entries(filtros)) {
    if (valor.trim()) params.set(campo, valor.trim())
  }
  const data = await request(`${documentos}/buscar?${params}`, { signal })
  if (!Array.isArray(data.resultados) || !Number.isInteger(data.total)
    || !Number.isInteger(data.pagina) || !Number.isInteger(data.tamano) || data.tamano < 1) {
    throw new ApiError('La API devolvió un formato de búsqueda inesperado.', 200)
  }
  return data
}

export function obtenerDocumento(id, signal) {
  return request(`${documentos}/${encodeURIComponent(id)}`, { signal })
}

export function obtenerEstadisticas(signal) {
  return request('/api/v1/estadisticas', { signal })
}

export function registrarDocumento(documento) {
  return request(documentos, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(documento),
  })
}
