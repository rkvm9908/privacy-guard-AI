from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.v1 import dashboard
from app.core.dependencies import get_current_user


USER_ID = "00000000-0000-0000-0000-000000000001"
NOW = datetime.now(timezone.utc).isoformat()


def make_client():
    app = FastAPI()
    app.include_router(dashboard.router, prefix="/api/v1")
    app.dependency_overrides[get_current_user] = lambda: {"id": USER_ID}
    return TestClient(app)


def test_dashboard_stats_returns_user_metrics(monkeypatch):
    captured = {}

    def fake_stats(user_id):
        captured["user_id"] = user_id
        return {
            "total_messages_processed": 12,
            "total_pii_detected": 7,
            "total_items_redacted": 7,
            "detections_by_category": {"EMAIL_ADDRESS": 4, "PHONE_NUMBER": 3},
            "recent_activity": [{
                "created_at": NOW,
                "detection_count": 2,
                "redaction_count": 2,
                "privacy_check_passed": True,
            }],
        }

    monkeypatch.setattr(dashboard, "get_dashboard_stats", fake_stats)

    response = make_client().get("/api/v1/dashboard/stats")

    assert response.status_code == 200
    assert captured["user_id"] == USER_ID
    assert response.json()["total_messages_processed"] == 12
    assert response.json()["detections_by_category"]["EMAIL_ADDRESS"] == 4


def test_dashboard_stats_returns_empty_metrics(monkeypatch):
    monkeypatch.setattr(
        dashboard,
        "get_dashboard_stats",
        lambda _user_id: {
            "total_messages_processed": 0,
            "total_pii_detected": 0,
            "total_items_redacted": 0,
            "detections_by_category": {},
            "recent_activity": [],
        },
    )

    response = make_client().get("/api/v1/dashboard/stats")

    assert response.status_code == 200
    assert response.json()["recent_activity"] == []


def test_dashboard_stats_hides_internal_errors(monkeypatch):
    def fail(_user_id):
        raise RuntimeError("synthetic internal failure")

    monkeypatch.setattr(dashboard, "get_dashboard_stats", fail)

    response = make_client().get("/api/v1/dashboard/stats")

    assert response.status_code == 503
    assert "synthetic internal failure" not in response.text
