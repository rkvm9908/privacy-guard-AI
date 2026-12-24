
from collections import defaultdict

import pytest

from app.services.pii_detector import detect_pii
from app.services.pii_redactor import (
    merge_overlaps,
    redact_pii,
)


# Synthetic test values only. Never use real personal information.
DATASET = [
    {
        "text": "Contact synthetic.user@example.test for support.",
        "expected": [("EMAIL_ADDRESS", "synthetic.user@example.test")],
    },
    {
        "text": "My mobile number is +91 98765 43210.",
        "expected": [("IN_PHONE_NUMBER", "+91 98765 43210")],
    },
    {
        "text": "My PAN is ABCDE1234F.",
        "expected": [("IN_PAN", "ABCDE1234F")],
    },
    {
        "text": "My Aadhaar number is 2345 6789 0123.",
        "expected": [("IN_AADHAAR", "2345 6789 0123")],
    },
    {
        "text": "My postal PIN code is 641001.",
        "expected": [("IN_POSTAL_CODE", "641001")],
    },
    {
        "text": "My bank IFSC is SBIN0001234.",
        "expected": [("IN_IFSC", "SBIN0001234")],
    },
    {
        "text": "My DOB is 15/08/2000.",
        "expected": [("IN_DOB", "15/08/2000")],
    },
    {
        "text": "My passport number is M1234567.",
        "expected": [("IN_PASSPORT", "M1234567")],
    },
    {
        "text": "My voter ID is ABC1234567.",
        "expected": [("IN_VOTER_ID", "ABC1234567")],
    },
    
    {
        "text": "My OTP is 482193.",
        "expected": [("SECRET_OTP", "482193")],
    },
    {
        "text": "My password is Synthetic@123.",
        "expected": [("SECRET_PASSWORD", "Synthetic@123.")],
    },
    {
        "text": "My PIN is 4821.",
        "expected": [("SECRET_PIN", "4821")],
    },
    {
        "text": "My CVV is 729.",
        "expected": [("SECRET_CVV", "729")],
    },
    {
        "text": "API key: synthetic_api_key_123456789",
        "expected": [
            ("SECRET_API_KEY", "synthetic_api_key_123456789")
        ],
    },
    {
        "text": "Access token: syntheticAccessToken123456",
        "expected": [
            ("SECRET_ACCESS_TOKEN", "syntheticAccessToken123456")
        ],
    },
    {
        "text": "Refresh token: syntheticRefreshToken123456",
        "expected": [
            ("SECRET_REFRESH_TOKEN", "syntheticRefreshToken123456")
        ],
    },
    {
        "text": "Recovery code: RC-1234-ABCD",
        "expected": [
            ("SECRET_RECOVERY_CODE", "RC-1234-ABCD")
        ],
    },

    {
        "text": "My bank account number is 123456789012.",
        "expected": [("IN_BANK_ACCOUNT", "123456789012")],
    },
    {
        "text": "Hello, welcome to our application.",
        "expected": [],
    },
    {
        "text": "Python is useful for backend development.",
        "expected": [],
    },
    {
        "text": "The weather is pleasant today.",
        "expected": [],
    },
]


def extract_expected_spans(text, expected):
    spans = set()

    for entity_type, value in expected:
        start = text.index(value)
        spans.add((entity_type, start, start + len(value)))

    return spans


def calculate_metrics(tp, fp, fn):
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0

    f1 = (
        2 * precision * recall / (precision + recall)
        if precision + recall
        else 0.0
    )

    return {
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "tp": tp,
        "fp": fp,
        "fn": fn,
    }


def evaluate_dataset():
    total = {"tp": 0, "fp": 0, "fn": 0}
    categories = defaultdict(
        lambda: {"tp": 0, "fp": 0, "fn": 0}
    )

    for sample in DATASET:
        text = sample["text"]

        expected = extract_expected_spans(
            text,
            sample["expected"],
        )

        actual_results = detect_pii(text)

        actual = {
            (
                item["entity_type"],
                item["start"],
                item["end"],
            )
            for item in actual_results
        }

        matched = expected & actual
        false_positives = actual - expected
        false_negatives = expected - actual

        total["tp"] += len(matched)
        total["fp"] += len(false_positives)
        total["fn"] += len(false_negatives)

        for entity_type, _, _ in matched:
            categories[entity_type]["tp"] += 1

        for entity_type, _, _ in false_positives:
            categories[entity_type]["fp"] += 1

        for entity_type, _, _ in false_negatives:
            categories[entity_type]["fn"] += 1

    return {
        "overall": calculate_metrics(**total),
        "categories": {
            name: calculate_metrics(**counts)
            for name, counts in sorted(categories.items())
        },
    }


def test_synthetic_dataset_evaluation():
    report = evaluate_dataset()

    print("\n========== PII EVALUATION ==========")
    print(f"Samples: {len(DATASET)}")

    overall = report["overall"]

    print(f"TP: {overall['tp']}")
    print(f"FP: {overall['fp']}")
    print(f"FN: {overall['fn']}")
    print(f"Precision: {overall['precision']:.4f}")
    print(f"Recall: {overall['recall']:.4f}")
    print(f"F1-score: {overall['f1']:.4f}")

    print("\nCategory metrics:")

    for category, metrics in report["categories"].items():
        print(
            f"{category}: "
            f"P={metrics['precision']:.3f}, "
            f"R={metrics['recall']:.3f}, "
            f"F1={metrics['f1']:.3f}, "
            f"TP={metrics['tp']}, "
            f"FP={metrics['fp']}, "
            f"FN={metrics['fn']}"
        )

    assert overall["tp"] + overall["fp"] + overall["fn"] > 0


def test_metric_calculation():
    result = calculate_metrics(tp=8, fp=2, fn=2)

    assert result["precision"] == pytest.approx(0.8)
    assert result["recall"] == pytest.approx(0.8)
    assert result["f1"] == pytest.approx(0.8)


def test_empty_metrics():
    result = calculate_metrics(tp=0, fp=0, fn=0)

    assert result["precision"] == 0
    assert result["recall"] == 0
    assert result["f1"] == 0
