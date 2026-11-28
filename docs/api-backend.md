# Documentación del backend (API REST)

Autor: Jeffri Urcia, responsable de Backend y API REST.

Esta es la documentación de la API que desarrollé con FastAPI. Sirve para que el resto del equipo, sobre todo Junior con el frontend, sepa qué direcciones tiene la API y qué datos enviar y recibir. También se puede ver y probar en http://127.0.0.1:8000/docs cuando la API está encendida.

Los campos coinciden con el mapping definitivo de Cristhian (elasticsearch/mappings/documentos_mapping.json). Probé todos los endpoints contra Elasticsearch real.

## Cómo encender la API

Primero hay que tener Elasticsearch encendido (docker compose up -d) y el índice creado con el mapping. Después:

    cd backend
    .\.venv\Scripts\Activate.ps1
    uvicorn app.main:app --reload

La API queda en http://127.0.0.1:8000

## Endpoints

| Método | Ruta | Para qué sirve |
|---|---|---|
| GET | /health | Comprueba si la API está conectada con Elasticsearch |
| POST | /api/v1/documentos | Registra un documento nuevo |
| GET | /api/v1/documentos/buscar | Busca documentos con filtros |
| GET | /api/v1/documentos/{id} | Trae un documento por su id |
| PUT | /api/v1/documentos/{id} | Actualiza los campos que se envíen |
| DELETE | /api/v1/documentos/{id} | Elimina un documento |
| GET | /api/v1/estadisticas | Devuelve las estadísticas (agregaciones) |

## Campos de un documento

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| titulo | texto | Sí | Entre 3 y 200 caracteres |
| contenido | texto | Sí | No puede estar vacío |
| resumen | texto | No | Resumen corto del documento |
| departamento | texto | Sí | No puede estar vacío |
| categoria | texto | Sí | No puede estar vacío |
| responsable | texto | Sí | No puede estar vacío |
| tipo_documento | texto | No | Por ejemplo: Política, Manual, Informe |
| etiquetas | lista de textos | No | Si no se envía, queda vacía |
| version | entero | No | Mínimo 1. Por defecto 1 |
| fecha_creacion | fecha | No | Formato AAAA-MM-DD. Si no se envía, usa la fecha de hoy |
| fecha_modificacion | fecha | No | La completa la API: al registrar es igual a fecha_creacion y al actualizar es la fecha de hoy |

El id lo genera Elasticsearch y viene en las respuestas. No se envía al registrar.

## Ejemplos

### Registrar un documento (POST /api/v1/documentos)

Lo que se envía:

    {
      "titulo": "Política de vacaciones 2026",
      "contenido": "Los empleados tienen derecho a 30 días de vacaciones al año.",
      "resumen": "Resumen de la política de vacaciones",
      "departamento": "Recursos Humanos",
      "categoria": "Políticas",
      "responsable": "Ana Torres",
      "tipo_documento": "Política",
      "etiquetas": ["vacaciones", "rrhh"]
    }

Lo que responde (código 201):

    {
      "titulo": "Política de vacaciones 2026",
      "contenido": "Los empleados tienen derecho a 30 días de vacaciones al año.",
      "resumen": "Resumen de la política de vacaciones",
      "departamento": "Recursos Humanos",
      "categoria": "Políticas",
      "responsable": "Ana Torres",
      "tipo_documento": "Política",
      "etiquetas": ["vacaciones", "rrhh"],
      "version": 1,
      "fecha_creacion": "2026-11-28",
      "fecha_modificacion": "2026-11-28",
      "id": "KWKqAKIBBVfichO2e2XB"
    }

### Buscar documentos (GET /api/v1/documentos/buscar)

Todos los parámetros son opcionales y se pueden combinar:

| Parámetro | Qué hace |
|---|---|
| q | Busca el texto en titulo, resumen y contenido (el título pesa más) |
| categoria | Filtra por categoría (coincidencia exacta) |
| departamento | Filtra por departamento (coincidencia exacta) |
| responsable | Filtra por responsable (coincidencia exacta) |
| tipo_documento | Filtra por tipo de documento (coincidencia exacta) |
| fecha_desde | Fecha de creación mínima (AAAA-MM-DD) |
| fecha_hasta | Fecha de creación máxima (AAAA-MM-DD) |
| pagina | Número de página, empieza en 1 (por defecto 1) |
| tamano | Resultados por página, de 1 a 100 (por defecto 10) |

Los filtros de categoría, departamento, responsable y tipo_documento distinguen mayúsculas, minúsculas y tildes. Por eso el frontend debe enviar el valor tal como está guardado (por ejemplo "Políticas", no "politicas").

Ejemplo de búsqueda:

    GET /api/v1/documentos/buscar?q=vacaciones&categoria=Políticas&fecha_desde=2026-01-01&pagina=1&tamano=10

Lo que responde (código 200):

    {
      "total": 1,
      "pagina": 1,
      "tamano": 10,
      "resultados": [
        {
          "titulo": "Política de vacaciones 2026",
          "contenido": "Los empleados tienen derecho a 30 días de vacaciones al año.",
          "resumen": "Resumen de la política de vacaciones",
          "departamento": "Recursos Humanos",
          "categoria": "Políticas",
          "responsable": "Ana Torres",
          "tipo_documento": "Política",
          "etiquetas": ["vacaciones", "rrhh"],
          "version": 1,
          "fecha_creacion": "2026-11-28",
          "fecha_modificacion": "2026-11-28",
          "id": "KWKqAKIBBVfichO2e2XB"
        }
      ]
    }

Si no encuentra nada, responde con "total": 0 y "resultados": []. El frontend debe mostrar el estado vacío.

### Ver un documento (GET /api/v1/documentos/{id})

Responde (código 200) con el documento completo, igual que en el registro.

### Actualizar un documento (PUT /api/v1/documentos/{id})

Solo se envían los campos que se quieren cambiar:

    { "categoria": "Normativas" }

Responde (código 200) con el documento completo ya actualizado. La API actualiza sola fecha_modificacion.

### Eliminar un documento (DELETE /api/v1/documentos/{id})

Responde con código 204, sin contenido.

### Estadísticas (GET /api/v1/estadisticas)

No recibe parámetros. Usa las agregaciones de José David (elasticsearch/queries/07_agregaciones.json). Responde (código 200):

    {
      "total_documentos": 4,
      "version_promedio": 1.0,
      "por_categoria": [{"clave": "Políticas", "total": 1}],
      "por_departamento": [{"clave": "Finanzas", "total": 2}],
      "por_tipo_documento": [{"clave": "Política", "total": 1}],
      "por_responsable": [{"clave": "Ana Torres", "total": 2}],
      "por_etiqueta": [{"clave": "vacaciones", "total": 1}],
      "por_mes": [{"clave": "2026-11", "total": 4}]
    }

Cada lista tiene objetos con "clave" (el valor) y "total" (cantidad de documentos). Cada lista devuelve como máximo 10 elementos. Si no hay documentos, las listas vienen vacías y version_promedio es null.

### Comprobar la conexión (GET /health)

Si Elasticsearch está encendido, responde (código 200):

    { "estado": "ok", "elasticsearch": "conectado" }

## Errores que puede devolver

| Código | Cuándo pasa | Respuesta |
|---|---|---|
| 404 | El documento no existe | {"detail": "Documento no encontrado"} |
| 422 | Faltan campos o hay datos inválidos | FastAPI indica cuál campo está mal |
| 503 | Elasticsearch está apagado o no responde | {"detail": "No se pudo conectar con Elasticsearch"} |

En GET /health, si Elasticsearch no responde, el 503 trae {"detail": "Elasticsearch no disponible"}.

## CORS

Dejé permitido el origen http://localhost:5173, que es donde corre React con Vite. Si hace falta otro, se cambia en la variable CORS_ORIGINS del archivo .env.