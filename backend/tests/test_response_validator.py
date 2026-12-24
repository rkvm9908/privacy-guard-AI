
import pytest

from app.services.response_validator import (
    ResponseValidationError,
    validate_and_sanitize_response,
)


def test_validate_normal_response():
    response = "Hello! How can I help you today?"

    result = validate_and_sanitize_response(response)

    assert isinstance(result, str)
    assert result == response


def test_validate_email_is_redacted():
    response = "Contact me at test@example.com"

    result = validate_and_sanitize_response(response)

    assert "test@example.com" not in result
    assert isinstance(result, str)


def test_validate_phone_is_redacted():
    response = "Call me at 9876543210"

    result = validate_and_sanitize_response(response)

    assert "9876543210" not in result


def test_empty_response_rejected():
    with pytest.raises(ResponseValidationError):
        validate_and_sanitize_response("")


def test_whitespace_response_rejected():
    with pytest.raises(ResponseValidationError):
        validate_and_sanitize_response("   ")


def test_non_string_response_rejected():
    with pytest.raises(ResponseValidationError):
        validate_and_sanitize_response(None)


def test_oversized_response_rejected():
    response = "A" * 20001

    with pytest.raises(ResponseValidationError):
        validate_and_sanitize_response(response)


def test_critical_secret_remains_redacted():
    response = "Your password is TestPass123!"

    result = validate_and_sanitize_response(response)

    assert "TestPass123!" not in result
