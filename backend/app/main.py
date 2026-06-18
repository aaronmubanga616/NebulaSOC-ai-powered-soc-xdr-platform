from dotenv import load_dotenv

load_dotenv()

from app.api.storage import router as storage_router
from app.api.ingestion import router as ingestion_router
from fastapi import FastAPI
from app.api.detections import router as detections_router
from fastapi.middleware.cors import CORSMiddleware
from app.api.detections import router as detections_router

from .core.config import get_settings
from .routes import alerts, auth, incidents, operations
from .websocket import router as websocket_router

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.2.1",
    description="NebulaSOC development API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(alerts.router, prefix="/api/v1")
app.include_router(incidents.router, prefix="/api/v1")
app.include_router(operations.router, prefix="/api/v1")
app.include_router(websocket_router)


app.include_router(
    detections_router,
    prefix="/api/v1/detections",
    tags=["detections"],
)

app.include_router(
    ingestion_router,
    prefix="/api/v1/ingestion",
    tags=["ingestion"],
)

app.include_router(
    storage_router,
    prefix="/api/v1/storage",
    tags=["storage"],
)

@app.get("/health", tags=["default"])
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "service": settings.app_name,
        "cors_origins": settings.cors_origin_list,
    }



