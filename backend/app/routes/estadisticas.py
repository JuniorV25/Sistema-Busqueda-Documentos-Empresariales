from fastapi import APIRouter

from app.schemas.documento import EstadisticasOut
from app.services import documento_service as service

router = APIRouter(prefix="/api/v1/estadisticas", tags=["Estadísticas"])


@router.get("", response_model=EstadisticasOut)
def obtener_estadisticas():
    return service.estadisticas()