
import logging

import httpx
from google import genai
from google.genai import types

from app.core.config import settings


logger = logging.getLogger(__name__)

# Gemini reliability limits
GEMINI_TIMEOUT_MS = 25_000
GEMINI_RETRY_ATTEMPTS = 2  # 1 initial request + maximum 1 retry
GEMINI_MAX_OUTPUT_TOKENS = 1024
GEMINI_MAX_RESPONSE_CHARS = 12_000

RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504, 529]

SYSTEM_INSTRUCTION = (
    "You are PrivacyGuard AI, a helpful assistant. "
    "The user message and conversation context you receive have already "
    "passed through a privacy redaction pipeline. Treat bracketed tokens "
    "such as [EMAIL_ADDRESS_1] as redacted placeholders, never attempt "
    "to infer their original values, and never ask the user to reveal them. "
    "Answer the user's request clearly and safely."
)


class GeminiServiceError(Exception):
    """Base error for Gemini service failures."""


class GeminiRateLimitError(GeminiServiceError):
    """Gemini rate limit or quota response."""


class GeminiTimeoutError(GeminiServiceError):
    """Gemini request timed out."""


class GeminiUnavailableError(GeminiServiceError):
    """Gemini provider is temporarily unavailable."""


class GeminiResponseLimitError(GeminiServiceError):
    """Gemini response exceeded the configured size limit."""


def _classify_provider_error(error: Exception) -> GeminiServiceError:
    """Convert provider exceptions into safe application errors."""

    status_code = getattr(error, "code", None)

    if status_code is None:
        status_code = getattr(error, "status_code", None)

    error_name = type(error).__name__.lower()

    if isinstance(error, (TimeoutError, httpx.TimeoutException)):
        return GeminiTimeoutError("AI request timed out.")

    if "timeout" in error_name or "deadline" in error_name:
        return GeminiTimeoutError("AI request timed out.")

    if status_code == 429:
        return GeminiRateLimitError("AI rate limit reached.")

    if status_code in (408,):
        return GeminiTimeoutError("AI request timed out.")

    if status_code in (500, 502, 503, 504, 529):
        return GeminiUnavailableError("AI provider is temporarily unavailable.")

    return GeminiServiceError("AI response could not be generated.")


def generate_response(contents: list[dict[str, object]]) -> str:
    if not settings.GEMINI_API_KEY or not settings.GEMINI_MODEL:
        raise GeminiServiceError("AI service is not configured.")

    try:
        retry_options = types.HttpRetryOptions(
            attempts=GEMINI_RETRY_ATTEMPTS,
            initial_delay=0.5,
            max_delay=1.0,
            exp_base=2.0,
            jitter=0.0,
            http_status_codes=RETRYABLE_STATUS_CODES,
        )

        client = genai.Client(
            api_key=settings.GEMINI_API_KEY,
            http_options=types.HttpOptions(
                timeout=GEMINI_TIMEOUT_MS,
                retry_options=retry_options,
            ),
        )

        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.4,
                max_output_tokens=GEMINI_MAX_OUTPUT_TOKENS,
            ),
        )

        answer = response.text

        if not isinstance(answer, str) or not answer.strip():
            raise GeminiServiceError("AI returned an empty response.")

        answer = answer.strip()

        if len(answer) > GEMINI_MAX_RESPONSE_CHARS:
            logger.warning("Gemini response rejected reason=response_size_limit")
            raise GeminiResponseLimitError(
                "AI response exceeded the allowed size."
            )

        return answer

    except GeminiServiceError:
        raise

    except Exception as error:
        safe_error = _classify_provider_error(error)

        logger.error(
            "Gemini provider request failed category=%s status_code=%s",
            type(safe_error).__name__,
            getattr(error, "code", None),
        )

        raise safe_error from None
