
import logging
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.database.queries import (
    get_conversation,
    get_user_settings,
    list_messages,
    persist_chat_turn,
)
from app.schemas.chat import (
    ChatPrivacySummary,
    ChatRequest,
    ChatResponse,
    DetectedEntity,
)
from app.services.gemini_service import (
    GeminiServiceError,
    GeminiRateLimitError,
    GeminiTimeoutError,
    GeminiUnavailableError,
    GeminiResponseLimitError,
    GeminiIncompleteResponseError,
    generate_response,
)
from app.services.pii_detector import detect_pii
from app.services.pii_redactor import (
    merge_overlaps,
    redact_pii,
    redact_pii_with_mapping,
)
from app.services.response_validator import (
    ResponseValidationError,
    validate_and_sanitize_response,
)


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["AI Chat"])

MAX_HISTORY_MESSAGES = 20
MAX_HISTORY_CHARS = 24000

# Only ordinary personal details can be restored for display.
# Sensitive identifiers and secrets must always remain masked.
RESTORABLE_ENTITY_TYPES = {
    "PERSON",
    "EMAIL_ADDRESS",
    "PHONE_NUMBER",
    "IN_PHONE_NUMBER",
}


@router.post("", response_model=ChatResponse)
async def send_chat_message(
    request: ChatRequest,
    response: Response,
    current_user: dict = Depends(get_current_user),
):
    request_id = str(uuid4())
    user_id = current_user["id"]
    stage = "request_initialization"

    response.headers["X-Request-ID"] = request_id

    try:
        # 1. Load user privacy settings.
        stage = "settings_load"

        settings_data = await run_in_threadpool(
            get_user_settings,
            user_id,
        )

        if not isinstance(settings_data, dict):
            raise ResponseValidationError(
                "User settings could not be validated."
            )

        save_history = settings_data.get(
            "save_chat_history",
            True,
        )

        if not isinstance(save_history, bool):
            raise ResponseValidationError(
                "Invalid chat history setting."
            )

        history: list[dict] = []
        conversation_id = request.conversation_id

        # 2. Verify conversation ownership and load history.
        if save_history and conversation_id is not None:
            stage = "conversation_lookup"

            conversation = await run_in_threadpool(
                get_conversation,
                user_id,
                str(conversation_id),
            )

            if conversation is None:
                raise HTTPException(
                    status_code=404,
                    detail="Conversation not found.",
                )

            stage = "history_load"

            history = await run_in_threadpool(
                list_messages,
                user_id,
                str(conversation_id),
                MAX_HISTORY_MESSAGES,
            )

            if not isinstance(history, list):
                raise ResponseValidationError(
                    "Conversation history is invalid."
                )

        # 3. Detect PII in the current user message.
        stage = "pii_detection"

        detected_entities = await run_in_threadpool(
            detect_pii,
            request.message,
        )

        if not isinstance(detected_entities, list):
            raise ResponseValidationError(
                "PII detection returned invalid data."
            )

        # 4. Merge overlapping detections.
        stage = "pii_overlap_merge"

        merged_entities = merge_overlaps(detected_entities)

        if not isinstance(merged_entities, list):
            raise ResponseValidationError(
                "PII entity processing failed."
            )

        # 5. Redact input and create a request-local mapping.
        # Original values are never sent to Gemini.
        stage = "input_redaction"

        redaction_result = await run_in_threadpool(
            redact_pii_with_mapping,
            request.message,
            merged_entities,
        )

        if not isinstance(redaction_result, dict):
            raise ResponseValidationError(
                "Input redaction returned invalid data."
            )

        sanitized_message = redaction_result.get(
            "sanitized_text"
        )
        redaction_count = redaction_result.get(
            "redaction_count"
        )
        redactions = redaction_result.get("redactions")
        placeholder_map = redaction_result.get(
            "placeholder_map"
        )

        if (
            not isinstance(sanitized_message, str)
            or not sanitized_message.strip()
            or type(redaction_count) is not int
            or redaction_count != len(merged_entities)
            or not isinstance(redactions, list)
            or len(redactions) != redaction_count
            or not isinstance(placeholder_map, dict)
            or len(placeholder_map) != redaction_count
        ):
            raise ResponseValidationError(
                "Input privacy validation failed."
            )

        # 6. Build a restricted display-only restoration map.
        # Critical identifiers and secrets are excluded.
        display_mapping = {}

        for entity in redactions:
            if not isinstance(entity, dict):
                raise ResponseValidationError(
                    "Invalid redaction metadata."
                )

            entity_type = entity.get("entity_type")
            placeholder = entity.get("placeholder")

            if entity_type not in RESTORABLE_ENTITY_TYPES:
                continue

            original_value = placeholder_map.get(placeholder)

            if (
                isinstance(placeholder, str)
                and isinstance(original_value, str)
                and original_value
            ):
                display_mapping[placeholder] = original_value

        # 7. Sanitize conversation history before Gemini.
        contents: list[dict[str, object]] = []
        history_chars = 0

        for item in history:
            if not isinstance(item, dict):
                raise ResponseValidationError(
                    "Invalid conversation history item."
                )

            role = item.get("role")
            content = item.get("content")

            if role not in {"user", "assistant"}:
                continue

            if not isinstance(content, str) or not content.strip():
                continue

            stage = "history_sanitization"

            prior_entities = await run_in_threadpool(
                detect_pii,
                content,
            )

            if not isinstance(prior_entities, list):
                raise ResponseValidationError(
                    "History PII detection failed."
                )

            prior_entities = merge_overlaps(prior_entities)

            prior_result = await run_in_threadpool(
                redact_pii,
                content,
                prior_entities,
            )

            if not isinstance(prior_result, dict):
                raise ResponseValidationError(
                    "History redaction failed."
                )

            safe_context = prior_result.get("sanitized_text")
            prior_count = prior_result.get("redaction_count")

            if (
                not isinstance(safe_context, str)
                or not safe_context.strip()
                or type(prior_count) is not int
                or prior_count != len(prior_entities)
            ):
                raise ResponseValidationError(
                    "Conversation context validation failed."
                )

            remaining_chars = MAX_HISTORY_CHARS - history_chars

            if remaining_chars <= 0:
                break

            if len(safe_context) > remaining_chars:
                break

            contents.append({
                "role": "model" if role == "assistant" else "user",
                "parts": [{"text": safe_context}],
            })

            history_chars += len(safe_context)

        # 8. Send only sanitized current input to Gemini.
        contents.append({
            "role": "user",
            "parts": [{"text": sanitized_message}],
        })

        # 9. Generate AI response.
        stage = "gemini_generation"

        generated_response = await run_in_threadpool(
            generate_response,
            contents,
        )

        if (
            not isinstance(generated_response, str)
            or not generated_response.strip()
        ):
            raise ResponseValidationError(
                "AI returned an invalid response."
            )

        # 10. Validate and sanitize AI response.
        stage = "response_validation"

        safe_response = await run_in_threadpool(
            validate_and_sanitize_response,
            generated_response,
        )

        if (
            not isinstance(safe_response, str)
            or not safe_response.strip()
        ):
            raise ResponseValidationError(
                "AI response validation failed."
            )

        # 11. Restore permitted placeholders for frontend display.
        # This restored response must never be persisted.
        stage = "response_restoration"

        display_response = safe_response

        for placeholder, original_value in display_mapping.items():
            display_response = display_response.replace(
                placeholder,
                original_value,
            )

        # 12. Persist sanitized content only.
        if save_history:
            stage = "chat_persistence"

            title = (
                sanitized_message
                .replace("\n", " ")
                .strip()[:150]
            )

            saved_turn = await run_in_threadpool(
                persist_chat_turn,
                user_id,
                str(conversation_id) if conversation_id else None,
                title or "New conversation",
                sanitized_message,
                safe_response,
                redactions,
                len(merged_entities),
                redaction_count,
            )

            if not isinstance(saved_turn, dict):
                raise ResponseValidationError(
                    "Chat persistence returned invalid data."
                )

            saved_conversation_id = saved_turn.get(
                "conversation_id"
            )

            if not saved_conversation_id:
                raise ResponseValidationError(
                    "Chat persistence returned invalid data."
                )

            try:
                conversation_id = UUID(
                    str(saved_conversation_id)
                )
            except (ValueError, TypeError, AttributeError):
                raise ResponseValidationError(
                    "Invalid conversation identifier."
                ) from None

        # 13. Complete request.
        stage = "completed"

        logger.info(
            "Chat request completed request_id=%s stage=%s",
            request_id,
            stage,
        )

        return ChatResponse(
            conversation_id=(
                conversation_id if save_history else None
            ),
            sanitized_message=sanitized_message,
            assistant_message=display_response,
            detected_entities=[
                DetectedEntity(**entity)
                for entity in redactions
            ],
            privacy=ChatPrivacySummary(
                detection_count=len(merged_entities),
                redaction_count=redaction_count,
                privacy_check_passed=True,
            ),
        )

    except HTTPException as exc:
        logger.warning(
            "Chat request rejected request_id=%s "
            "stage=%s status_code=%s",
            request_id,
            stage,
            exc.status_code,
        )

        headers = dict(exc.headers or {})
        headers["X-Request-ID"] = request_id

        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.detail,
            headers=headers,
        ) from None

    except GeminiTimeoutError:
        logger.error(
            "Chat provider timeout request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=504,
            detail=(
                "The AI service took too long to respond. "
                "Please try again."
            ),
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiResponseLimitError:
        logger.error(
            "Chat provider response limit request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "The AI response exceeded the allowed size. "
                "Please try again."
            ),
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiIncompleteResponseError:
        logger.warning(
            "Chat provider returned incomplete response "
            "request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "The AI response was incomplete. "
                "Please send your message again."
            ),
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiRateLimitError:
        logger.warning(
            "Chat provider rate limited request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=503,
            detail="The AI service is busy. Please try again shortly.",
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiUnavailableError:
        logger.error(
            "Chat provider unavailable request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=503,
            detail="The AI service is temporarily unavailable.",
            headers={"X-Request-ID": request_id},
        ) from None

    except (GeminiServiceError, ResponseValidationError) as exc:
        logger.error(
            "Chat processing rejected request_id=%s "
            "stage=%s error_type=%s",
            request_id,
            stage,
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Your message could not be processed safely. "
                "Please try again."
            ),
            headers={"X-Request-ID": request_id},
        ) from None

    except Exception as exc:
        logger.error(
            "Chat request failed request_id=%s "
            "stage=%s error_type=%s",
            request_id,
            stage,
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail="Chat service is temporarily unavailable.",
            headers={"X-Request-ID": request_id},
        ) from None
