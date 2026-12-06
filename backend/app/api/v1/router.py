from fastapi import APIRouter

router = APIRouter()


@router.get("/health", tags=["health"])
async def versioned_health() -> dict[str, str]:
    """Versioned API liveness endpoint for local setup and container checks."""
    return {"status": "ok", "api_version": "v1"}
