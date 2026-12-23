from uuid import UUID

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversation_id: UUID | None = None


class ChatPrivacySummary(BaseModel):
    detection_count: int
    redaction_count: int
    privacy_check_passed: bool


class ChatResponse(BaseModel):
    conversation_id: UUID | None = None
    sanitized_message: str
    assistant_message: str
    privacy: ChatPrivacySummary
