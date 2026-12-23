import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.schemas.privacy import PrivacyAnalysisResponse
from app.services.pii_detector import detect_pii
from app.services.pii_redactor import (
    RedactionError,
    merge_overlaps,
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
        detected_entities = await run_in_threadpool(
            detect_pii,
            request.text,
        )

        merged_entities = merge_overlaps(detected_entities)

        redaction_result = await run_in_threadpool(
            redact_pii,
            request.text,
            merged_entities,
        )

        sanitized_text = redaction_result.get("sanitized_text")
        redaction_count = redaction_result.get("redaction_count")
        redactions = redaction_result.get("redactions")

        # Fail closed: reject invalid or incomplete redaction.
        if (
            not isinstance(sanitized_text, str)
            or not sanitized_text.strip()
            or type(redaction_count) is not int
            or redaction_count != len(merged_entities)
            or not isinstance(redactions, list)
        ):
            raise RedactionError("Privacy validation failed.")

        return PrivacyAnalysisResponse(
            sanitized_text=sanitized_text,
            detected_entities=merged_entities,
            redactions=redactions,
            detection_count=len(merged_entities),
            redaction_count=redaction_count,
            privacy_check_passed=True,
        )

    except Exception as exc:
        logger.error(
            "Privacy analysis request failed error_type=%s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Privacy analysis could not be completed safely. "
                "Please try again."
            ),
        ) from None