from datetime import datetime

from pydantic import BaseModel, Field


class RecentPrivacyActivity(BaseModel):
    conversation_id: str | None = None
    created_at: datetime
    detection_count: int = Field(ge=0)
    redaction_count: int = Field(ge=0)
    privacy_check_passed: bool


class DashboardStatsResponse(BaseModel):
    total_messages_processed: int = Field(ge=0)
    total_pii_detected: int = Field(ge=0)
    total_items_redacted: int = Field(ge=0)
    detections_by_category: dict[str, int]
    recent_activity: list[RecentPrivacyActivity]
