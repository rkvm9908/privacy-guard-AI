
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


# ---------------------------------------------------------
# CRITICAL SECRET DETECTION TESTS
# Synthetic values only.
# ---------------------------------------------------------

@pytest.mark.parametrize(
    "text, expected_type, expected_value",
    [
        (
            "My OTP is 482193",
            "SECRET_OTP",
            "482193",
        ),
        (
            "Password: Test@12345",
            "SECRET_PASSWORD",
            "Test@12345",
        ),
        (
            'My password is "Synthetic Pass 123!"',
            "SECRET_PASSWORD",
            "Synthetic Pass 123!",
        ),
        (
            "My PIN is 4821",
            "SECRET_PIN",
            "4821",
        ),
        (
            "My CVV is 729",
            "SECRET_CVV",
            "729",
        ),
        (
            "API key: synthetic_api_key_123456789",
            "SECRET_API_KEY",
            "synthetic_api_key_123456789",
        ),
        (
            "Access token: syntheticAccessToken123456",
            "SECRET_ACCESS_TOKEN",
            "syntheticAccessToken123456",
        ),
        (
            "Refresh token: syntheticRefreshToken123456",
            "SECRET_REFRESH_TOKEN",
            "syntheticRefreshToken123456",
        ),
        (
            "Recovery code: RC-1234-ABCD",
            "SECRET_RECOVERY_CODE",
            "RC-1234-ABCD",
        ),
        (
            "JWT: eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.dGVzdHNpZ25hdHVyZVZhbHVl",
            "SECRET_JWT",
            "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzeW50aGV0aWMifQ.dGVzdHNpZ25hdHVyZVZhbHVl",
        ),
    ],
)
def test_critical_secret_detection(
    text,
    expected_type,
    expected_value,
):
    results = detect_pii(text)

    matches = [
        item
        for item in results
        if item["entity_type"] == expected_type
    ]

    assert matches

    assert any(
        text[item["start"]:item["end"]] == expected_value
        for item in matches
    )


def test_private_key_detection():
    text = (
        "Private key:\n"
        "-----BEGIN PRIVATE KEY-----\n"
        "SYNTHETIC_PRIVATE_KEY_CONTENT\n"
        "-----END PRIVATE KEY-----"
    )

    results = detect_pii(text)

    matches = [
        item
        for item in results
        if item["entity_type"] == "SECRET_PRIVATE_KEY"
    ]

    assert matches

    assert any(
        "-----BEGIN PRIVATE KEY-----"
        in text[item["start"]:item["end"]]
        and "-----END PRIVATE KEY-----"
        in text[item["start"]:item["end"]]
        for item in matches
    )


def test_secret_detection_does_not_flag_unlabelled_numbers():
    text = (
        "My order number is 482193. "
        "The application version is 123456."
    )

    results = detect_pii(text)

    secret_types = {
        item["entity_type"]
        for item in results
        if item["entity_type"].startswith("SECRET_")
    }

    assert secret_types == set()


def test_secret_detection_does_not_flag_password_discussion():
    text = (
        "Password security is important. "
        "Never share your OTP with anyone."
    )

    results = detect_pii(text)

    secret_types = {
        item["entity_type"]
        for item in results
        if item["entity_type"].startswith("SECRET_")
    }

    assert secret_types == set()
