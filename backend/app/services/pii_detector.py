import logging

from presidio_analyzer import (
    AnalyzerEngine,
    Pattern,
    PatternRecognizer,
)
from presidio_analyzer.nlp_engine import NlpEngineProvider

logger = logging.getLogger(__name__)

CONFIDENCE_THRESHOLD = 0.45


def build_analyzer() -> AnalyzerEngine:
    """Initialize Presidio with a lightweight English NLP model."""

    configuration = {
        "nlp_engine_name": "spacy",
        "models": [
            {
                "lang_code": "en",
                "model_name": "en_core_web_sm",
            }
        ],
    }

    provider = NlpEngineProvider(
        nlp_configuration=configuration
    )

    nlp_engine = provider.create_engine()

    analyzer = AnalyzerEngine(
        nlp_engine=nlp_engine,
        supported_languages=["en"],
    )

    # Indian mobile number recognizer.
    # Supports 9876543210, 98765 43210, 98765-43210,
    # and an optional +91 country prefix.
    mobile_pattern = Pattern(
        name="indian_mobile",
        regex=(
            r"(?<!\d)(?:\+91[\s-]?)?"
            r"[6-9]\d{4}[ -]?\d{5}(?!\d)"
        ),
        score=0.85,
    )

    mobile_recognizer = PatternRecognizer(
        supported_entity="IN_PHONE_NUMBER",
        patterns=[mobile_pattern],
        supported_language="en",
    )

    # Aadhaar-like 12-digit identifier pattern.
    # This is format detection, not official identity verification.
    aadhaar_pattern = Pattern(
        name="aadhaar_format",
        regex=r"(?<!\d)(?:\d{4}[ -]?){2}\d{4}(?!\d)",
        score=0.70,
    )

    aadhaar_recognizer = PatternRecognizer(
        supported_entity="IN_AADHAAR",
        patterns=[aadhaar_pattern],
        supported_language="en",
    )

    # Indian PAN format.
    pan_pattern = Pattern(
        name="pan_format",
        regex=r"(?<![A-Z0-9])[A-Z]{5}\d{4}[A-Z](?![A-Z0-9])",
        score=0.90,
    )

    pan_recognizer = PatternRecognizer(
        supported_entity="IN_PAN",
        patterns=[pan_pattern],
        supported_language="en",
    )

    # Indian PIN code.
    pin_pattern = Pattern(
        name="indian_pin",
        regex=r"(?<!\d)[1-9]\d{5}(?!\d)",
        score=0.55,
    )

    pin_recognizer = PatternRecognizer(
        supported_entity="IN_POSTAL_CODE",
        patterns=[pin_pattern],
        supported_language="en",
    )

    # Common Indian address patterns.
    address_pattern = Pattern(
        name="indian_address",
        regex=(
            r"\b(?:No\.?\s*)?\d{1,4}[A-Za-z]?"
            r"(?:,\s*[\w .'-]+){0,3}"
            r",?\s*(?:Street|St|Road|Rd|Nagar|"
            r"Colony|Layout|Cross|Main Road)\b"
        ),
        score=0.65,
    )

    address_recognizer = PatternRecognizer(
        supported_entity="IN_ADDRESS",
        patterns=[address_pattern],
        supported_language="en",
    )

    for recognizer in [
        mobile_recognizer,
        aadhaar_recognizer,
        pan_recognizer,
        pin_recognizer,
        address_recognizer,
    ]:
        analyzer.registry.add_recognizer(recognizer)

    return analyzer


# Initialize once when the application starts importing this module.
analyzer = build_analyzer()


def detect_pii(text: str) -> list[dict]:
    """
    Detect supported PII.

    Never return the original detected text.
    Only return category, offsets and confidence.
    """

    if not isinstance(text, str):
        raise TypeError("Input must be a string.")

    if not text.strip():
        return []

    try:
        results = analyzer.analyze(
            text=text,
            language="en",
            score_threshold=CONFIDENCE_THRESHOLD,
        )

        entities = []

        for result in results:
            if result.start < 0 or result.end > len(text):
                raise ValueError("Invalid detection positions.")

            if result.start >= result.end:
                raise ValueError("Invalid detection range.")

            entities.append({
                "entity_type": result.entity_type,
                "start": result.start,
                "end": result.end,
                "score": round(float(result.score), 3),
            })

        entities.sort(
            key=lambda item: (
                item["start"],
                -(item["end"] - item["start"]),
                -item["score"],
            )
        )

        logger.info(
            "PII analysis completed. Entity count: %d",
            len(entities),
        )

        return entities

    except Exception:
        logger.error("PII detection failed.")
        raise
