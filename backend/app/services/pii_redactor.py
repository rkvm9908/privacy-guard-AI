
from __future__ import annotations

import math
from typing import Any


class RedactionError(ValueError):
    """Raised when PII entity spans or metadata are invalid."""


def _validate_entity(entity: Any) -> dict[str, Any]:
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

    # Critical secrets must win overlapping detections.
    if entity_type.startswith("SECRET_"):
        return 4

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
    if not isinstance(entities, list):
        raise RedactionError("Entities must be a list.")

    if not entities:
        return []

    validated = [_validate_entity(entity) for entity in entities]
    ordered = sorted(validated, key=lambda item: (item["start"], item["end"]))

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

    merged = []

    for group in groups:
        winner = max(
            group,
            key=lambda item: (
                _entity_priority(item["entity_type"]),
                item["end"] - item["start"],
                item["score"],
            ),
        )

        result = dict(winner)
        result["start"] = min(item["start"] for item in group)
        result["end"] = max(item["end"] for item in group)
        merged.append(result)

    return merged


def _build_replacements(
    text: str,
    entities: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if not isinstance(text, str) or not isinstance(entities, list):
        raise RedactionError("Invalid redaction input.")

    validated = [_validate_entity(entity) for entity in entities]

    for entity in validated:
        if entity["end"] > len(text):
            raise RedactionError("Entity span exceeds input length.")

    ordered = sorted(validated, key=lambda item: (item["start"], item["end"]))

    for previous, current in zip(ordered, ordered[1:]):
        if current["start"] < previous["end"]:
            raise RedactionError(
                "Overlapping entities must be merged before redaction."
            )

    counters: dict[str, int] = {}
    replacements = []

    for entity in ordered:
        entity_type = entity["entity_type"]
        counters[entity_type] = counters.get(entity_type, 0) + 1

        placeholder = f"[{entity_type}_{counters[entity_type]}]"

        # Fail closed if the user already typed a generated placeholder.
        if placeholder in text:
            raise RedactionError("Placeholder collision detected.")

        replacements.append({
            "start": entity["start"],
            "end": entity["end"],
            "placeholder": placeholder,
            "entity_type": entity_type,
            "score": entity["score"],
        })

    return replacements


def redact_pii(
    text: str,
    entities: list[dict[str, Any]],
) -> dict[str, Any]:
    replacements = _build_replacements(text, entities)

    sanitized_text = text

    for item in reversed(replacements):
        sanitized_text = (
            sanitized_text[:item["start"]]
            + item["placeholder"]
            + sanitized_text[item["end"]:]
        )

    metadata = [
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
        "redactions": metadata,
    }


def redact_pii_with_mapping(
    text: str,
    entities: list[dict[str, Any]],
) -> dict[str, Any]:
    """
    Creates a request-local placeholder mapping.
    Never persist or log placeholder_map.
    """
    replacements = _build_replacements(text, entities)

    result = redact_pii(text, entities)

    placeholder_map = {
        item["placeholder"]: text[item["start"]:item["end"]]
        for item in replacements
    }

    if len(placeholder_map) != len(replacements):
        raise RedactionError("Placeholder mapping validation failed.")

    return {
        **result,
        "placeholder_map": placeholder_map,
    }
