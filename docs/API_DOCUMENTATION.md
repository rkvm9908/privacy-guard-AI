# PrivacyGuard AI — API Documentation

**Document version:** 1.0  
**Status:** API contract draft  
**Base prefix:** `/api/v1`  
**Baseline:** `docs/PROJECT_BLUEPRINT.md`, `docs/SRS.md`, and `docs/ARCHITECTURE.md`

## 1. General API Rules

- Backend: Python + FastAPI.
- Content type for JSON requests and responses: `application/json`.
- All application endpoints except `GET /health` require authentication.
- Protected requests use the Supabase access token:
  `Authorization: Bearer <access_token>`.
- The backend verifies the token and derives the user identity from it.
- The client must not submit an owner/user ID as an authorization source.
- The backend must never log request message bodies, detected PII values, access tokens, or secrets.
- Only sanitized prompts may be sent to Gemini.
- If PII detection, redaction, or outgoing validation fails, the Gemini request must not be made.

## 2. Common Response and Error Format

Successful responses use the endpoint-specific JSON schema below.

Errors use this consistent structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "request_id": "optional-safe-correlation-id"
  }
}
```

The `message` field must be safe for display and must not include submitted text, detected values, credentials, provider secrets, or stack traces.

### 2.1 Common HTTP status codes

| Status | Meaning |
|---|---|
| 200 | Request completed |
| 201 | Resource created |
| 204 | Resource deleted successfully; no response body |
| 400 | Invalid operation or privacy processing could not safely continue |
| 401 | Missing, invalid, or expired authentication |
| 403 | Authenticated user is not allowed to access the resource |
| 404 | Resource not found or not visible to the current user |
| 422 | Request schema or field validation failed |
| 429 | Rate/quota limit reached |
| 500 | Unexpected internal error |
| 502 | External AI provider returned an unusable response |
| 503 | Required dependency is temporarily unavailable |

The implementation may use a more specific status where FastAPI or a provider requires it, but it must preserve the safe error body and privacy rules.

## 3. Endpoint Contracts

## 3.1 Health Check

**GET** `/health`

Authentication: Not required.

Purpose: Confirm that the FastAPI process is responding. This endpoint must not expose secrets, environment values, database contents, or detailed internal diagnostics.

Example response — 200:

```json
{
  "status": "ok"
}
```

## 3.2 Process Chat Message

**POST** `/api/v1/chat`

Authentication: Required.

Purpose: Process one user message through authentication, PII detection, redaction, outgoing validation, Gemini, response validation, and permitted sanitized persistence.

Example request:

```json
{
  "conversation_id": null,
  "message": "Write a sample email to contact alex@example.test about a meeting."
}
```

Field rules:
- `conversation_id`: UUID or null. Null starts a new conversation; a supplied ID must belong to the authenticated user.
- `message`: non-empty string, subject to a documented maximum length configured by the backend.

Example successful response — 200:

```json
{
  "conversation_id": "00000000-0000-4000-8000-000000000001",
  "user_message_id": "00000000-0000-4000-8000-000000000002",
  "assistant_message_id": "00000000-0000-4000-8000-000000000003",
  "sanitized_message": "Write a sample email to contact [EMAIL_1] about a meeting.",
  "answer": "Here is a sample meeting email...",
  "privacy_report": {
    "detected_categories": ["EMAIL_ADDRESS"],
    "category_counts": {
      "EMAIL_ADDRESS": 1
    },
    "redaction_count": 1,
    "sanitization_status": "passed",
    "response_validation_status": "passed"
  }
}
```

Contract notes:
- The example values are illustrative only.
- The `sanitized_message` field contains the redacted version, never the original submitted text.
- `privacy_report` contains categories and counts, not detected values or original-to-placeholder mappings.
- The backend must not call Gemini unless the outgoing prompt has passed sanitization validation.
- The backend stores only permitted sanitized content and safe metadata.
- A supplied conversation ID must be checked for ownership before it is read or changed.

Possible errors include 400 privacy processing blocked, 401 unauthenticated, 404 conversation unavailable, 422 invalid request, 429 provider quota, 502 provider failure, and 503 dependency unavailable.

## 3.3 List Conversation History

**GET** `/api/v1/history`

Authentication: Required.

Purpose: Return the authenticated user's conversations only.

Example response — 200:

```json
{
  "items": [
    {
      "id": "00000000-0000-4000-8000-000000000001",
      "title": "Meeting email",
      "created_at": "2026-12-23T10:00:00Z",
      "updated_at": "2026-12-23T10:02:00Z"
    }
  ],
  "total": 1
}
```

The implementation may add pagination parameters when required, without changing the ownership rule. Do not include original prompts or detected PII values.

## 3.4 Retrieve a Conversation

**GET** `/api/v1/history/{id}`

Authentication: Required.

Path parameter:
- `id`: conversation UUID.

Example response — 200:

```json
{
  "id": "00000000-0000-4000-8000-000000000001",
  "title": "Meeting email",
  "created_at": "2026-12-23T10:00:00Z",
  "messages": [
    {
      "id": "00000000-0000-4000-8000-000000000002",
      "role": "user",
      "content": "Write a sample email to contact [EMAIL_1] about a meeting.",
      "created_at": "2026-12-23T10:01:00Z"
    },
    {
      "id": "00000000-0000-4000-8000-000000000003",
      "role": "assistant",
      "content": "Here is a sample meeting email...",
      "created_at": "2026-12-23T10:02:00Z"
    }
  ]
}
```

Only sanitized user content and validated assistant content may be returned. A conversation not owned by the authenticated user must not be disclosed.

## 3.5 Delete a Conversation

**DELETE** `/api/v1/history/{id}`

Authentication: Required.

Purpose: Delete the authenticated user's conversation and associated records according to the implemented retention/deletion policy.

Successful response — 204: No response body.

The backend must verify ownership. It must not delete another user's records. Database foreign-key behavior and related privacy-report deletion must be defined in the SQL design and tested.

## 3.6 Analyze Synthetic Text for Privacy

**POST** `/api/v1/privacy/analyze`

Authentication: Required.

Purpose: Run the detection/redaction pipeline on synthetic or test text without calling Gemini and without creating a chat-history record.

Example request:

```json
{
  "text": "Contact the demo user at demo@example.test."
}
```

Example response — 200:

```json
{
  "sanitized_text": "Contact the demo user at [EMAIL_1].",
  "detected_categories": ["EMAIL_ADDRESS"],
  "category_counts": {
    "EMAIL_ADDRESS": 1
  },
  "redaction_count": 1,
  "sanitization_status": "passed"
}
```

The endpoint must not call an AI provider or persist the submitted text. Do not use real personal, financial, medical, confidential, or third-party data. Detection failures must return a safe error and must not return the original text in diagnostics.

## 3.7 Retrieve Privacy Statistics

**GET** `/api/v1/privacy/stats`

Authentication: Required.

Purpose: Return aggregate privacy statistics for the authenticated user only.

Example response — 200:

```json
{
  "processed_messages": 12,
  "redacted_messages": 8,
  "total_redactions": 15,
  "category_counts": {
    "EMAIL_ADDRESS": 7,
    "PHONE_NUMBER": 8
  }
}
```

Counts describe recorded detections and redactions. They do not prove that every sensitive value was detected or that a message is completely private.

## 3.8 Retrieve User Settings

**GET** `/api/v1/settings`

Authentication: Required.

Purpose: Retrieve settings for the authenticated user.

Example response — 200:

```json
{
  "preferences": {
    "privacy_notice_acknowledged": true
  },
  "updated_at": "2026-12-23T10:00:00Z"
}
```

Only settings that are actually implemented should be returned. The example preference is illustrative and does not imply that all retention controls already exist.

## 3.9 Update User Settings

**PUT** `/api/v1/settings`

Authentication: Required.

Purpose: Update supported preferences for the authenticated user.

Example request:

```json
{
  "preferences": {
    "privacy_notice_acknowledged": true
  }
}
```

Example response — 200:

```json
{
  "preferences": {
    "privacy_notice_acknowledged": true
  },
  "updated_at": "2026-12-23T10:05:00Z"
}
```

The backend must validate allowed preference keys and values. The client cannot choose or change the owner ID.

## 4. Authentication and Authorization

For every protected endpoint:

1. Read the access token from the Authorization Bearer header.
2. Verify the token with the configured Supabase authentication mechanism.
3. Reject missing, invalid, or expired tokens.
4. Derive the authenticated user ID from the verified token.
5. Apply backend ownership checks and database RLS.
6. Never rely on a user ID supplied in a request body, query string, or route parameter as proof of ownership.

The exact Supabase token-verification implementation will be selected during backend implementation and must follow the current supported Supabase approach.

## 5. PII and Logging Requirements

- Never log the request body for chat or privacy-analysis endpoints.
- Never log detected PII values or placeholder mappings.
- Never include submitted text in exception messages or error responses.
- Do not store original unsanitized prompts.
- Do not send original unsanitized prompts to Gemini.
- Ensure traces, analytics, and debugging middleware do not capture sensitive request bodies.
- Use safe request IDs for correlation without including message content.

## 6. API Validation and Test Matrix

| Test | Expected result |
|---|---|
| Missing/invalid bearer token | 401; no protected data access |
| Invalid chat body | 422; no Gemini call |
| Empty message | 422 |
| Valid synthetic message with email | Email redacted before Gemini |
| Multiple supported PII entities | All successfully detected supported values redacted |
| Detector failure | Safe error; no Gemini call |
| Redactor failure | Safe error; no Gemini call |
| Sanitized-output validation failure | Safe error; no Gemini call |
| Gemini quota/provider failure | Safe error; no original prompt leakage |
| AI response contains supported sensitive pattern | Flag or block according to response-validation policy |
| User requests another user's conversation | Access denied/not found; no data disclosed |
| Privacy analyze request | Detection/redaction only; no Gemini call and no persistence |
| Health check | Status only; no secrets or user data |

## 7. Contract Notes and Deferred Decisions

- Exact maximum request length, timeout values, rate limits, and pagination defaults will be set during implementation after checking the selected hosting/provider constraints.
- Exact supported India-specific identifier types will be selected and tested before custom recognizers are enabled.
- Exact privacy-report schema and database column constraints will be aligned with the SQL schema before implementation.
- The API contract must not be treated as permission to add endpoints, modules, or technologies outside the approved blueprint.
