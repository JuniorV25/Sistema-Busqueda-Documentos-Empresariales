import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarDocumentos, obtenerDocumento, registrarDocumento } from './api.js'

let fetchMock

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('consulta estadísticas en el origen configurado para FastAPI', async () => {
  vi.stubEnv('VITE_API_URL', 'http://127.0.0.1:18000/')
  vi.resetModules()
  const { obtenerEstadisticas } = await import('./api.js')
  const data = { total_documentos: 1, version_promedio: 2, por_categoria: [{ clave: 'Manual', total: 1 }] }
  const controller = new AbortController()
  fetchMock.mockResolvedValue(Response.json(data))

  await expect(obtenerEstadisticas(controller.signal)).resolves.toEqual(data)
  expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:18000/api/v1/estadisticas', {
    headers: { Accept: 'application/json' }, signal: controller.signal,
  })
})

describe('API de documentos', () => {
  it('envía la búsqueda combinada, omite campos vacíos y conserva la paginación', async () => {
    const data = { total: 0, pagina: 2, tamano: 10, resultados: [] }
    const controller = new AbortController()
    fetchMock.mockResolvedValue(Response.json(data))

    await expect(buscarDocumentos({
      q: '  orden de compra ', categoria: 'Políticas', responsable: 'Ana Torres',
      fecha_desde: '', fecha_hasta: '2026-11-30',
    }, 2, controller.signal)).resolves.toEqual(data)

    const [url, request] = fetchMock.mock.calls[0]
    const endpoint = new URL(url)
    expect(endpoint.pathname).toBe('/api/v1/documentos/buscar')
    expect(Object.fromEntries(endpoint.searchParams)).toEqual({
      pagina: '2', tamano: '10', q: 'orden de compra', categoria: 'Políticas',
      responsable: 'Ana Torres', fecha_hasta: '2026-11-30',
    })
    expect(request.signal).toBe(controller.signal)
  })

  it('registra el documento con los campos del esquema vigente', async () => {
    const document = {
      titulo: 'Manual de compras', contenido: 'Proceso de compras',
      categoria: 'Manuales', departamento: 'Logística', responsable: 'Ana Torres',
      fecha_creacion: '2026-11-12', etiquetas: ['compras'],
    }
    fetchMock.mockResolvedValue(Response.json({ id: 'a1', ...document }, { status: 201 }))

    await expect(registrarDocumento(document)).resolves.toMatchObject({ id: 'a1', ...document })
    const [url, request] = fetchMock.mock.calls[0]
    expect(new URL(url).pathname).toBe('/api/v1/documentos')
    expect(request.method).toBe('POST')
    expect(request.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(request.body)).toEqual(document)
  })

  it('expone los errores de validación de FastAPI por campo', async () => {
    fetchMock.mockResolvedValue(Response.json({
      detail: [{ loc: ['body', 'titulo'], msg: 'Título inválido' }],
    }, { status: 422 }))
    await expect(registrarDocumento({})).rejects.toMatchObject({ status: 422, fields: { titulo: 'Título inválido' } })
  })

  it('conserva el mensaje de indisponibilidad que devuelve la API', async () => {
    fetchMock.mockResolvedValue(Response.json({ detail: 'Elasticsearch no disponible' }, { status: 503 }))
    await expect(buscarDocumentos({})).rejects.toMatchObject({ status: 503, message: 'Elasticsearch no disponible' })
  })

  it('distingue un fallo de red de una cancelación', async () => {
    const cancelled = new DOMException('Cancelada', 'AbortError')
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockRejectedValueOnce(cancelled)
    await expect(obtenerDocumento('a/b')).rejects.toMatchObject({ status: 0 })
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/api/v1/documentos/a%2Fb')
    await expect(obtenerDocumento('a1')).rejects.toBe(cancelled)
  })

  it('rechaza una respuesta de búsqueda incompleta', async () => {
    fetchMock.mockResolvedValue(Response.json({ total: 4 }))
    await expect(buscarDocumentos({})).rejects.toThrow('formato de búsqueda inesperado')
  })
})
