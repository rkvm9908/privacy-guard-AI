
import pytest

from app.services import gemini_service as gemini


@pytest.fixture
def configured_gemini(monkeypatch):
    monkeypatch.setattr(gemini.settings, "GEMINI_API_KEY", "synthetic-test-key")
    monkeypatch.setattr(gemini.settings, "GEMINI_MODEL", "synthetic-test-model")


def install_fake_client(monkeypatch, generate):
    class FakeModels:
        def generate_content(self, **kwargs):
            return generate()

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(gemini.genai, "Client", FakeClient)


def valid_contents():
    return [
        {
            "role": "user",
            "parts": [{"text": "Synthetic privacy-safe test prompt"}],
        }
    ]


def test_generate_response_classifies_rate_limit(
    monkeypatch,
    configured_gemini,
):
    class ProviderError(Exception):
        code = 429

    def fail():
        raise ProviderError("Synthetic provider error")

    install_fake_client(monkeypatch, fail)

    with pytest.raises(gemini.GeminiRateLimitError):
        gemini.generate_response(valid_contents())


def test_generate_response_classifies_provider_unavailable(
    monkeypatch,
    configured_gemini,
):
    class ProviderError(Exception):
        code = 503

    def fail():
        raise ProviderError("Synthetic provider error")

    install_fake_client(monkeypatch, fail)

    with pytest.raises(gemini.GeminiUnavailableError):
        gemini.generate_response(valid_contents())


def test_generate_response_classifies_timeout(
    monkeypatch,
    configured_gemini,
):
    def fail():
        raise TimeoutError("Synthetic timeout")

    install_fake_client(monkeypatch, fail)

    with pytest.raises(gemini.GeminiTimeoutError):
        gemini.generate_response(valid_contents())


def test_generate_response_rejects_oversized_response(
    monkeypatch,
    configured_gemini,
):
    oversized_text = "A" * (gemini.GEMINI_MAX_RESPONSE_CHARS + 1)

    install_fake_client(
        monkeypatch,
        lambda: type("FakeResponse", (), {"text": oversized_text})(),
    )

    with pytest.raises(gemini.GeminiResponseLimitError):
        gemini.generate_response(valid_contents())


def test_generate_response_rejects_max_token_finish_reason(
    monkeypatch,
    configured_gemini,
):
    fake_response = type(
        "FakeResponse",
        (),
        {
            "text": "This is an incomplete response",
            "candidates": [
                type(
                    "Candidate",
                    (),
                    {"finish_reason": "MAX_TOKENS"},
                )()
            ],
            "usage_metadata": None,
        },
    )()

    install_fake_client(monkeypatch, lambda: fake_response)

    with pytest.raises(gemini.GeminiIncompleteResponseError):
        gemini.generate_response(valid_contents())
