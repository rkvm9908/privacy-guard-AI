import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.dependencies import get_current_user
from app.schemas.privacy import PrivacyAnalysisResponse
from app.services.pii_detector import detect_pii
from app.services.pii_redactor import (
    RedactionError,
    redact_pii,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/privacy",
    tags=["Privacy Analysis"],
)


class PrivacyAnalysisRequest(BaseModel):
    text: str = Field(min_length=1, max_length=10000)


@router.post(
    "/analyze",
    response_model=PrivacyAnalysisResponse,
)
async def analyze_privacy(
    request: PrivacyAnalysisRequest,
    current_user: dict = Depends(get_current_user),
):
    try:
        detected_entities = detect_pii(request.text)

        redaction_result = redact_pii(
            request.text,
            detected_entities,
        )

        sanitized_text = redaction_result["sanitized_text"]

        # Fail closed: never return a successful analysis
        # unless the redaction output is valid.
        if not isinstance(sanitized_text, str):
            raise RedactionError("Invalid sanitized output.")

        return PrivacyAnalysisResponse(
            sanitized_text=sanitized_text,
            detected_entities=detected_entities,
            redactions=redaction_result["redactions"],
            detection_count=len(detected_entities),
            redaction_count=redaction_result["redaction_count"],
            privacy_check_passed=True,
        )

    except Exception:
        logger.error("Privacy analysis request failed.")

        raise HTTPException(
            status_code=503,
            detail=(
                "Privacy analysis could not be completed safely. "
                "Please try again."
            ),
        ) from None