import logging

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.database.queries import get_dashboard_stats
from app.schemas.dashboard import DashboardStatsResponse


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/dashboard",
    tags=["Privacy Dashboard"],
)


@router.get("/stats", response_model=DashboardStatsResponse)
async def read_dashboard_stats(
    current_user: dict = Depends(get_current_user),
):
    """Return privacy statistics belonging to the authenticated user."""
    try:
        stats = await run_in_threadpool(
            get_dashboard_stats,
            current_user["id"],
        )
        return DashboardStatsResponse(**stats)

    except Exception:
        logger.error("Dashboard statistics retrieval failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load dashboard statistics.",
        ) from None
