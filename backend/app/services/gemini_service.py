import logging

from google import genai
from google.genai import types

from app.core.config import settings


logger = logging.getLogger(__name__)

SYSTEM_INSTRUCTION = (
    "You are PrivacyGuard AI, a helpful assistant. "
    "The user message and conversation context you receive have already "
    "passed through a privacy redaction pipeline. Treat bracketed tokens "
    "such as [EMAIL_ADDRESS_1] as redacted placeholders, never attempt "
    "to infer their original values, and never ask the user to reveal them. "
    "Answer the user's request clearly and safely."
)


class GeminiServiceError(Exception):
    """Raised when the Gemini response cannot be generated safely."""


def generate_response(contents: list[dict[str, object]]) -> str:
    if not settings.GEMINI_API_KEY or not settings.GEMINI_MODEL:
        raise GeminiServiceError("AI service is not configured.")

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.4,
            ),
        )

        answer = response.text

        if not isinstance(answer, str) or not answer.strip():
            raise GeminiServiceError("AI returned an empty response.")

        return answer.strip()

    except GeminiServiceError:
        raise
    except Exception:
        logger.error("AI response generation failed.")
        raise GeminiServiceError(
            "AI response could not be generated."
        ) from None
