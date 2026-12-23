from datetime import datetime, timezone
from uuid import UUID

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import settings as settings_api
from app.core.dependencies import get_current_user


USER_ID = "00000000-0000-0000-0000-000000000001"
NOW = datetime.now(timezone.utc).isoformat()


def make_client():
    app = FastAPI()
    app.include_router(settings_api.router, prefix="/api/v1")
    app.dependency_overrides[get_current_user] = lambda: {"id": USER_ID}
    return TestClient(app)


def settings_record(**overrides):
    record = {
        "user_id": USER_ID,
        "save_chat_history": True,
        "show_privacy_reports": True,
        "created_at": NOW,
        "updated_at": NOW,
    }
    record.update(overrides)
    return record


def test_get_settings_returns_authenticated_users_settings(monkeypatch):
    captured = {}
    monkeypatch.setattr(
        settings_api,
        "get_user_settings",
        lambda user_id: captured.update(user_id=user_id) or settings_record(),
    )

    response = make_client().get("/api/v1/settings")

    assert response.status_code == 200
    assert captured["user_id"] == USER_ID
    assert response.json()["save_chat_history"] is True
    assert response.json()["show_privacy_reports"] is True


def test_put_settings_updates_only_supplied_fields(monkeypatch):
    captured = {}

    def fake_update(user_id, updates):
        captured["user_id"] = user_id
        captured["updates"] = updates
        return settings_record(**updates)

    monkeypatch.setattr(settings_api, "update_user_settings", fake_update)

    response = make_client().put(
        "/api/v1/settings",
        json={"save_chat_history": False},
    )

    assert response.status_code == 200
    assert captured == {
        "user_id": USER_ID,
        "updates": {"save_chat_history": False},
    }
    assert response.json()["save_chat_history"] is False
    assert response.json()["show_privacy_reports"] is True


def test_put_settings_rejects_empty_payload():
    response = make_client().put("/api/v1/settings", json={})

    assert response.status_code == 422


def test_put_settings_rejects_unknown_fields():
    response = make_client().put(
        "/api/v1/settings",
        json={"admin": True},
    )

    assert response.status_code == 422


def test_put_settings_rejects_non_boolean_values():
    response = make_client().put(
        "/api/v1/settings",
        json={"save_chat_history": "false"},
    )

    assert response.status_code == 422
