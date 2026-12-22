from app.services.pii_detector import detect_pii


def test_detect_email():
    text = "Contact me at testuser@example.com"

    results = detect_pii(text)

    assert any(
        item["entity_type"] == "EMAIL_ADDRESS"
        for item in results
    )


def test_detect_indian_mobile():
    text = "My contact number is 9876543210"

    results = detect_pii(text)

    assert any(
        item["entity_type"] == "IN_PHONE_NUMBER"
        for item in results
    )


def test_detect_pan_format():
    text = "PAN reference: ABCDE1234F"

    results = detect_pii(text)

    assert any(
        item["entity_type"] == "IN_PAN"
        for item in results
    )


def test_empty_text():
    assert detect_pii("") == []


def test_detection_does_not_return_original_values():
    text = "Email: testuser@example.com"

    results = detect_pii(text)

    for item in results:
        assert "value" not in item
        assert "text" not in item