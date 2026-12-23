from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import chat
from app.core.dependencies import get_current_user
from app.services.response_validator import validate_and_sanitize_response


def make_client():
    app = FastAPI()
    app.include_router(chat.router, prefix="/api/v1")
    app.dependency_overrides[get_current_user] = lambda: {
        "id": "00000000-0000-0000-0000-000000000001"
    }
    return TestClient(app)


def test_chat_sends_only_redacted_prompt_to_ai(monkeypatch):
    captured = {}

    monkeypatch.setattr(
        chat,
        "get_user_settings",
        lambda _user_id: {"save_chat_history": False},
    )
    monkeypatch.setattr(
        chat,
        "detect_pii",
        lambda _text: [{
            "entity_type": "EMAIL_ADDRESS",
            "start": 9,
            "end": 25,
            "score": 0.99,
        }],
    )

    def fake_generate(contents):
        captured["contents"] = contents
        return "I can help with that."

    monkeypatch.setattr(chat, "generate_response", fake_generate)

    response = make_client().post(
        "/api/v1/chat",
        json={"message": "Contact: user@example.com"},
    )

    assert response.status_code == 200
    assert "user@example.com" not in str(captured["contents"])
    assert "[EMAIL_ADDRESS_1]" in str(captured["contents"])
    assert response.json()["privacy"]["privacy_check_passed"] is True
    assert response.json()["conversation_id"] is None


def test_chat_fails_closed_when_detection_fails(monkeypatch):
    monkeypatch.setattr(
        chat,
        "get_user_settings",
        lambda _user_id: {"save_chat_history": False},
    )

    def fail_detection(_text):
        raise RuntimeError("synthetic detector failure")

    def unexpected_generation(_contents):
        raise AssertionError("Gemini must not be called")

    monkeypatch.setattr(chat, "detect_pii", fail_detection)
    monkeypatch.setattr(chat, "generate_response", unexpected_generation)

    response = make_client().post(
        "/api/v1/chat",
        json={"message": "A synthetic test message"},
    )

    assert response.status_code == 503
    assert "synthetic detector failure" not in response.text


def test_ai_response_is_redacted_before_return():
    response = validate_and_sanitize_response(
        "Please contact support@example.com for assistance."
    )

    assert "support@example.com" not in response
    assert "[EMAIL_ADDRESS_1]" in response


def test_chat_logs_safe_diagnostics_when_detection_fails(monkeypatch, caplog):
    import logging

    monkeypatch.setattr(
        chat,
        "get_user_settings",
        lambda _user_id: {"save_chat_history": False},
    )

    def fail_detection(_text):
        raise RuntimeError("SYNTHETIC_PRIVATE_VALUE")

    def unexpected_generation(_contents):
        raise AssertionError("Gemini must not be called")

    monkeypatch.setattr(chat, "detect_pii", fail_detection)
    monkeypatch.setattr(chat, "generate_response", unexpected_generation)

    with caplog.at_level(logging.ERROR):
        response = make_client().post(
            "/api/v1/chat",
            json={"message": "Synthetic test message"},
        )

    assert response.status_code == 503

    # Every request should have a correlation ID.
    request_id = response.headers.get("X-Request-ID")
    assert request_id is not None
    assert len(request_id) == 36

    # Logs should identify the failed stage.
    assert "stage=pii_detection" in caplog.text
    assert "error_type=RuntimeError" in caplog.text

    # Exception messages and private content must not be logged.
    assert "SYNTHETIC_PRIVATE_VALUE" not in caplog.text
    assert "Synthetic test message" not in caplog.text

    # The private exception must not reach the client.
    assert "SYNTHETIC_PRIVATE_VALUE" not in response.text
