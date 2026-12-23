import logging
from datetime import datetime
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from app.core.dependencies import get_current_user
from app.database.supabase import get_supabase_admin_client


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/history",
    tags=["Chat History"],
)


class ConversationItem(BaseModel):
    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime


class HistoryListResponse(BaseModel):
    conversations: list[ConversationItem]
    total: int
    limit: int
    offset: int


class MessageItem(BaseModel):
    id: UUID
    role: str
    content: str
    created_at: datetime


class ConversationDetail(BaseModel):
    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime
    messages: list[MessageItem]


class DeleteHistoryResponse(BaseModel):
    message: str
    conversation_id: UUID


def _list_conversations(
    user_id: str,
    limit: int,
    offset: int,
    search: str | None,
) -> tuple[list[dict[str, Any]], int]:
    client = get_supabase_admin_client()

    query = (
        client.table("conversations")
        .select(
            "id,title,created_at,updated_at",
            count="exact",
        )
        .eq("user_id", user_id)
    )

    if search:
        # Prevent user-supplied wildcard characters from
        # unexpectedly broadening the search.
        safe_search = (
            search.replace("%", "")
            .replace("_", "")
            .strip()
        )

        if safe_search:
            query = query.ilike(
                "title",
                f"%{safe_search}%",
            )

    response = (
        query
        .order("updated_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )

    return response.data or [], response.count or 0


def _get_conversation(
    user_id: str,
    conversation_id: str,
) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    client = get_supabase_admin_client()

    # Ownership is checked before retrieving messages.
    conversation_response = (
        client.table("conversations")
        .select("id,title,created_at,updated_at")
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    conversations = conversation_response.data or []

    if not conversations:
        return None, []

    message_response = (
        client.table("messages")
        .select("id,role,content,created_at")
        .eq("conversation_id", conversation_id)
        .eq("user_id", user_id)
        .order("created_at", desc=False)
        .execute()
    )

    return conversations[0], message_response.data or []


def _delete_conversation(
    user_id: str,
    conversation_id: str,
) -> bool:
    client = get_supabase_admin_client()

    response = (
        client.table("conversations")
        .delete()
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .select("id")
        .execute()
    )

    return bool(response.data)


@router.get(
    "",
    response_model=HistoryListResponse,
)
async def list_history(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    search: str | None = Query(default=None, max_length=100),
    current_user: dict = Depends(get_current_user),
):
    """
    List only the authenticated user's conversations.
    """

    user_id = current_user["id"]

    try:
        conversations, total = await run_in_threadpool(
            _list_conversations,
            user_id,
            limit,
            offset,
            search,
        )

        return HistoryListResponse(
            conversations=conversations,
            total=total,
            limit=limit,
            offset=offset,
        )

    except HTTPException:
        raise

    except Exception:
        logger.error("History list operation failed.")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to load conversation history.",
        ) from None


@router.get(
    "/{conversation_id}",
    response_model=ConversationDetail,
)
async def get_history_detail(
    conversation_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    """
    Retrieve an owned conversation and its sanitized messages.
    """

    user_id = current_user["id"]

    try:
        conversation, messages = await run_in_threadpool(
            _get_conversation,
            user_id,
            str(conversation_id),
        )

        if conversation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )

        return ConversationDetail(
            **conversation,
            messages=messages,
        )

    except HTTPException:
        raise

    except Exception:
        logger.error("History detail operation failed.")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to retrieve this conversation.",
        ) from None


@router.delete(
    "/{conversation_id}",
    response_model=DeleteHistoryResponse,
)
async def delete_history(
    conversation_id: UUID,
    current_user: dict = Depends(get_current_user),
):
    """
    Delete an owned conversation.

    Associated messages and privacy reports are removed
    through the database's ON DELETE CASCADE constraints.
    """

    user_id = current_user["id"]

    try:
        deleted = await run_in_threadpool(
            _delete_conversation,
            user_id,
            str(conversation_id),
        )

        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )

        return DeleteHistoryResponse(
            message="Conversation deleted successfully.",
            conversation_id=conversation_id,
        )

    except HTTPException:
        raise

    except Exception:
        logger.error("History deletion operation failed.")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to delete this conversation.",
        ) from None