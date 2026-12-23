
from fastapi import APIRouter

from app.api.v1.auth import router as auth_router
from app.api.v1.chat import router as chat_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.history import router as history_router
from app.api.v1.privacy import router as privacy_router
from app.api.v1.settings import router as settings_router


api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(chat_router)
api_router.include_router(dashboard_router)
api_router.include_router(privacy_router)
api_router.include_router(history_router)
api_router.include_router(settings_router)
