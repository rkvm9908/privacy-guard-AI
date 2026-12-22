from pydantic import BaseModel, Field


class PIIEntity(BaseModel):
    entity_type: str
    start: int
    end: int
    score: float


class RedactionMetadata(BaseModel):
    entity_type: str
    placeholder: str
    score: float


class PrivacyAnalysisResponse(BaseModel):
    sanitized_text: str
    detected_entities: list[PIIEntity] = Field(
        default_factory=list
    )
    redactions: list[RedactionMetadata] = Field(
        default_factory=list
    )
    detection_count: int
    redaction_count: int
    privacy_check_passed: bool