
import asyncio

import httpx
import pytest
from fastapi import HTTPException

from app.core import security


def run_async(coroutine):
    return asyncio.run(coroutine)


class FakeResponse:
    def __init__(self, status_code=200, payload=None):
        self.status_code = status_code
        self.payload = payload or {}

    def json(self):
        return self.payload


class FakeAsyncClient:
    def __init__(self, response=None, error=None):
        self.response = response
        self.error = error
        self.request_url = None
        self.request_headers = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_value, traceback):
        return False

    async def get(self, url, headers):
        self.request_url = url
        self.request_headers = headers

        if self.error:
            raise self.error

        return self.response


def configure_supabase(monkeypatch):
    monkeypatch.setattr(
        security.settings,
        "SUPABASE_URL",
        "https://synthetic-project.supabase.co",
    )
    monkeypatch.setattr(
        security.settings,
        "SUPABASE_PUBLISHABLE_KEY",
        "synthetic-publishable-key",
    )


def install_fake_client(monkeypatch, response=None, error=None):
    fake_client = FakeAsyncClient(response=response, error=error)

    monkeypatch.setattr(
        security.httpx,
        "AsyncClient",
        lambda **kwargs: fake_client,
    )

    return fake_client


def test_auth_rejects_when_supabase_is_not_configured(monkeypatch):
    monkeypatch.setattr(security.settings, "SUPABASE_URL", "")
    monkeypatch.setattr(
        security.settings,
        "SUPABASE_PUBLISHABLE_KEY",
        "",
    )

    with pytest.raises(HTTPException) as exc:
        run_async(security.verify_supabase_token("synthetic-token"))

    assert exc.value.status_code == 503
    assert exc.value.detail == "Authentication service is not configured."


def test_auth_accepts_valid_supabase_user(monkeypatch):
    configure_supabase(monkeypatch)

    expected_user = {
        "id": "00000000-0000-0000-0000-000000000001",
        "email": "synthetic@example.test",
    }

    fake_client = install_fake_client(
        monkeypatch,
        response=FakeResponse(200, expected_user),
    )

    result = run_async(
        security.verify_supabase_token("synthetic-valid-token")
    )

    assert result == expected_user
    assert fake_client.request_url == (
        "https://synthetic-project.supabase.co/auth/v1/user"
    )
    assert fake_client.request_headers["apikey"] == (
        "synthetic-publishable-key"
    )
    assert fake_client.request_headers["Authorization"] == (
        "Bearer synthetic-valid-token"
    )


@pytest.mark.parametrize("status_code", [401, 403])
def test_auth_rejects_invalid_or_expired_token(monkeypatch, status_code):
    configure_supabase(monkeypatch)

    install_fake_client(
        monkeypatch,
        response=FakeResponse(status_code, {"message": "Unauthorized"}),
    )

    with pytest.raises(HTTPException) as exc:
        run_async(
            security.verify_supabase_token("synthetic-invalid-token")
        )

    assert exc.value.status_code == 401
    assert exc.value.detail == (
        "Invalid or expired authentication token."
    )


def test_auth_rejects_unexpected_supabase_response(monkeypatch):
    configure_supabase(monkeypatch)

    install_fake_client(
        monkeypatch,
        response=FakeResponse(200, {"email": "missing-id@example.test"}),
    )

    with pytest.raises(HTTPException) as exc:
        run_async(
            security.verify_supabase_token("synthetic-token")
        )

    assert exc.value.status_code == 401
    assert exc.value.detail == "Invalid authentication response."


def test_auth_handles_supabase_server_error(monkeypatch):
    configure_supabase(monkeypatch)

    install_fake_client(
        monkeypatch,
        response=FakeResponse(500, {"message": "Internal error"}),
    )

    with pytest.raises(HTTPException) as exc:
        run_async(
            security.verify_supabase_token("synthetic-token")
        )

    assert exc.value.status_code == 503
    assert exc.value.detail == "Unable to verify authentication."


def test_auth_handles_supabase_timeout(monkeypatch):
    configure_supabase(monkeypatch)

    install_fake_client(
        monkeypatch,
        error=httpx.TimeoutException("synthetic timeout"),
    )

    with pytest.raises(HTTPException) as exc:
        run_async(
            security.verify_supabase_token("synthetic-token")
        )

    assert exc.value.status_code == 503
    assert exc.value.detail == "Authentication service timed out."


def test_auth_handles_supabase_network_error(monkeypatch):
    configure_supabase(monkeypatch)

    install_fake_client(
        monkeypatch,
        error=httpx.ConnectError("synthetic connection error"),
    )

    with pytest.raises(HTTPException) as exc:
        run_async(
            security.verify_supabase_token("synthetic-token")
        )

    assert exc.value.status_code == 503
    assert exc.value.detail == "Authentication service is unavailable."
