from __future__ import annotations

from typing import Any


class RedactionError(ValueError):
    """Raised when PII entity spans are invalid or overlap."""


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

    The selected label is determined by category priority, then by
    longer original span, then by higher confidence score. No detected
    character in an overlapping group is left outside the merged span.
    """
    if not entities:
        return []

    validated: list[dict[str, Any]] = []

    for entity in entities:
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

        validated.append(dict(entity))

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
                float(item["score"]),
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
            or isinstance(start, bool)
            or not isinstance(end, int)
            or isinstance(end, bool)
            or start < 0
            or end > text_length
            or start >= end
            or not isinstance(entity_type, str)
            or not entity_type.strip()
            or not isinstance(score, (int, float))
            or isinstance(score, bool)
        ):
            raise RedactionError("Invalid entity span or metadata.")

        validated.append(dict(entity))

    ordered = sorted(
        validated,
        key=lambda item: (item["start"], item["end"]),
    )

    for previous, current in zip(ordered, ordered[1:]):
        if current["start"] < previous["end"]:
            raise RedactionError(
                "Overlapping entities must be merged before redaction."
            )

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
                "score": float(entity["score"]),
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
