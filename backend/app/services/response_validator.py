from app.services.pii_detector import detect_pii
from app.services.pii_redactor import merge_overlaps, redact_pii


class ResponseValidationError(ValueError):
    """Raised when an AI response cannot be validated safely."""


def validate_and_sanitize_response(response: str) -> str:
    """
    Validate generated content before returning or storing it.

    PII found in an AI response is redacted. Detection or redaction
    failures raise an error so an unvalidated response is never released.
    """
    if not isinstance(response, str) or not response.strip():
        raise ResponseValidationError("AI response is empty.")

    if len(response) > 20000:
        raise ResponseValidationError("AI response is too long.")

    try:
        entities = merge_overlaps(detect_pii(response))
        result = redact_pii(response, entities)
        sanitized = result.get("sanitized_text")

        if not isinstance(sanitized, str) or not sanitized.strip():
            raise ResponseValidationError(
                "AI response validation failed."
            )

        return sanitized

    except ResponseValidationError:
        raise
    except Exception:
        raise ResponseValidationError(
            "AI response validation failed."
        ) from None
