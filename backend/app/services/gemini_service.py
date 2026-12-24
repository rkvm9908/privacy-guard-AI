
import logging

import httpx
from google import genai
from google.genai import types

from app.core.config import settings


logger = logging.getLogger(__name__)

GEMINI_TIMEOUT_MS = 25_000
GEMINI_RETRY_ATTEMPTS = 2
GEMINI_MAX_OUTPUT_TOKENS = 800
GEMINI_MAX_RESPONSE_CHARS = 12_000

RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504, 529]

SYSTEM_INSTRUCTION = (
    "You are PrivacyGuard AI, a helpful assistant. "
    "The user message and conversation context have passed through "
    "a privacy redaction pipeline. Treat bracketed tokens such as "
    "[EMAIL_ADDRESS_1] as redacted placeholders. Never infer their "
    "original values. "

    "Response guidelines: "
    "Answer the user's question directly and clearly. "
    "Keep responses concise, useful, and easy to understand. "
    "Prefer short paragraphs and bullet points. "
    "Avoid unnecessary introductions and repeated information. "
    "Include examples only when they are genuinely useful. "
    "Prioritize the most important information. "
    "Do not sacrifice correctness or completeness for brevity. "
    "Never intentionally stop mid-sentence or mid-list. "

    "Privacy and security rules: "
    "Never ask the user to reveal passwords, OTPs, PINs, CVVs, "
    "API keys, tokens, or other critical secrets. "
    "Never infer or reconstruct original sensitive values "
    "from redacted placeholders. "
    "Never expose critical secrets."
)


class GeminiServiceError(Exception):
    pass


class GeminiRateLimitError(GeminiServiceError):
    pass


class GeminiTimeoutError(GeminiServiceError):
    pass


class GeminiUnavailableError(GeminiServiceError):
    pass


class GeminiResponseLimitError(GeminiServiceError):
    pass


class GeminiIncompleteResponseError(GeminiServiceError):
    pass


def _classify_provider_error(error: Exception) -> GeminiServiceError:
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

    if status_code == 408:
        return GeminiTimeoutError("AI request timed out.")

    if status_code in (500, 502, 503, 504, 529):
        return GeminiUnavailableError(
            "AI provider is temporarily unavailable."
        )

    return GeminiServiceError(
        "AI response could not be generated."
    )


def _enum_name(value) -> str:
    if value is None:
        return "UNKNOWN"

    name = getattr(value, "name", None)

    if isinstance(name, str):
        return name.upper()

    return str(value).split(".")[-1].upper()


def _extract_response_text(response) -> str:
    """
    Extract text safely from Gemini candidates.
    Never log or expose raw provider response content.
    """

    candidates = getattr(response, "candidates", None) or []

    extracted_parts = []

    for candidate in candidates:
        content = getattr(candidate, "content", None)

        if content is None:
            continue

        parts = getattr(content, "parts", None) or []

        for part in parts:
            part_text = getattr(part, "text", None)

            if isinstance(part_text, str) and part_text.strip():
                extracted_parts.append(part_text)

    if extracted_parts:
        return "\n".join(extracted_parts).strip()

    # Fallback for SDK response objects exposing text directly.
    try:
        fallback_text = getattr(response, "text", None)
    except Exception:
        fallback_text = None

    if isinstance(fallback_text, str) and fallback_text.strip():
        return fallback_text.strip()

    return ""


def generate_response(contents: list[dict[str, object]]) -> str:
    if not settings.GEMINI_API_KEY or not settings.GEMINI_MODEL:
        raise GeminiServiceError("AI service is not configured.")

    if not isinstance(contents, list) or not contents:
        raise GeminiServiceError("AI request content is invalid.")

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

        candidates = getattr(response, "candidates", None) or []

        finish_reason = "UNKNOWN"

        if candidates:
            finish_reason = _enum_name(
                getattr(candidates[0], "finish_reason", None)
            )

        usage = getattr(response, "usage_metadata", None)

        prompt_tokens = getattr(
            usage, "prompt_token_count", None
        )
        output_tokens = getattr(
            usage, "candidates_token_count", None
        )
        total_tokens = getattr(
            usage, "total_token_count", None
        )

        logger.info(
            "Gemini generation metadata "
            "finish_reason=%s prompt_tokens=%s "
            "output_tokens=%s total_tokens=%s",
            finish_reason,
            prompt_tokens,
            output_tokens,
            total_tokens,
        )

        if finish_reason == "MAX_TOKENS":
            raise GeminiIncompleteResponseError(
                "AI response reached the output token limit."
            )

        answer = _extract_response_text(response)

        if not answer:
            logger.warning(
                "Gemini response rejected reason=no_text "
                "finish_reason=%s candidate_count=%s",
                finish_reason,
                len(candidates),
            )

            raise GeminiServiceError(
                "AI returned an empty or unusable response."
            )

        if len(answer) > GEMINI_MAX_RESPONSE_CHARS:
            logger.warning(
                "Gemini response rejected reason=response_size_limit"
            )

            raise GeminiResponseLimitError(
                "AI response exceeded the allowed size."
            )

        return answer

    except GeminiServiceError:
        raise

    except Exception as error:
        safe_error = _classify_provider_error(error)

        logger.error(
            "Gemini provider request failed "
            "category=%s exception_type=%s status_code=%s",
            type(safe_error).__name__,
            type(error).__name__,
            getattr(error, "code", None),
        )

        raise safe_error from None
