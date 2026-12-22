from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.schemas.user import AuthenticatedUser

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me", response_model=AuthenticatedUser)
async def get_authenticated_user(
    current_user: dict = Depends(get_current_user),
):
    return {
        "id": current_user["id"],
        "email": current_user.get("email"),
        "role": current_user.get("role"),
    }