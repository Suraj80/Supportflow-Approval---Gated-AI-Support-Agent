from fastapi import FastAPI

from app.api.v1.router import router as v1_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Initial SupportFlow v2 API scaffold.",
)
app.include_router(v1_router, prefix="/api/v1")


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    """Report process liveness; dependency health is exposed separately by Compose."""
    return {"status": "ok", "service": "supportflow-api"}
