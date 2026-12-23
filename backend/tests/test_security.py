
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api.v1 import history
from app.core import dependencies
from app.core.dependencies import get_current_user


TEST_USER_ID = "00000000-0000-0000-0000-000000000001"
OTHER_USER_ID = "00000000-0000-0000-0000-000000000002"
TEST_CONVERSATION_ID = "00000000-0000-0000-0000-000000000010"


def make_auth_client():
    app = FastAPI()

    @app.get("/protected")
    async def protected_route(
        current_user: dict = Depends(get_current_user),
    ):
        return {"user_id": current_user["id"]}

    return TestClient(app)


def make_history_client():
    app = FastAPI()
    app.include_router(history.router, prefix="/api/v1")

    app.dependency_overrides[get_current_user] = lambda: {
        "id": TEST_USER_ID
    }

    return TestClient(app)


# ------------------------------------------
# AUTHENTICATION TESTS
# ------------------------------------------

def test_protected_route_rejects_missing_token():
    response = make_auth_client().get("/protected")

    assert response.status_code == 401
    assert response.json()["detail"] == "Authentication required."


def test_protected_route_rejects_invalid_token(monkeypatch):
    async def reject_token(_token):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token.",
        )

    monkeypatch.setattr(
        dependencies,
        "verify_supabase_token",
        reject_token,
    )

    response = make_auth_client().get(
        "/protected",
        headers={
            "Authorization": "Bearer synthetic-invalid-token"
        },
    )

    assert response.status_code == 401
    assert "synthetic-invalid-token" not in response.text


def test_protected_route_accepts_valid_token(monkeypatch):
    async def accept_token(_token):
        return {
            "id": TEST_USER_ID,
            "email": "synthetic@example.test",
        }

    monkeypatch.setattr(
        dependencies,
        "verify_supabase_token",
        accept_token,
    )

    response = make_auth_client().get(
        "/protected",
        headers={
            "Authorization": "Bearer synthetic-valid-token"
        },
    )

    assert response.status_code == 200
    assert response.json()["user_id"] == TEST_USER_ID


# ------------------------------------------
# HISTORY AUTHORIZATION TESTS
# ------------------------------------------

def test_user_cannot_access_another_users_conversation(
    monkeypatch,
):
    captured = {}

    def fake_get_conversation(user_id, conversation_id):
        captured["user_id"] = user_id
        captured["conversation_id"] = conversation_id

        # Simulate a conversation that does not belong to this user.
        return None, []

    monkeypatch.setattr(
        history,
        "_get_conversation",
        fake_get_conversation,
    )

    response = make_history_client().get(
        f"/api/v1/history/{TEST_CONVERSATION_ID}"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Conversation not found."

    assert captured["user_id"] == TEST_USER_ID
    assert captured["user_id"] != OTHER_USER_ID


def test_user_cannot_delete_another_users_conversation(
    monkeypatch,
):
    captured = {}

    def fake_delete_conversation(user_id, conversation_id):
        captured["user_id"] = user_id
        captured["conversation_id"] = conversation_id

        # No owned conversation was deleted.
        return False

    monkeypatch.setattr(
        history,
        "_delete_conversation",
        fake_delete_conversation,
    )

    response = make_history_client().delete(
        f"/api/v1/history/{TEST_CONVERSATION_ID}"
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Conversation not found."

    assert captured["user_id"] == TEST_USER_ID
    assert captured["user_id"] != OTHER_USER_ID


# ------------------------------------------
# DATABASE OWNERSHIP FILTER TESTS
# ------------------------------------------

class FakeResponse:
    def __init__(self, data):
        self.data = data
        self.count = len(data)


class FakeQuery:
    def __init__(self, client, table_name):
        self.client = client
        self.table_name = table_name
        self.filters = []

    def select(self, *_args, **_kwargs):
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def limit(self, *_args):
        return self

    def order(self, *_args, **_kwargs):
        return self

    def delete(self):
        return self

    def execute(self):
        self.client.calls.append({
            "table": self.table_name,
            "filters": list(self.filters),
        })

        if self.table_name == "conversations":
            return FakeResponse([{
                "id": TEST_CONVERSATION_ID,
                "title": "Synthetic conversation",
                "created_at": "2026-01-01T10:00:00Z",
                "updated_at": "2026-01-01T10:00:00Z",
            }])

        if self.table_name == "messages":
            return FakeResponse([])

        return FakeResponse([{
            "id": TEST_CONVERSATION_ID,
        }])


class FakeSupabaseClient:
    def __init__(self):
        self.calls = []

    def table(self, table_name):
        return FakeQuery(self, table_name)


def test_history_database_queries_apply_user_ownership_filter(
    monkeypatch,
):
    fake_client = FakeSupabaseClient()

    monkeypatch.setattr(
        history,
        "get_supabase_client",
        lambda: fake_client,
    )

    history._get_conversation(
        TEST_USER_ID,
        TEST_CONVERSATION_ID,
    )

    conversation_call = next(
        call for call in fake_client.calls
        if call["table"] == "conversations"
    )

    message_call = next(
        call for call in fake_client.calls
        if call["table"] == "messages"
    )

    assert ("user_id", TEST_USER_ID) in conversation_call["filters"]
    assert ("user_id", TEST_USER_ID) in message_call["filters"]


def test_history_delete_query_applies_user_ownership_filter(
    monkeypatch,
):
    fake_client = FakeSupabaseClient()

    monkeypatch.setattr(
        history,
        "get_supabase_client",
        lambda: fake_client,
    )

    history._delete_conversation(
        TEST_USER_ID,
        TEST_CONVERSATION_ID,
    )

    assert len(fake_client.calls) == 1

    delete_call = fake_client.calls[0]

    assert delete_call["table"] == "conversations"
    assert ("user_id", TEST_USER_ID) in delete_call["filters"]
    assert (
        "id",
        TEST_CONVERSATION_ID,
    ) in delete_call["filters"]
