import re

import pytest

from app.services.pii_detector import detect_pii
from app.services.pii_redactor import merge_overlaps, redact_pii


@pytest.mark.parametrize(
    ("text", "expected_entity"),
    [
        ("Contact testuser@example.com", "EMAIL_ADDRESS"),
        ("Call +91 98765 43210", "IN_PHONE_NUMBER"),
        ("Call 98765 43210", "IN_PHONE_NUMBER"),
        ("Call 98765-43210", "IN_PHONE_NUMBER"),
        ("Aadhaar: 2345 6789 0123", "IN_AADHAAR"),
        ("PAN: ABCDE1234F", "IN_PAN"),
        ("PIN code: 641001", "IN_POSTAL_CODE"),
        ("Address: No. 12, Anna Nagar Main Road", "IN_ADDRESS"),
        ("Card: 4111111111111111", "CREDIT_CARD"),
    ],
)
def test_detect_merge_and_redact_synthetic_pii(text, expected_entity):
    detected = detect_pii(text)

    assert any(
        item["entity_type"] == expected_entity
        for item in detected
    )

    merged = merge_overlaps(detected)
    result = redact_pii(text, merged)

    assert result["redaction_count"] >= 1
    assert result["sanitized_text"] != text

    for entity in merged:
        original_span = text[entity["start"]:entity["end"]]
        sanitized_without_placeholders = re.sub(
            r"\[[A-Z0-9_]+_\d+\]",
            "",
            result["sanitized_text"],
        )
        assert original_span not in sanitized_without_placeholders


def test_detection_results_never_include_original_values():
    text = "Email: testuser@example.com"

    for entity in detect_pii(text):
        assert "value" not in entity
        assert "text" not in entity
