from fastapi import APIRouter, Depends, HTTPException

from ..core.security import get_current_user
from ..data import INCIDENTS
from ..schemas import Incident

router = APIRouter(prefix="/incidents", tags=["incidents"])


@router.get("", response_model=list[Incident])
def list_incidents(_user: dict[str, str] = Depends(get_current_user)) -> list[Incident]:
    return sorted(INCIDENTS, key=lambda item: item.updatedAt, reverse=True)


@router.get("/{incident_id}", response_model=Incident)
def get_incident(
    incident_id: str,
    _user: dict[str, str] = Depends(get_current_user),
) -> Incident:
    for incident in INCIDENTS:
        if incident.id == incident_id:
            return incident
    raise HTTPException(status_code=404, detail="Incident not found")
