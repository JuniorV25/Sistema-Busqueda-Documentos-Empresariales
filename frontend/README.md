# Frontend de gestión documental

Interfaz web del Grupo 1, implementada con React y Vite para el rol de Junior Manuel Vergara Lopez. Permite buscar, filtrar y registrar documentos, revisar su contenido y consultar estadísticas mediante la API REST de FastAPI.

## Instalación y ejecución

Usa Node.js LTS y npm. El proyecto admite Node.js 22.13 o posterior de la serie 22 y Node.js 24 en adelante. La rama de integración continua usa Node.js 22.

Desde la raíz del repositorio, abre PowerShell y ejecuta:

```powershell
cd frontend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Abre `http://localhost:5173`. Vite usa ese origen para coincidir con CORS del backend. Conserva `localhost` en la dirección del navegador. Si cambias el host o el puerto del frontend, incluye el nuevo origen en `CORS_ORIGINS` del backend.

`VITE_API_URL` es la URL base de FastAPI, sin `/api/v1` al final. La predeterminada es `http://127.0.0.1:8000`. Reinicia Vite después de cambiar `.env`. Para una compilación, define este valor antes de ejecutar `npm run build`.

## Arranque de la API y el índice

Para la primera ejecución de una copia nueva, inicia Docker Desktop. Desde la raíz del repositorio, levanta Elasticsearch e inicializa el índice si todavía no existe:

```powershell
docker compose up -d --wait elasticsearch
curl.exe --head http://localhost:9200/documentos_empresariales
# Si el comando anterior devuelve HTTP 404:
curl.exe --fail-with-body -X PUT http://localhost:9200/documentos_empresariales -H "Content-Type: application/json" --data-binary "@elasticsearch/mappings/documentos_mapping.json"
```

En otra terminal, inicia FastAPI con Python 3.12 desde la raíz del repositorio:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`http://127.0.0.1:8000/health` comprueba la conexión a Elasticsearch. `http://127.0.0.1:8000/docs` muestra el contrato HTTP de la API.

## Pantallas y contrato actual

| Pantalla | API | Comportamiento |
| --- | --- | --- |
| Búsqueda | `GET /api/v1/documentos/buscar` | Texto libre, filtros combinables por categoría, responsable y fecha, y paginación de 10 resultados. Una consulta en blanco lista el repositorio. |
| Detalle | `GET /api/v1/documentos/{id}` | Contenido completo y metadatos del resultado seleccionado. |
| Registro | `POST /api/v1/documentos` | Valida los campos obligatorios, envía `fecha_creacion` en formato `AAAA-MM-DD` y muestra la confirmación de FastAPI. |
| Estadísticas | `GET /api/v1/estadisticas` | Total de documentos, versión promedio y distribuciones por mes, categoría, departamento, tipo de documento, responsable y etiqueta. |

La búsqueda de texto sigue `q` tal como lo implementa FastAPI mediante `multi_match`. Puedes escribir varias palabras o una frase. La coincidencia de una frase exacta requiere que el backend exponga ese modo. Categoría y responsable son coincidencias exactas, incluidas mayúsculas y tildes. El rango se aplica a `fecha_creacion` e incluye ambos extremos.

`Busqueda.jsx`, `Registro.jsx` y `Estadisticas.jsx` son las páginas. `components.jsx` contiene el diseño común y el detalle. `api.js` centraliza las llamadas REST. React se comunica únicamente con FastAPI.

## Compilación y validación

Desde `frontend`:

```powershell
npm run lint
npm run test -- --run
npm run build
npm run preview
```

La compilación se genera en `dist/`. Detén `npm run dev` antes de usar `npm run preview`, ya que ambos usan el puerto 5173.

Para la demostración, registra un documento ficticio y búscalo por una palabra de su título. Aplica la categoría, el responsable y una fecha que coincidan. Abre el resultado y verifica su contenido. Cambia la búsqueda por un texto sin coincidencias para ver el estado vacío. Si la API está detenida, la búsqueda muestra un error y permite reintentar.

Abre **Estadísticas** desde el menú. La línea muestra la evolución mensual, las columnas comparan departamentos y el gráfico circular muestra la proporción por categoría. Los tipos y responsables tienen sus conteos en listas, y cada etiqueta muestra su propio total. Puedes contrastar los valores con `GET /api/v1/estadisticas` desde la documentación de FastAPI. Si el índice está vacío, la pantalla muestra 0 documentos y la versión promedio como «Sin datos». Si una distribución está vacía, su panel lo indica. Si falla la conexión, la opción **Reintentar** vuelve a solicitar los datos.

## Evidencia

Se verificaron en Edge el registro, la búsqueda del documento recién indexado, los filtros combinados, la paginación, el detalle y el estado vacío con FastAPI y Elasticsearch 8.15 en un contenedor aislado. También se comprobaron la validación de campos y fechas, el estado de carga y el reintento tras una respuesta HTTP 503 simulada. ESLint, las seis pruebas del cliente API y la compilación de Vite finalizaron correctamente.

- [Búsqueda de documentos con datos ficticios](../docs/evidencias/23_evidencia-busqueda.png)
- [Formulario de registro con datos ficticios](../docs/evidencias/25_evidencia-registro.png)
- [Vista móvil de una búsqueda sin coincidencias](../docs/evidencias/24_evidencia-movil.png)
- [Panel de estadísticas con 14 documentos ficticios](evidencia-estadisticas.png)

Las seis distribuciones del panel se contrastaron en Edge con la respuesta de FastAPI y Elasticsearch 8.15. También se verificaron los estados de carga y vacío, el reintento ante un error HTTP 503 simulado y el diseño móvil.
