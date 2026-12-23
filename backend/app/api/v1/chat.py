
import logging
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Response, status
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.database.queries import (
    create_conversation,
    create_message,
    create_privacy_report,
    get_conversation,
    get_user_settings,
    list_messages,
    update_conversation_title,
)
from app.schemas.chat import (
    ChatPrivacySummary,
    ChatRequest,
    ChatResponse,
)
from app.services.gemini_service import (
    GeminiServiceError,
    GeminiRateLimitError,
    GeminiTimeoutError,
    GeminiUnavailableError,
    GeminiResponseLimitError,
    generate_response,
)
from app.services.pii_detector import detect_pii
from app.services.pii_redactor import merge_overlaps, redact_pii
from app.services.response_validator import (
    ResponseValidationError,
    validate_and_sanitize_response,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/chat",
    tags=["AI Chat"],
)


@router.post("", response_model=ChatResponse)
async def send_chat_message(
    request: ChatRequest,
    response: Response,
    current_user: dict = Depends(get_current_user),
):
    """
    Process a chat turn through the privacy pipeline.

    Original user content and PII are never logged or sent to Gemini.
    Only sanitized content is eligible for persistence.
    """

    request_id = str(uuid4())
    user_id = current_user["id"]
    stage = "request_initialization"

    response.headers["X-Request-ID"] = request_id

    try:
        # ------------------------------------------
        # 1. LOAD USER SETTINGS
        # ------------------------------------------
        stage = "settings_load"

        settings_data = await run_in_threadpool(
            get_user_settings,
            user_id,
        )

        save_history = settings_data.get("save_chat_history", True)

        # ------------------------------------------
        # 2. LOAD CONVERSATION HISTORY
        # ------------------------------------------
        history: list[dict] = []
        conversation_id = request.conversation_id
        conversation = None

        if save_history and conversation_id is not None:
            stage = "conversation_lookup"

            conversation = await run_in_threadpool(
                get_conversation,
                user_id,
                str(conversation_id),
            )

            if conversation is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Conversation not found.",
                    headers={"X-Request-ID": request_id},
                )

            stage = "history_load"

            history = await run_in_threadpool(
                list_messages,
                user_id,
                str(conversation_id),
            )

        # ------------------------------------------
        # 3. DETECT INPUT PII
        # ------------------------------------------
        stage = "pii_detection"

        detected_entities = await run_in_threadpool(
            detect_pii,
            request.message,
        )

        # ------------------------------------------
        # 4. MERGE OVERLAPPING ENTITIES
        # ------------------------------------------
        stage = "pii_overlap_merge"

        merged_entities = merge_overlaps(detected_entities)

        # ------------------------------------------
        # 5. REDACT INPUT
        # ------------------------------------------
        stage = "input_redaction"

        redaction_result = await run_in_threadpool(
            redact_pii,
            request.message,
            merged_entities,
        )

        sanitized_message = redaction_result["sanitized_text"]

        # ------------------------------------------
        # 6. VALIDATE SANITIZED INPUT
        # ------------------------------------------
        stage = "input_validation"

        if (
            not isinstance(sanitized_message, str)
            or not sanitized_message.strip()
            or redaction_result["redaction_count"] != len(merged_entities)
        ):
            raise ResponseValidationError(
                "Input privacy validation failed."
            )

        # ------------------------------------------
        # 7. SANITIZE CONVERSATION HISTORY
        # ------------------------------------------
        contents: list[dict[str, object]] = []

        for item in history:
            role = item.get("role")
            content = item.get("content")

            if role in {"user", "assistant"} and isinstance(content, str):
                stage = "history_sanitization"

                prior_entities = await run_in_threadpool(
                    detect_pii,
                    content,
                )

                prior_entities = merge_overlaps(prior_entities)

                prior_result = await run_in_threadpool(
                    redact_pii,
                    content,
                    prior_entities,
                )

                safe_context = prior_result["sanitized_text"]

                if (
                    not isinstance(safe_context, str)
                    or not safe_context.strip()
                    or prior_result["redaction_count"] != len(prior_entities)
                ):
                    raise ResponseValidationError(
                        "Conversation context validation failed."
                    )

                contents.append(
                    {
                        "role": "model" if role == "assistant" else "user",
                        "parts": [{"text": safe_context}],
                    }
                )

        # Add only sanitized current user message.
        contents.append(
            {
                "role": "user",
                "parts": [{"text": sanitized_message}],
            }
        )

        # ------------------------------------------
        # 8. GENERATE AI RESPONSE
        # ------------------------------------------
        stage = "gemini_generation"

        generated_response = await run_in_threadpool(
            generate_response,
            contents,
        )

        # ------------------------------------------
        # 9. VALIDATE AI RESPONSE
        # ------------------------------------------
        stage = "response_validation"

        safe_response = await run_in_threadpool(
            validate_and_sanitize_response,
            generated_response,
        )

        if not isinstance(safe_response, str) or not safe_response.strip():
            raise ResponseValidationError(
                "AI response validation failed."
            )

        # ------------------------------------------
        # 10. PERSIST SANITIZED DATA
        # ------------------------------------------
        if save_history:

            # Create a new conversation when required.
            if conversation_id is None:
                stage = "conversation_creation"

                title = sanitized_message.replace("\n", " ").strip()[:150]

                conversation = await run_in_threadpool(
                    create_conversation,
                    user_id,
                    title or "New conversation",
                )

                conversation_id = UUID(str(conversation["id"]))

            # Save sanitized user message.
            stage = "user_message_persistence"

            user_message = await run_in_threadpool(
                create_message,
                user_id,
                str(conversation_id),
                "user",
                sanitized_message,
            )

            # Save sanitized assistant response.
            stage = "assistant_message_persistence"

            await run_in_threadpool(
                create_message,
                user_id,
                str(conversation_id),
                "assistant",
                safe_response,
            )

            # Update conversation metadata.
            stage = "conversation_update"

            await run_in_threadpool(
                update_conversation_title,
                user_id,
                str(conversation_id),
                conversation.get("title", "New conversation"),
            )

            # Save privacy metadata only.
            stage = "privacy_report_persistence"

            await run_in_threadpool(
                create_privacy_report,
                user_id,
                str(user_message["id"]),
                redaction_result["redactions"],
                len(merged_entities),
                redaction_result["redaction_count"],
                True,
            )

        # ------------------------------------------
        # 11. SUCCESS
        # ------------------------------------------
        stage = "completed"

        logger.info(
            "Chat request completed request_id=%s stage=%s",
            request_id,
            stage,
        )

        return ChatResponse(
            conversation_id=conversation_id if save_history else None,
            sanitized_message=sanitized_message,
            assistant_message=safe_response,
            privacy=ChatPrivacySummary(
                detection_count=len(merged_entities),
                redaction_count=redaction_result["redaction_count"],
                privacy_check_passed=True,
            ),
        )

    # ------------------------------------------
    # ERROR HANDLING
    # ------------------------------------------

    except HTTPException as exc:
        logger.warning(
            "Chat request rejected request_id=%s stage=%s status_code=%s",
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
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="The AI service took too long to respond. Please try again.",
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiResponseLimitError:
        logger.error(
            "Chat provider response limit request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI response exceeded the allowed size. Please try again.",
            headers={"X-Request-ID": request_id},
        ) from None

    except GeminiRateLimitError:
        logger.warning(
            "Chat provider rate limited request_id=%s stage=%s",
            request_id,
            stage,
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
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
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI service is temporarily unavailable.",
            headers={"X-Request-ID": request_id},
        ) from None

    except (GeminiServiceError, ResponseValidationError) as exc:
        logger.error(
            "Chat processing rejected request_id=%s stage=%s error_type=%s",
            request_id,
            stage,
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Your message could not be processed safely. "
                "Please try again."
            ),
            headers={"X-Request-ID": request_id},
        ) from None

    except Exception as exc:
        logger.error(
            "Chat request failed request_id=%s stage=%s error_type=%s",
            request_id,
            stage,
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chat service is temporarily unavailable.",
            headers={"X-Request-ID": request_id},
        ) from None
