
import logging
import re
from typing import Iterator

import phonenumbers
from phonenumbers import PhoneNumberMatcher

from presidio_analyzer import (
    AnalyzerEngine,
    Pattern,
    PatternRecognizer,
)
from presidio_analyzer.nlp_engine import NlpEngineProvider


logger = logging.getLogger(__name__)

# ---------------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------------

CONFIDENCE_THRESHOLD = 0.45

MAX_CHUNK_CHARS = 80_000
CHUNK_OVERLAP = 512

# Keep chunk settings smaller than spaCy's max_length.
# The model is loaded once and reused.

# ---------------------------------------------------------
# CONTEXT WORDS
# ---------------------------------------------------------

AADHAAR_CONTEXT = [
    "aadhaar",
    "aadhar",
    "uidai",
    "uid number",
    "aadhaar number",
]

PIN_CONTEXT = [
    "pin code",
    "pincode",
    "postal code",
    "postcode",
    "zip code",
]

ADDRESS_CONTEXT = [
    "address",
    "residing at",
    "lives at",
    "house number",
    "street address",
    "delivery address",
    "home address",
]

BANK_CONTEXT = [
    "bank account",
    "account number",
    "account no",
    "account details",
    "savings account",
]

UPI_CONTEXT = [
    "upi",
    "upi id",
    "payment id",
    "vpa",
]

DL_CONTEXT = [
    "driving licence",
    "driving license",
    "dl number",
    "licence number",
    "license number",
]

VOTER_ID_CONTEXT = [
    "voter id",
    "voter identification",
    "voter number",
    "elector id",
    "epic",
    "epic number",
]
# ---------------------------------------------------------
# REGEX HELPERS
# ---------------------------------------------------------

def add_pattern(
    analyzer: AnalyzerEngine,
    entity: str,
    name: str,
    regex: str,
    score: float,
    context: list[str] | None = None,
) -> None:
    """Register a custom Presidio recognizer."""

    recognizer = PatternRecognizer(
        supported_entity=entity,
        patterns=[
            Pattern(
                name=name,
                regex=regex,
                score=score,
            )
        ],
        supported_language="en",
        context=context or [],
    )

    analyzer.registry.add_recognizer(recognizer)


# ---------------------------------------------------------
# ANALYZER BUILDER
# ---------------------------------------------------------

def build_analyzer() -> AnalyzerEngine:
    """Build one reusable Presidio analyzer."""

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

    # -----------------------------------------------------
    # INDIAN MOBILE NUMBER
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_PHONE_NUMBER",
        "indian_mobile",
        (
            r"(?<!\d)"
            r"(?:\+91[\s-]?)?"
            r"[6-9]\d{4}[\s-]?\d{5}"
            r"(?!\d)"
        ),
        0.85,
    )

    # -----------------------------------------------------
    # AADHAAR
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_AADHAAR",
        "aadhaar_format",
        r"(?<!\d)(?:\d{4}[\s-]?){2}\d{4}(?!\d)",
        0.30,
        AADHAAR_CONTEXT,
    )

    # -----------------------------------------------------
    # PAN
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_PAN",
        "pan_format",
        r"(?i)(?<![A-Z0-9])[A-Z]{5}\d{4}[A-Z](?![A-Z0-9])",
        0.90,
    )

    # -----------------------------------------------------
    # INDIAN POSTAL PIN
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_POSTAL_CODE",
        "indian_pin",
        r"(?<!\d)[1-9]\d{5}(?!\d)",
        0.30,
        PIN_CONTEXT,
    )

    # -----------------------------------------------------
    # INDIAN ADDRESS
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_ADDRESS",
        "indian_address",
        (
            r"\b(?:No\.?\s*)?\d{1,4}[A-Za-z]?"
            r"(?:,\s*[\w .'-]+){0,3}"
            r",?\s*(?:Street|St|Road|Rd|Nagar|"
            r"Colony|Layout|Cross|Main Road)\b"
        ),
        0.65,
        ADDRESS_CONTEXT,
    )

    # -----------------------------------------------------
    # PERSON NAME - NATURAL LANGUAGE
    # -----------------------------------------------------

    person_patterns = [
        Pattern(
            name="name_after_my_name_is",
            regex=(
                r"(?i)(?<=my name is )"
                r"[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}"
            ),
            score=0.85,
        ),
        Pattern(
            name="name_after_i_am",
            regex=(
                r"(?i)(?<=i am )"
                r"[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}"
            ),
            score=0.80,
        ),
        Pattern(
            name="name_after_call_me",
            regex=(
                r"(?i)(?<=call me )"
                r"[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}"
            ),
            score=0.85,
        ),
        Pattern(
            name="name_after_this_is",
            regex=(
                r"(?i)(?<=this is )"
                r"[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}"
            ),
            score=0.80,
        ),
    ]

    person_recognizer = PatternRecognizer(
        supported_entity="PERSON",
        patterns=person_patterns,
        supported_language="en",
    )

    analyzer.registry.add_recognizer(person_recognizer)

    # -----------------------------------------------------
    # DATE OF BIRTH
    # -----------------------------------------------------

    dob_patterns = [
        Pattern(
            name="dob_numeric",
            regex=(
                r"(?i)(?<=date of birth is )"
                r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}"
            ),
            score=0.85,
        ),
        Pattern(
            name="dob_short",
            regex=(
                r"(?i)(?<=dob is )"
                r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}"
            ),
            score=0.85,
        ),
        Pattern(
            name="born_on",
            regex=(
                r"(?i)(?<=born on )"
                r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}"
            ),
            score=0.85,
        ),
    ]

    dob_recognizer = PatternRecognizer(
        supported_entity="IN_DOB",
        patterns=dob_patterns,
        supported_language="en",
    )

    analyzer.registry.add_recognizer(dob_recognizer)

    # -----------------------------------------------------
    # INDIAN PASSPORT
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_PASSPORT",
        "indian_passport",
        r"(?i)(?<![A-Z0-9])[A-Z]\d{7}(?![A-Z0-9])",
        0.30,
        ["passport", "passport number", "travel document"],
    )

    # -----------------------------------------------------
    # VOTER ID / EPIC
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_VOTER_ID",
        "indian_voter_id",
        r"(?i)(?<![A-Z0-9])[A-Z]{3}\d{7}(?![A-Z0-9])",
        0.30,
        ["voter id", "epic", "voter number", "elector id"],
    )

    # -----------------------------------------------------
    # DRIVING LICENCE
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_DRIVING_LICENSE",
        "indian_driving_license",
        (
            r"(?i)(?<![A-Z0-9])"
            r"[A-Z]{2}\s?\d{2}\s?\d{4}\s?\d{7}"
            r"(?![A-Z0-9])"
        ),
        0.30,
        DL_CONTEXT,
    )

    # -----------------------------------------------------
    # BANK ACCOUNT NUMBER
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_BANK_ACCOUNT",
        "bank_account_number",
        r"(?<!\d)\d{9,18}(?!\d)",
        0.30,
        BANK_CONTEXT,
    )

    # -----------------------------------------------------
    # IFSC CODE
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_IFSC",
        "indian_ifsc",
        r"(?i)(?<![A-Z0-9])[A-Z]{4}0[A-Z0-9]{6}(?![A-Z0-9])",
        0.90,
    )

    # -----------------------------------------------------
    # UPI ID
    # -----------------------------------------------------

    add_pattern(
        analyzer,
        "IN_UPI_ID",
        "upi_identifier",
        (
            r"(?i)(?<![A-Z0-9._-])"
            r"[A-Z0-9][A-Z0-9._-]{1,100}"
            r"@[A-Z][A-Z0-9.-]{1,30}"
            r"(?![A-Z0-9._-])"
        ),
        0.30,
        UPI_CONTEXT,
    )

    return analyzer


# Load the model only once.
analyzer = build_analyzer()



# ---------------------------------------------------------
# CRITICAL SECRET DETECTION
# ---------------------------------------------------------

SECRET_DETECTION_PATTERNS = [
    # OTP / verification codes
    (
        "SECRET_OTP",
        re.compile(
            r"""(?i)\b(?:otp|one[- ]time(?: password| passcode)?|verification code|authentication code)\b\s*(?:is|:|=|-)?\s*["']?(?P<value>\d{4,8})\b"""
        ),
        0.99,
    ),

    # Password with double quotes
    (
        "SECRET_PASSWORD",
        re.compile(
            r'(?i)\b(?:password|passwd|pwd|passphrase)\b\s*(?:is|:|=)\s*"(?P<value>[^"\r\n]{1,128})"'
        ),
        0.99,
    ),

    # Password with single quotes
    (
        "SECRET_PASSWORD",
        re.compile(
            r"""(?i)\b(?:password|passwd|pwd|passphrase)\b\s*(?:is|:|=)\s*'(?P<value>[^'\r\n]{1,128})'"""
        ),
        0.99,
    ),

    # Unquoted password
    (
        "SECRET_PASSWORD",
        re.compile(
            r"""(?i)\b(?:password|passwd|pwd|passphrase)\b\s*(?:is|:|=)\s*(?P<value>[^\s,;]{4,128})"""
        ),
        0.98,
    ),

    # PIN
    (
        "SECRET_PIN",
        re.compile(
            r"""(?i)\b(?:atm pin|security pin|pin)\b\s*(?:is|:|=)?\s*["']?(?P<value>\d{4,6})\b"""
        ),
        0.98,
    ),

    # CVV / CVC
    (
        "SECRET_CVV",
        re.compile(
            r"""(?i)\b(?:cvv|cvc|card verification value|card security code)\b\s*(?:is|:|=)?\s*["']?(?P<value>\d{3,4})\b"""
        ),
        0.99,
    ),

    # API key / client secret / secret key
    (
        "SECRET_API_KEY",
        re.compile(
            r"""(?i)\b(?:api[_ -]?key|secret[_ -]?key|client[_ -]?secret)\b\s*(?:is|:|=)\s*["']?(?P<value>[A-Za-z0-9_./+=-]{12,})"""
        ),
        0.99,
    ),

    # Access token
    (
        "SECRET_ACCESS_TOKEN",
        re.compile(
            r"""(?i)\baccess[_ -]?token\b\s*(?:is|:|=)\s*["']?(?P<value>[A-Za-z0-9_~+/=-]{12,})"""
        ),
        0.99,
    ),

    # Refresh token
    (
        "SECRET_REFRESH_TOKEN",
        re.compile(
            r"""(?i)\brefresh[_ -]?token\b\s*(?:is|:|=)\s*["']?(?P<value>[A-Za-z0-9_~+/=-]{12,})"""
        ),
        0.99,
    ),

    # JWT
    (
        "SECRET_JWT",
        re.compile(
            r"""(?P<value>eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,})"""
        ),
        0.99,
    ),

    # Common API key formats
    (
        "SECRET_API_KEY",
        re.compile(
            r"""(?P<value>\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b)"""
        ),
        0.99,
    ),

    # Private keys - PEM format
    (
        "SECRET_PRIVATE_KEY",
        re.compile(
            r"""(?P<value>-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]+?-----END [A-Z0-9 ]*PRIVATE KEY-----)"""
        ),
        0.99,
    ),

    # Recovery codes
    (
        "SECRET_RECOVERY_CODE",
        re.compile(
            r"""(?i)\b(?:recovery code|backup code|recovery key)\b\s*(?:is|:|=)\s*["']?(?P<value>[A-Z0-9-]{6,24})"""
        ),
        0.98,
    ),
]


def detect_contextual_secrets(
    text: str,
    offset: int = 0,
) -> list[dict]:
    """
    Detect critical secrets using contextual patterns.

    Only entity metadata and character positions are returned.
    Original values are never logged or retained.
    """

    results = []

    for entity_type, pattern, score in SECRET_DETECTION_PATTERNS:

        for match in pattern.finditer(text):

            start, end = match.span("value")

            if start >= end:
                continue

            results.append({
                "entity_type": entity_type,
                "start": offset + start,
                "end": offset + end,
                "score": score,
            })

    return results

# ---------------------------------------------------------
# CONTEXT COLLECTION
# ---------------------------------------------------------

def get_context(text: str) -> list[str]:
    """Find relevant context words without retaining input."""

    lowered = text.lower()

    context_groups = (
            AADHAAR_CONTEXT
            + PIN_CONTEXT
            + ADDRESS_CONTEXT
            + BANK_CONTEXT
            + UPI_CONTEXT
            + DL_CONTEXT
            + VOTER_ID_CONTEXT
        )

    return [
        phrase
        for phrase in context_groups
        if phrase in lowered
    ]


# ---------------------------------------------------------
# LARGE TEXT CHUNK PROCESSING
# ---------------------------------------------------------

def iter_chunks(
    text: str,
    chunk_size: int = MAX_CHUNK_CHARS,
    overlap: int = CHUNK_OVERLAP,
) -> Iterator[tuple[int, str]]:
    """Yield text chunks with absolute starting positions."""

    if chunk_size <= overlap or overlap < 0:
        raise ValueError("Invalid chunk configuration.")

    if len(text) <= chunk_size:
        yield 0, text
        return

    start = 0
    total_length = len(text)

    while start < total_length:

        end = min(
            start + chunk_size,
            total_length,
        )

        if end < total_length:
            boundary = text.rfind(
                " ",
                max(start, end - 1500),
                end,
            )

            if boundary > start:
                end = boundary

        yield start, text[start:end]

        if end >= total_length:
            break

        start = max(
            end - overlap,
            start + 1,
        )


# ---------------------------------------------------------
# PHONE NUMBER DETECTION
# ---------------------------------------------------------

def detect_phone_numbers(
    text: str,
    offset: int = 0,
) -> list[dict]:
    """Detect and validate phone numbers with phonenumbers."""

    results = []

    try:
        for match in PhoneNumberMatcher(
            text,
            "IN",
        ):
            number = match.number

            if not phonenumbers.is_valid_number(number):
                continue

            results.append({
                "entity_type": "IN_PHONE_NUMBER",
                "start": offset + match.start,
                "end": offset + match.end,
                "score": 0.95,
            })

    except Exception:
        logger.error("Phone number validation failed.")
        raise

    return results


# ---------------------------------------------------------
# MAIN PII DETECTION
# ---------------------------------------------------------

def detect_pii(text: str) -> list[dict]:
    """
    Detect supported PII and return metadata only.

    Never return or log original detected values.
    """

    if not isinstance(text, str):
        raise TypeError("Input must be a string.")

    if not text.strip():
        return []

    try:
        detections = {}

        for offset, chunk in iter_chunks(text):

            if not chunk.strip():
                continue

            # Presidio detection.
            results = analyzer.analyze(
                text=chunk,
                language="en",
                score_threshold=CONFIDENCE_THRESHOLD,
                context=get_context(chunk),
                entities=[
                    "PERSON",
                    "EMAIL_ADDRESS",
                    "PHONE_NUMBER",
                    "IN_PHONE_NUMBER",
                    "CREDIT_CARD",
                    "IN_AADHAAR",
                    "IN_PAN",
                    "IN_POSTAL_CODE",
                    "IN_ADDRESS",
                    "IN_DOB",
                    "IN_PASSPORT",
                    "IN_VOTER_ID",
                    "IN_DRIVING_LICENSE",
                    "IN_BANK_ACCOUNT",
                    "IN_IFSC",
                    "IN_UPI_ID",
                ],
            )

            chunk_results = []

            for result in results:

                start = offset + result.start
                end = offset + result.end

                if (
                    start < 0
                    or end > len(text)
                    or start >= end
                ):
                    raise ValueError(
                        "Invalid PII detection positions."
                    )

                chunk_results.append({
                    "entity_type": result.entity_type,
                    "start": start,
                    "end": end,
                    "score": round(float(result.score), 3),
                })

            # Additional validated phone detection.
            chunk_results.extend(
                detect_phone_numbers(
                    chunk,
                    offset,
                )
            )
# Additional contextual secret detection.
            chunk_results.extend(
                detect_contextual_secrets(
                    chunk,
                    offset,
                )
            )
            # Deduplicate identical detections.
            for entity in chunk_results:

                key = (
                    entity["entity_type"],
                    entity["start"],
                    entity["end"],
                )

                previous = detections.get(key)

                if (
                    previous is None
                    or entity["score"] > previous["score"]
                ):
                    detections[key] = entity

        entities = list(detections.values())

        entities.sort(
            key=lambda item: (
                item["start"],
                -(item["end"] - item["start"]),
                -item["score"],
            )
        )

        logger.info(
            "PII detection completed. Entities: %d, Characters: %d",
            len(entities),
            len(text),
        )

        return entities

    except Exception:
        # Never log original text or detected values.
        logger.error("PII detection failed.")
        raise
