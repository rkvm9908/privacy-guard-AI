from __future__ import annotations

from typing import Any


class RedactionError(ValueError):
    """Raised when PII entity spans are invalid or overlap."""


def redact_pii(text: str, entities: list[dict[str, Any]]) -> dict[str, Any]:
    if not entities:
        return {
            "sanitized_text": text,
            "redaction_count": 0,
            "redactions": [],
        }

    text_length = len(text)
    validated: list[dict[str, Any]] = []

    for entity in entities:
        start = entity.get("start")
        end = entity.get("end")
        entity_type = entity.get("entity_type")
        score = entity.get("score")

        if (
            not isinstance(start, int)
            or not isinstance(end, int)
            or start < 0
            or end > text_length
            or start >= end
            or not entity_type
        ):
            raise RedactionError(
                f"Invalid entity span ({start}, {end}) for text of length {text_length}."
            )

        validated.append(entity)

    # Sort in original reading order and reject overlapping spans.
    ordered = sorted(validated, key=lambda item: (item["start"], item["end"]))
    for prev, curr in zip(ordered, ordered[1:]):
        if curr["start"] < prev["end"]:
            raise RedactionError(
                f"Overlapping entities detected: ({prev['start']}, {prev['end']}) "
                f"and ({curr['start']}, {curr['end']})."
            )

    # Assign placeholders in original reading order.
    counters: dict[str, int] = {}
    replacements: list[dict[str, Any]] = []
    for entity in ordered:
        entity_type = entity["entity_type"]
        counters[entity_type] = counters.get(entity_type, 0) + 1
        placeholder = f"[{entity_type}_{counters[entity_type]}]"
        replacements.append(
            {
                "start": entity["start"],
                "end": entity["end"],
                "placeholder": placeholder,
                "entity_type": entity_type,
                "score": entity["score"],
            }
        )

    sanitized_text = text
    for item in reversed(replacements):
        sanitized_text = (
            sanitized_text[: item["start"]]
            + item["placeholder"]
            + sanitized_text[item["end"] :]
        )

    redaction_metadata = [
        {
            "entity_type": item["entity_type"],
            "placeholder": item["placeholder"],
            "score": item["score"],
        }
        for item in replacements
    ]

    return {
        "sanitized_text": sanitized_text,
        "redaction_count": len(replacements),
        "redactions": redaction_metadata,
    }
