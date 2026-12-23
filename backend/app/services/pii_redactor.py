
from __future__ import annotations

import math
from typing import Any


class RedactionError(ValueError):
    """Raised when PII entity spans or metadata are invalid."""


def _validate_entity(entity: Any) -> dict[str, Any]:
    """Validate and copy one detected entity."""

    if not isinstance(entity, dict):
        raise RedactionError("Invalid detected entity.")

    start = entity.get("start")
    end = entity.get("end")
    entity_type = entity.get("entity_type")
    score = entity.get("score")

    if (
        not isinstance(start, int)
        or isinstance(start, bool)
        or not isinstance(end, int)
        or isinstance(end, bool)
        or start < 0
        or start >= end
        or not isinstance(entity_type, str)
        or not entity_type.strip()
        or not isinstance(score, (int, float))
        or isinstance(score, bool)
    ):
        raise RedactionError("Invalid detected entity metadata.")

    score = float(score)

    if not math.isfinite(score) or not 0.0 <= score <= 1.0:
        raise RedactionError("Invalid detection confidence score.")

    validated = dict(entity)
    validated["score"] = score

    return validated


def _entity_priority(entity_type: str) -> int:
    """Return the agreed label priority for overlapping detections."""

    if entity_type.startswith("IN_"):
        return 3

    if entity_type == "CREDIT_CARD":
        return 2

    if entity_type == "EMAIL_ADDRESS":
        return 1

    return 0


def merge_overlaps(
    entities: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """
    Merge overlapping entity spans into their complete union.

    Label selection:
    1. Entity category priority.
    2. Longer original span.
    3. Higher confidence score.

    No detected character in an overlapping group is left outside
    the resulting merged span.
    """

    if not isinstance(entities, list):
        raise RedactionError("Entities must be a list.")

    if not entities:
        return []

    validated = [
        _validate_entity(entity)
        for entity in entities
    ]

    ordered = sorted(
        validated,
        key=lambda item: (item["start"], item["end"]),
    )

    groups: list[list[dict[str, Any]]] = []
    current_group: list[dict[str, Any]] = []
    current_end = -1

    for entity in ordered:

        if current_group and entity["start"] < current_end:
            current_group.append(entity)
            current_end = max(current_end, entity["end"])

        else:

            if current_group:
                groups.append(current_group)

            current_group = [entity]
            current_end = entity["end"]

    if current_group:
        groups.append(current_group)

    merged: list[dict[str, Any]] = []

    for group in groups:

        winner = max(
            group,
            key=lambda item: (
                _entity_priority(item["entity_type"]),
                item["end"] - item["start"],
                item["score"],
            ),
        )

        merged_entity = dict(winner)

        merged_entity["start"] = min(
            item["start"] for item in group
        )

        merged_entity["end"] = max(
            item["end"] for item in group
        )

        merged.append(merged_entity)

    return merged


def redact_pii(
    text: str,
    entities: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Replace detected PII with non-reversible placeholders.

    Original PII values are never included in returned metadata.

    Overlapping entities must be merged before this function runs.
    Invalid metadata raises RedactionError instead of returning
    potentially unsafe text.
    """

    if not isinstance(text, str):
        raise RedactionError("Input text must be a string.")

    if not isinstance(entities, list):
        raise RedactionError("Entities must be a list.")

    if not entities:
        return {
            "sanitized_text": text,
            "redaction_count": 0,
            "redactions": [],
        }

    text_length = len(text)

    validated = [
        _validate_entity(entity)
        for entity in entities
    ]

    for entity in validated:

        if entity["end"] > text_length:
            raise RedactionError("Entity span exceeds input length.")

    ordered = sorted(
        validated,
        key=lambda item: (item["start"], item["end"]),
    )

    # Overlaps must never reach the replacement stage.
    for previous, current in zip(ordered, ordered[1:]):

        if current["start"] < previous["end"]:
            raise RedactionError(
                "Overlapping entities must be merged before redaction."
            )

    counters: dict[str, int] = {}
    replacements: list[dict[str, Any]] = []

    for entity in ordered:

        entity_type = entity["entity_type"]

        counters[entity_type] = (
            counters.get(entity_type, 0) + 1
        )

        placeholder = (
            f"[{entity_type}_{counters[entity_type]}]"
        )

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

    # Replace from right to left to preserve original offsets.
    for item in reversed(replacements):

        sanitized_text = (
            sanitized_text[:item["start"]]
            + item["placeholder"]
            + sanitized_text[item["end"]:]
        )

    # Store metadata only. Never store original detected values.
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
