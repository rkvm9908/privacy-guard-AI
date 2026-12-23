import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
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
    current_user: dict = Depends(get_current_user),
):
    """
    Process a chat turn through the privacy pipeline.

    The original user message is never sent to Gemini, logged, or stored.
    Only sanitized content is eligible for persistence.
    """
    user_id = current_user["id"]

    try:
        settings_data = await run_in_threadpool(
            get_user_settings,
            user_id,
        )
        save_history = settings_data.get("save_chat_history", True)

        history: list[dict] = []
        conversation_id = request.conversation_id

        if save_history and conversation_id is not None:
            conversation = await run_in_threadpool(
                get_conversation,
                user_id,
                str(conversation_id),
            )

            if conversation is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Conversation not found.",
                )

            history = await run_in_threadpool(
                list_messages,
                user_id,
                str(conversation_id),
            )

        detected_entities = await run_in_threadpool(
            detect_pii,
            request.message,
        )
        merged_entities = merge_overlaps(detected_entities)

        redaction_result = await run_in_threadpool(
            redact_pii,
            request.message,
            merged_entities,
        )
        sanitized_message = redaction_result["sanitized_text"]

        if (
            not isinstance(sanitized_message, str)
            or not sanitized_message.strip()
            or redaction_result["redaction_count"] != len(merged_entities)
        ):
            raise ResponseValidationError(
                "Input privacy validation failed."
            )

        contents: list[dict[str, object]] = []
        for item in history:
            role = item.get("role")
            content = item.get("content")
            if role in {"user", "assistant"} and isinstance(content, str):
                # Re-sanitize stored context before forwarding it to the
                # provider; do not rely solely on historical DB guarantees.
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

                if not isinstance(safe_context, str):
                    raise ResponseValidationError(
                        "Conversation context validation failed."
                    )

                contents.append({
                    "role": "model" if role == "assistant" else "user",
                    "parts": [{"text": safe_context}],
                })

        contents.append({
            "role": "user",
            "parts": [{"text": sanitized_message}],
        })

        generated_response = await run_in_threadpool(
            generate_response,
            contents,
        )
        safe_response = await run_in_threadpool(
            validate_and_sanitize_response,
            generated_response,
        )

        # Persistence happens only after both input and output have
        # passed the privacy pipeline.
        if save_history:
            if conversation_id is None:
                title = sanitized_message.replace("\n", " ").strip()[:150]
                conversation = await run_in_threadpool(
                    create_conversation,
                    user_id,
                    title or "New conversation",
                )
                conversation_id = UUID(str(conversation["id"]))

            user_message = await run_in_threadpool(
                create_message,
                user_id,
                str(conversation_id),
                "user",
                sanitized_message,
            )

            await run_in_threadpool(
                create_message,
                user_id,
                str(conversation_id),
                "assistant",
                safe_response,
            )

            await run_in_threadpool(
                update_conversation_title,
                user_id,
                str(conversation_id),
                conversation.get("title", "New conversation"),
            )

            await run_in_threadpool(
                create_privacy_report,
                user_id,
                str(user_message["id"]),
                redaction_result["redactions"],
                len(merged_entities),
                redaction_result["redaction_count"],
                True,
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

    except HTTPException:
        raise
    except (GeminiServiceError, ResponseValidationError):
        logger.error("Chat privacy pipeline could not complete safely.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Your message could not be processed safely. "
                "Please try again."
            ),
        ) from None
    except Exception:
        logger.error("Chat request failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Chat service is temporarily unavailable.",
        ) from None
