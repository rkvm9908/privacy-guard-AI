import logging

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.database.queries import get_user_settings, update_user_settings
from app.schemas.settings import SettingsResponse, SettingsUpdate


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/settings",
    tags=["Privacy & Security Settings"],
)


@router.get("", response_model=SettingsResponse)
async def read_settings(
    current_user: dict = Depends(get_current_user),
):
    """Return settings belonging only to the authenticated user."""
    try:
        settings = await run_in_threadpool(
            get_user_settings,
            current_user["id"],
        )
        return SettingsResponse(**settings)

    except Exception:
        logger.error("Settings retrieval failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load settings.",
        ) from None


@router.put("", response_model=SettingsResponse)
async def write_settings(
    payload: SettingsUpdate,
    current_user: dict = Depends(get_current_user),
):
    """Update only explicitly supplied boolean privacy preferences."""
    updates = payload.model_dump(exclude_unset=True)

    if not updates or any(value is None for value in updates.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Provide at least one valid setting.",
        )

    try:
        settings = await run_in_threadpool(
            update_user_settings,
            current_user["id"],
            updates,
        )
        return SettingsResponse(**settings)

    except Exception:
        logger.error("Settings update failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to update settings.",
        ) from None
