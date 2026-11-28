from fastapi.testclient import TestClient

from app.main import app
from app.services import documento_service

client = TestClient(app)

DOCUMENTO_VALIDO = {
    "titulo": "Manual de ventas",
    "contenido": "Texto de prueba",
    "categoria": "Manuales",
    "departamento": "Ventas",
    "responsable": "Luis Perez",
    "fecha_creacion": "2026-01-10",
}


def test_registro_invalido_devuelve_422():
    respuesta = client.post("/api/v1/documentos", json={"titulo": "ab"})
    assert respuesta.status_code == 422


def test_registro_valido_devuelve_201(monkeypatch):
    monkeypatch.setattr(
        documento_service, "crear", lambda data: {"id": "1", **data}
    )
    respuesta = client.post("/api/v1/documentos", json=DOCUMENTO_VALIDO)
    assert respuesta.status_code == 201
    assert respuesta.json()["id"] == "1"


def test_documento_inexistente_devuelve_404(monkeypatch):
    monkeypatch.setattr(documento_service, "obtener", lambda doc_id: None)
    respuesta = client.get("/api/v1/documentos/no-existe")
    assert respuesta.status_code == 404

def test_estadisticas_devuelve_200(monkeypatch):
    resultado = {
        "total_documentos": 1,
        "version_promedio": 1.0,
        "por_categoria": [{"clave": "Manuales", "total": 1}],
        "por_departamento": [{"clave": "Ventas", "total": 1}],
        "por_tipo_documento": [],
        "por_responsable": [{"clave": "Luis Perez", "total": 1}],
        "por_etiqueta": [],
        "por_mes": [{"clave": "2026-01", "total": 1}],
    }
    monkeypatch.setattr(documento_service, "estadisticas", lambda: resultado)
    respuesta = client.get("/api/v1/estadisticas")
    assert respuesta.status_code == 200
    assert respuesta.json()["total_documentos"] == 1