from typing import Any

from app.database.supabase import get_supabase_client


class DatabaseOperationError(Exception):
    """Raised when a database operation fails."""


def _execute(query: Any) -> Any:
    """Execute a Supabase query without logging private data."""
    try:
        return query.execute()
    except Exception:
        raise DatabaseOperationError(
            "Database operation failed."
        ) from None


def _first_row(response: Any) -> dict | None:
    data = response.data

    if isinstance(data, list):
        return data[0] if data else None

    if isinstance(data, dict):
        return data

    return None


# --------------------------------------------------
# PROFILE
# --------------------------------------------------

def get_profile(user_id: str) -> dict | None:
    response = _execute(
        get_supabase_client()
        .table("profiles")
        .select("id,email,display_name,created_at,updated_at")
        .eq("id", user_id)
        .maybe_single()
    )
    return response.data


# --------------------------------------------------
# USER SETTINGS
# --------------------------------------------------

def get_user_settings(user_id: str) -> dict:
    client = get_supabase_client()

    response = _execute(
        client.table("user_settings")
        .upsert(
            {"user_id": user_id},
            on_conflict="user_id",
        )
        .select(
            "user_id,save_chat_history,show_privacy_reports,"
            "created_at,updated_at"
        )
        .single()
    )
    return response.data


def update_user_settings(
    user_id: str,
    updates: dict,
) -> dict:
    allowed_fields = {
        "save_chat_history",
        "show_privacy_reports",
    }

    if not updates:
        raise ValueError("At least one setting is required.")

    if not set(updates).issubset(allowed_fields):
        raise ValueError("Unsupported settings field.")

    if any(type(value) is not bool for value in updates.values()):
        raise ValueError("Settings values must be boolean.")

    client = get_supabase_client()

    response = _execute(
        client.table("user_settings")
        .upsert(
            {
                "user_id": user_id,
                **updates,
            },
            on_conflict="user_id",
        )
        .select(
            "user_id,save_chat_history,show_privacy_reports,"
            "created_at,updated_at"
        )
        .single()
    )
    return response.data


# --------------------------------------------------
# CONVERSATIONS
# --------------------------------------------------

def create_conversation(
    user_id: str,
    title: str = "New conversation",
) -> dict:
    response = _execute(
        get_supabase_client()
        .table("conversations")
        .insert({
            "user_id": user_id,
            "title": title[:150],
        })
        .select("id,user_id,title,created_at,updated_at")
        .single()
    )
    return response.data


def list_conversations(
    user_id: str,
    limit: int = 20,
    offset: int = 0,
    search: str | None = None,
) -> dict:
    if not 1 <= limit <= 100:
        raise ValueError("Limit must be between 1 and 100.")

    if offset < 0:
        raise ValueError("Offset cannot be negative.")

    query = (
        get_supabase_client()
        .table("conversations")
        .select(
            "id,title,created_at,updated_at",
            count="exact",
        )
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .range(offset, offset + limit - 1)
    )

    if search and search.strip():
        query = query.ilike("title", f"%{search.strip()[:100]}%")

    response = _execute(query)

    return {
        "conversations": response.data or [],
        "total": response.count or 0,
        "limit": limit,
        "offset": offset,
    }


def get_conversation(
    user_id: str,
    conversation_id: str,
) -> dict | None:
    response = _execute(
        get_supabase_client()
        .table("conversations")
        .select("id,user_id,title,created_at,updated_at")
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .maybe_single()
    )
    return response.data


def update_conversation_title(
    user_id: str,
    conversation_id: str,
    title: str,
) -> dict | None:
    response = _execute(
        get_supabase_client()
        .table("conversations")
        .update({"title": title[:150]})
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .select("id,title,updated_at")
    )
    return _first_row(response)


def delete_conversation(
    user_id: str,
    conversation_id: str,
) -> bool:
    response = _execute(
        get_supabase_client()
        .table("conversations")
        .delete()
        .eq("id", conversation_id)
        .eq("user_id", user_id)
        .select("id")
    )
    return bool(response.data)


# --------------------------------------------------
# MESSAGES
# --------------------------------------------------

def create_message(
    user_id: str,
    conversation_id: str,
    role: str,
    content: str,
) -> dict:
    if role not in {"user", "assistant"}:
        raise ValueError("Invalid message role.")

    if not isinstance(content, str) or not content.strip():
        raise ValueError("Message content cannot be empty.")

    response = _execute(
        get_supabase_client()
        .table("messages")
        .insert({
            "user_id": user_id,
            "conversation_id": conversation_id,
            "role": role,
            "content": content,
        })
        .select(
            "id,conversation_id,user_id,role,content,created_at"
        )
        .single()
    )
    return response.data


def list_messages(
    user_id: str,
    conversation_id: str,
    limit: int = 20,
) -> list[dict]:
    """Return the latest messages in chronological order."""
    if not 1 <= limit <= 50:
        raise ValueError("Invalid message history limit.")

    response = _execute(
        get_supabase_client()
        .table("messages")
        .select(
            "id,conversation_id,role,content,created_at"
        )
        .eq("user_id", user_id)
        .eq("conversation_id", conversation_id)
        .order("created_at", desc=True)
        .limit(limit)
    )

    return list(reversed(response.data or []))


# --------------------------------------------------
# PRIVACY REPORTS
# --------------------------------------------------

def create_privacy_report(
    user_id: str,
    message_id: str,
    detected_entities: list[dict],
    total_detected: int,
    total_redacted: int,
    privacy_check_passed: bool,
) -> dict:
    safe_entities = []

    for entity in detected_entities:
        safe_entities.append({
            "entity_type": str(entity["entity_type"]),
            "placeholder": str(entity["placeholder"]),
            "score": float(entity["score"]),
        })

    if total_detected < 0 or total_redacted < 0:
        raise ValueError("Privacy counts cannot be negative.")

    if total_redacted > total_detected:
        raise ValueError("Invalid privacy report counts.")

    if type(privacy_check_passed) is not bool:
        raise ValueError("Invalid privacy check status.")

    response = _execute(
        get_supabase_client()
        .table("privacy_reports")
        .insert({
            "user_id": user_id,
            "message_id": message_id,
            "detected_entities": safe_entities,
            "total_detected": total_detected,
            "total_redacted": total_redacted,
            "privacy_check_passed": privacy_check_passed,
        })
        .select(
            "id,message_id,detected_entities,total_detected,"
            "total_redacted,privacy_check_passed,created_at"
        )
        .single()
    )
    return response.data


def list_privacy_reports(
    user_id: str,
    limit: int = 20,
    offset: int = 0,
) -> list[dict]:
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError("Invalid pagination values.")

    response = _execute(
        get_supabase_client()
        .table("privacy_reports")
        .select(
            "id,message_id,detected_entities,total_detected,"
            "total_redacted,privacy_check_passed,created_at"
        )
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
    )
    return response.data or []


# --------------------------------------------------
# ATOMIC CHAT PERSISTENCE
# --------------------------------------------------

def persist_chat_turn(
    user_id: str,
    conversation_id: str | None,
    title: str,
    user_message: str,
    assistant_message: str,
    detected_entities: list[dict],
    total_detected: int,
    total_redacted: int,
) -> dict:
    if not isinstance(user_message, str) or not user_message.strip():
        raise ValueError("Invalid user message.")

    if not isinstance(assistant_message, str) or not assistant_message.strip():
        raise ValueError("Invalid assistant message.")

    if total_detected != total_redacted:
        raise ValueError("Privacy validation failed.")

    safe_entities = []

    for entity in detected_entities:
        safe_entities.append({
            "entity_type": str(entity["entity_type"]),
            "placeholder": str(entity["placeholder"]),
            "score": float(entity["score"]),
        })

    response = _execute(
        get_supabase_client().rpc(
            "persist_chat_turn",
            {
                "p_user_id": user_id,
                "p_conversation_id": conversation_id,
                "p_title": title[:150],
                "p_user_message": user_message,
                "p_assistant_message": assistant_message,
                "p_detected_entities": safe_entities,
                "p_total_detected": total_detected,
                "p_total_redacted": total_redacted,
            },
        )
    )

    data = response.data

    if isinstance(data, list) and data:
        data = data[0]

    if not isinstance(data, dict):
        raise DatabaseOperationError("Chat persistence failed.")

    return data


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

def get_dashboard_stats(user_id: str) -> dict:
    client = get_supabase_client()

    message_response = _execute(
        client.table("messages")
        .select("id", count="exact", head=True)
        .eq("user_id", user_id)
        .eq("role", "user")
    )

    total_messages = message_response.count or 0
    total_detected = 0
    total_redacted = 0
    category_counts: dict[str, int] = {}
    recent_activity: list[dict] = []
    page_size = 500
    offset = 0

    while True:
        report_response = _execute(
            client.table("privacy_reports")
            .select(
                "message_id,detected_entities,total_detected,total_redacted,"
                "privacy_check_passed,created_at"
            )
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .range(offset, offset + page_size - 1)
        )

        reports = report_response.data or []

        for report in reports:
            detected = report.get("total_detected", 0)
            redacted = report.get("total_redacted", 0)

            if type(detected) is int and detected >= 0:
                total_detected += detected

            if type(redacted) is int and redacted >= 0:
                total_redacted += redacted

            entities = report.get("detected_entities") or []

            if isinstance(entities, list):
                for entity in entities:
                    if not isinstance(entity, dict):
                        continue

                    category = entity.get("entity_type")
                    if isinstance(category, str) and category:
                        category_counts[category] = (
                            category_counts.get(category, 0) + 1
                        )

            if len(recent_activity) < 10:
                recent_activity.append({
                    "message_id": report.get("message_id"),
                    "created_at": report.get("created_at"),
                    "detection_count": detected,
                    "redaction_count": redacted,
                    "privacy_check_passed": report.get(
                        "privacy_check_passed", False
                    ),
                })

        if len(reports) < page_size:
            break

        offset += page_size

    message_ids = [
        item["message_id"]
        for item in recent_activity
        if item.get("message_id")
    ]

    conversation_by_message: dict[str, str] = {}

    if message_ids:
        message_response = _execute(
            client.table("messages")
            .select("id,conversation_id")
            .eq("user_id", user_id)
            .in_("id", message_ids)
        )

        conversation_by_message = {
            str(row["id"]): str(row["conversation_id"])
            for row in (message_response.data or [])
            if row.get("id") and row.get("conversation_id")
        }

    for item in recent_activity:
        message_id = item.pop("message_id", None)
        item["conversation_id"] = (
            conversation_by_message.get(str(message_id))
            if message_id else None
        )

    return {
        "total_messages_processed": total_messages,
        "total_pii_detected": total_detected,
        "total_items_redacted": total_redacted,
        "detections_by_category": category_counts,
        "recent_activity": recent_activity,
    }