import pytest

from app.services.pii_redactor import (
    RedactionError,
    redact_pii,
)


def test_email_redaction():
    text = "Contact testuser@example.com"

    entities = [
        {
            "entity_type": "EMAIL_ADDRESS",
            "start": 8,
            "end": 28,
            "score": 0.95,
        }
    ]

    result = redact_pii(text, entities)

    assert "testuser@example.com" not in result["sanitized_text"]
    assert "[EMAIL_ADDRESS_1]" in result["sanitized_text"]
    assert result["redaction_count"] == 1


def test_multiple_redactions():
    text = "Email test1@example.com and test2@example.com"

    entities = [
        {
            "entity_type": "EMAIL_ADDRESS",
            "start": 6,
            "end": 23,
            "score": 0.95,
        },
        {
            "entity_type": "EMAIL_ADDRESS",
            "start": 28,
            "end": 45,
            "score": 0.95,
        },
    ]

    result = redact_pii(text, entities)

    assert "[EMAIL_ADDRESS_1]" in result["sanitized_text"]
    assert "[EMAIL_ADDRESS_2]" in result["sanitized_text"]


def test_overlapping_entities_fail():
    text = "testuser@example.com"

    entities = [
        {
            "entity_type": "EMAIL_ADDRESS",
            "start": 0,
            "end": 20,
            "score": 0.95,
        },
        {
            "entity_type": "OTHER",
            "start": 5,
            "end": 15,
            "score": 0.80,
        },
    ]

    with pytest.raises(RedactionError):
        redact_pii(text, entities)


def test_invalid_positions_fail():
    with pytest.raises(RedactionError):
        redact_pii(
            "hello",
            [{
                "entity_type": "EMAIL_ADDRESS",
                "start": -1,
                "end": 10,
                "score": 0.95,
            }],
        )


def test_no_pii_preserves_text():
    text = "Hello, how are you?"

    result = redact_pii(text, [])

    assert result["sanitized_text"] == text
    assert result["redaction_count"] == 0