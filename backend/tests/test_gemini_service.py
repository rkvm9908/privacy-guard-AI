
import pytest

from app.services import gemini_service as gemini


@pytest.fixture
def configured_gemini(monkeypatch):
    monkeypatch.setattr(gemini.settings, "GEMINI_API_KEY", "synthetic-test-key")
    monkeypatch.setattr(gemini.settings, "GEMINI_MODEL", "synthetic-test-model")


def install_fake_client(monkeypatch, fake_generate):
    captured = {}

    class FakeModels:
        def generate_content(self, **kwargs):
            captured["generate_kwargs"] = kwargs
            return fake_generate()

    class FakeClient:
        def __init__(self, **kwargs):
            captured["client_kwargs"] = kwargs
            self.models = FakeModels()

    monkeypatch.setattr(gemini.genai, "Client", FakeClient)

    return captured


def test_generate_response_uses_timeout_retry_and_output_limits(
    monkeypatch,
    configured_gemini,
):
    captured = install_fake_client(
        monkeypatch,
        lambda: type("FakeResponse", (), {"text": "Hello from Gemini"})(),
    )

    result = gemini.generate_response(
        [{"role": "user", "parts": ["A synthetic test message"]}]
    )

    assert result == "Hello from Gemini"

    http_options = captured["client_kwargs"]["http_options"]
    generation_config = captured["generate_kwargs"]["config"]

    assert http_options.timeout == gemini.GEMINI_TIMEOUT_MS
    assert http_options.retry_options.attempts == 2
    assert http_options.retry_options.http_status_codes == (
        gemini.RETRYABLE_STATUS_CODES
    )
    assert generation_config.max_output_tokens == 1024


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
        gemini.generate_response([])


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
        gemini.generate_response([])


def test_generate_response_classifies_timeout(
    monkeypatch,
    configured_gemini,
):
    def fail():
        raise TimeoutError("Synthetic timeout")

    install_fake_client(monkeypatch, fail)

    with pytest.raises(gemini.GeminiTimeoutError):
        gemini.generate_response([])


def test_generate_response_rejects_empty_response(
    monkeypatch,
    configured_gemini,
):
    install_fake_client(
        monkeypatch,
        lambda: type("FakeResponse", (), {"text": "   "})(),
    )

    with pytest.raises(gemini.GeminiServiceError):
        gemini.generate_response([])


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
        gemini.generate_response([])


def test_generate_response_requires_configuration(monkeypatch):
    monkeypatch.setattr(gemini.settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(gemini.settings, "GEMINI_MODEL", "")

    with pytest.raises(gemini.GeminiServiceError):
        gemini.generate_response([])
