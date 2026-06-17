from fastapi import APIRouter, Depends, Query

from ..core.security import get_current_user
from ..data import ALERTS
from ..schemas import Alert

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[Alert])
def list_alerts(
    limit: int = Query(default=50, ge=1, le=200),
    _user: dict[str, str] = Depends(get_current_user),
) -> list[Alert]:
    return sorted(ALERTS, key=lambda item: item.createdAt, reverse=True)[:limit]
