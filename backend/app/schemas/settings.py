from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, StrictBool


class SettingsResponse(BaseModel):
    user_id: UUID
    save_chat_history: bool
    show_privacy_reports: bool
    created_at: datetime
    updated_at: datetime


class SettingsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    save_chat_history: StrictBool | None = None
    show_privacy_reports: StrictBool | None = None
