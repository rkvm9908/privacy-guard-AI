import pytest

from app.services.pii_redactor import (
    RedactionError,
    merge_overlaps,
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


def test_overlapping_entities_fail_without_merge():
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


def test_overlapping_entities_merge_to_full_union():
    merged = merge_overlaps([
        {
            "entity_type": "EMAIL_ADDRESS",
            "start": 0,
            "end": 20,
            "score": 0.99,
        },
        {
            "entity_type": "IN_PAN",
            "start": 5,
            "end": 15,
            "score": 0.70,
        },
        {
            "entity_type": "OTHER",
            "start": 14,
            "end": 24,
            "score": 0.99,
        },
    ])

    assert len(merged) == 1
    assert merged[0]["start"] == 0
    assert merged[0]["end"] == 24
    assert merged[0]["entity_type"] == "IN_PAN"


def test_merge_priority_order():
    cases = [
        ("IN_AADHAAR", "CREDIT_CARD", "IN_AADHAAR"),
        ("CREDIT_CARD", "EMAIL_ADDRESS", "CREDIT_CARD"),
        ("EMAIL_ADDRESS", "OTHER", "EMAIL_ADDRESS"),
    ]

    for first_type, second_type, expected_type in cases:
        merged = merge_overlaps([
            {
                "entity_type": first_type,
                "start": 0,
                "end": 10,
                "score": 0.60,
            },
            {
                "entity_type": second_type,
                "start": 5,
                "end": 15,
                "score": 0.99,
            },
        ])

        assert len(merged) == 1
        assert merged[0]["entity_type"] == expected_type
        assert merged[0]["start"] == 0
        assert merged[0]["end"] == 15


def test_longer_span_wins_after_category_priority():
    merged = merge_overlaps([
        {
            "entity_type": "OTHER",
            "start": 0,
            "end": 15,
            "score": 0.60,
        },
        {
            "entity_type": "OTHER",
            "start": 5,
            "end": 10,
            "score": 0.99,
        },
    ])

    assert merged[0]["score"] == 0.60


def test_higher_score_wins_after_priority_and_length():
    merged = merge_overlaps([
        {
            "entity_type": "OTHER",
            "start": 0,
            "end": 10,
            "score": 0.60,
        },
        {
            "entity_type": "OTHER",
            "start": 5,
            "end": 15,
            "score": 0.90,
        },
    ])

    assert merged[0]["score"] == 0.90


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


def test_unicode_and_emoji_redaction():
    text = "Hello 😊 contact test@example.com नमस्तே!"

    start = text.index("test@example.com")

    result = redact_pii(
        text,
        [{
            "entity_type": "EMAIL_ADDRESS",
            "start": start,
            "end": start + len("test@example.com"),
            "score": 0.95,
        }],
    )

    sanitized = result["sanitized_text"]

    assert "test@example.com" not in sanitized
    assert "[EMAIL_ADDRESS_1]" in sanitized
    assert "Hello 😊 contact" in sanitized
    assert "नमस्तே!" in sanitized

def test_multiline_redaction():
    text = "Contact:\ntest@example.com\nThank you."

    start = text.index("test@example.com")

    result = redact_pii(
        text,
        [{
            "entity_type": "EMAIL_ADDRESS",
            "start": start,
            "end": start + len("test@example.com"),
            "score": 0.95,
        }],
    )

    assert "test@example.com" not in result["sanitized_text"]
    assert "\n" in result["sanitized_text"]


def test_redaction_metadata_never_contains_original_value():
    text = "Email test@example.com"

    start = text.index("test@example.com")

    result = redact_pii(
        text,
        [{
            "entity_type": "EMAIL_ADDRESS",
            "start": start,
            "end": start + len("test@example.com"),
            "score": 0.95,
        }],
    )

    assert "test@example.com" not in str(result["redactions"])
    assert "value" not in str(result["redactions"])


def test_redaction_rejects_invalid_confidence():
    with pytest.raises(RedactionError):
        redact_pii(
            "hello",
            [{
                "entity_type": "EMAIL_ADDRESS",
                "start": 0,
                "end": 5,
                "score": float("nan"),
            }],
        )


def test_adjacent_entities_are_redacted_separately():
    text = "test@example.comABCDE1234F"

    email = "test@example.com"
    pan = "ABCDE1234F"

    result = redact_pii(
        text,
        [
            {
                "entity_type": "EMAIL_ADDRESS",
                "start": 0,
                "end": len(email),
                "score": 0.95,
            },
            {
                "entity_type": "IN_PAN",
                "start": len(email),
                "end": len(text),
                "score": 0.95,
            },
        ],
    )

    assert result["redaction_count"] == 2
    assert email not in result["sanitized_text"]
    assert pan not in result["sanitized_text"]


from app.services.pii_redactor import (
    RedactionError,
    redact_pii_with_mapping,
)


def test_redaction_mapping_contains_original_values_only_in_memory():
    text = "Contact test@example.com"

    result = redact_pii_with_mapping(
        text,
        [{
            "entity_type": "EMAIL_ADDRESS",
            "start": 8,
            "end": 24,
            "score": 0.95,
        }],
    )

    assert result["sanitized_text"] == "Contact [EMAIL_ADDRESS_1]"
    assert result["placeholder_map"] == {
        "[EMAIL_ADDRESS_1]": "test@example.com"
    }
    assert "test@example.com" not in str(result["redactions"])


def test_placeholder_collision_fails_closed():
    text = "Email [EMAIL_ADDRESS_1] and test@example.com"

    start = text.index("test@example.com")

    with pytest.raises(RedactionError):
        redact_pii_with_mapping(
            text,
            [{
                "entity_type": "EMAIL_ADDRESS",
                "start": start,
                "end": start + len("test@example.com"),
                "score": 0.95,
            }],
        )


def test_secret_entities_are_redacted():
    text = "My OTP is 482193"

    start = text.index("482193")

    result = redact_pii(
        text,
        [{
            "entity_type": "SECRET_OTP",
            "start": start,
            "end": start + len("482193"),
            "score": 0.99,
        }],
    )

    assert "482193" not in result["sanitized_text"]
    assert "[SECRET_OTP_1]" in result["sanitized_text"]


def test_secret_entity_wins_overlap_priority():
    merged = merge_overlaps([
        {
            "entity_type": "PERSON",
            "start": 0,
            "end": 15,
            "score": 0.95,
        },
        {
            "entity_type": "SECRET_PASSWORD",
            "start": 5,
            "end": 20,
            "score": 0.80,
        },
    ])

    assert len(merged) == 1
    assert merged[0]["entity_type"] == "SECRET_PASSWORD"
    assert merged[0]["start"] == 0
    assert merged[0]["end"] == 20
