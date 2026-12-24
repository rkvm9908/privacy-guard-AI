
import logging

from app.services.pii_detector import detect_pii
from app.services.pii_redactor import (
    RedactionError,
    merge_overlaps,
    redact_pii,
)


logger = logging.getLogger(__name__)

MAX_AI_RESPONSE_CHARS = 20_000


class ResponseValidationError(ValueError):
    """Raised when an AI response cannot be validated safely."""


def validate_and_sanitize_response(response: str) -> str:
    if not isinstance(response, str):
        raise ResponseValidationError(
            "AI response has an invalid format."
        )

    if not response.strip():
        raise ResponseValidationError(
            "AI response is empty."
        )

    if len(response) > MAX_AI_RESPONSE_CHARS:
        raise ResponseValidationError(
            "AI response is too long."
        )

    try:
        entities = detect_pii(response)

        if not isinstance(entities, list):
            raise ResponseValidationError(
                "PII detection returned an invalid result."
            )

        merged_entities = merge_overlaps(entities)

        if not isinstance(merged_entities, list):
            raise ResponseValidationError(
                "PII entity processing failed."
            )

        result = redact_pii(response, merged_entities)

        if not isinstance(result, dict):
            raise ResponseValidationError(
                "Redaction returned an invalid result."
            )

        sanitized = result.get("sanitized_text")

        if not isinstance(sanitized, str) or not sanitized.strip():
            raise ResponseValidationError(
                "Sanitized AI response is invalid."
            )

        if len(sanitized) > MAX_AI_RESPONSE_CHARS:
            raise ResponseValidationError(
                "Sanitized AI response is too long."
            )

        logger.info(
            "AI response privacy validation completed "
            "detected_entities=%s",
            len(merged_entities),
        )

        return sanitized

    except ResponseValidationError:
        raise

    except RedactionError as error:
        # RedactionError messages are fixed validation messages.
        # Never log the AI response or detected entity values.
        logger.error(
            "AI response redaction failed reason=%s",
            str(error),
        )

        raise ResponseValidationError(
            "AI response validation failed."
        ) from None

    except Exception as error:
        logger.error(
            "AI response privacy validation failed "
            "exception_type=%s",
            type(error).__name__,
        )

        raise ResponseValidationError(
            "AI response validation failed."
        ) from None
