
import pytest

from app.services.pii_detector import (
    detect_pii,
    iter_chunks,
)


def get_types(text):
    return {
        item["entity_type"]
        for item in detect_pii(text)
    }


def test_email_detection():
    assert "EMAIL_ADDRESS" in get_types(
        "Contact testuser@example.com"
    )


def test_indian_mobile_detection():
    assert "IN_PHONE_NUMBER" in get_types(
        "My mobile number is +91 98765 43210"
    )


def test_pan_detection():
    assert "IN_PAN" in get_types(
        "My PAN is ABCDE1234F"
    )


def test_person_name_detection():
    results = detect_pii(
        "My name is Arun Kumar."
    )

    assert any(
        item["entity_type"] == "PERSON"
        and "Arun Kumar" == "My name is Arun Kumar."[
            item["start"]:item["end"]
        ]
        for item in results
    )


def test_aadhaar_context_detection():
    assert "IN_AADHAAR" in get_types(
        "My Aadhaar number is 2345 6789 0123"
    )


def test_pin_context_detection():
    assert "IN_POSTAL_CODE" in get_types(
        "My postal PIN code is 641001"
    )


def test_ifsc_detection():
    assert "IN_IFSC" in get_types(
        "My bank IFSC is SBIN0001234"
    )


def test_dob_detection():
    assert "IN_DOB" in get_types(
        "My DOB is 15/08/2000"
    )


def test_voter_id_context_detection():
    assert "IN_VOTER_ID" in get_types(
        "My voter ID is ABC1234567"
    )


def test_passport_context_detection():
    assert "IN_PASSPORT" in get_types(
        "My passport number is M1234567"
    )


def test_bank_account_context_detection():
    assert "IN_BANK_ACCOUNT" in get_types(
        "My bank account number is 123456789012"
    )


def test_empty_text():
    assert detect_pii("") == []
    assert detect_pii("   ") == []


def test_invalid_input():
    with pytest.raises(TypeError):
        detect_pii(None)


def test_large_content():
    prefix = "This is ordinary sample text. " * 3000

    sensitive = (
        " Contact testuser@example.com for support. "
    )

    suffix = "More sample content. " * 3000

    text = prefix + sensitive + suffix

    results = detect_pii(text)

    assert any(
        item["entity_type"] == "EMAIL_ADDRESS"
        for item in results
    )


def test_chunk_positions():
    text = "A" * 2000

    chunks = list(
        iter_chunks(
            text,
            chunk_size=1000,
            overlap=100,
        )
    )

    assert len(chunks) >= 2

    for offset, chunk in chunks:
        assert offset >= 0
        assert offset + len(chunk) <= len(text)


def test_result_does_not_contain_original_values():
    results = detect_pii(
        "Contact testuser@example.com"
    )

    for item in results:
        assert "text" not in item
        assert "value" not in item

        assert set(item.keys()) == {
            "entity_type",
            "start",
            "end",
            "score",
        }


def test_valid_positions():
    text = "Email testuser@example.com for support."

    results = detect_pii(text)

    for item in results:
        assert 0 <= item["start"] < item["end"] <= len(text)
