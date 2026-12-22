# PrivacyGuard AI — System Architecture

**Document version:** 1.0  
**Status:** Design draft  
**Baseline:** `docs/PROJECT_BLUEPRINT.md` and `docs/SRS.md`

## 1. Architecture Overview

PrivacyGuard AI uses a client-server architecture. The React application communicates with a FastAPI backend. Supabase Auth supplies user identity and access tokens; Supabase PostgreSQL stores permitted sanitized application data. The backend runs PII detection and redaction before it calls Gemini.

### 1.1 Technology boundaries

| Layer | Technology | Responsibility |
|---|---|---|
| Web client | React + Vite, JavaScript | UI, session-aware requests, display of chat and privacy results |
| UI styling/navigation | Tailwind CSS, React Router | Responsive styling and page navigation |
| HTTP | Axios | Calls to the FastAPI API |
| API | Python + FastAPI | Request validation, authentication verification, orchestration |
| Schemas | Pydantic | Validate request and response data |
| PII detection | Microsoft Presidio + approved custom recognizers | Find supported sensitive entities |
| Redaction | Backend service | Replace detected values with placeholders and validate output |
| AI provider | Gemini API | Generate a response from a sanitized prompt |
| Authentication | Supabase Auth | Registration, login, session and access tokens |
| Database | Supabase PostgreSQL + RLS | Store sanitized conversations and user-owned settings |
| Hosting | Vercel + Render | Frontend and backend hosting |

## 2. Component Architecture

```mermaid
flowchart TB
    U[User] --> FE[React + Vite Frontend]
    FE -->|Sign in / session| SA[Supabase Auth]
    FE -->|HTTPS + Bearer token| API[FastAPI API]
    API --> AUTH[Verify Supabase access token]
    AUTH --> DET[PII Detection Service]
    DET --> RED[PII Redaction Service]
    RED --> CHECK[Outgoing Sanitization Validation]
    CHECK -->|Validated sanitized prompt only| GEM[Gemini API]
    GEM --> RV[AI Response Validator]
    RV --> DB[Supabase PostgreSQL]
    API --> DB
    DB --> API
    API --> FE
    FE -->|Chat + privacy report| U
```

The diagram represents logical responsibilities. The exact internal Python modules and React components remain those in the approved project blueprint.

## 3. Privacy-Critical Request Flow

1. The user signs in using Supabase Auth.
2. The frontend obtains the current session access token.
3. The frontend submits a chat request to `POST /api/v1/chat` using HTTPS and a Bearer token.
4. FastAPI validates the request and verifies the token with Supabase. The backend derives the user identity from the verified token.
5. The PII detection service analyzes the submitted text and returns supported entity spans and safe metadata.
6. The redaction service replaces detected values with category-based placeholders such as `[EMAIL_1]`.
7. The backend validates the redacted result. It must not log or persist the original prompt or detected values.
8. Only after successful validation does the backend send the sanitized prompt to Gemini.
9. The response validator checks the AI output for supported sensitive patterns. Unsafe output is not returned as a normal answer.
10. The backend stores only permitted sanitized message content and minimum privacy metadata.
11. The frontend displays the answer and privacy report.

### 3.1 Fail-closed boundary

If authentication fails, the request is rejected. If detection, redaction, or outgoing validation fails, the Gemini call is not made. The backend must never retry by sending the original text. A safe error response is returned.

### 3.2 Data boundary

- Original user text exists only in request-processing memory for the time required to detect and redact it.
- Original user text must not be written to logs, traces, analytics, database rows, error messages, or external AI requests.
- Detected raw values and original-to-placeholder mappings must not be persisted.
- Gemini receives sanitized prompts only.
- Persisted message content is sanitized content; privacy reports contain categories, counts, and safe processing metadata only.
- Backend credentials remain in backend environment variables.

## 4. Backend Responsibility Map

| Blueprint path | Responsibility |
|---|---|
| `backend/app/main.py` | Create FastAPI app, register routers, expose health check |
| `backend/app/api/v1/auth.py` | Authentication-related API integration only if required by the approved design; Supabase Auth remains the identity provider |
| `backend/app/api/v1/chat.py` | Chat endpoint and orchestration entry point |
| `backend/app/api/v1/privacy.py` | Privacy analysis and statistics endpoints |
| `backend/app/api/v1/history.py` | User-owned conversation retrieval and deletion |
| `backend/app/api/v1/settings.py` | User settings retrieval and update |
| `backend/app/core/config.py` | Environment-based configuration |
| `backend/app/core/security.py` | Token verification and identity extraction |
| `backend/app/core/dependencies.py` | Shared authentication and request dependencies |
| `backend/app/schemas/` | Pydantic request and response models |
| `backend/app/services/pii_detector.py` | PII detection |
| `backend/app/services/pii_redactor.py` | Placeholder replacement and sanitized-output validation |
| `backend/app/services/ai_service.py` | Backend-only Gemini communication |
| `backend/app/services/response_validator.py` | AI response inspection |
| `backend/app/services/chat_service.py` | Privacy pipeline orchestration and sanitized chat persistence |
| `backend/app/database/` | Supabase client and database operations |
| `backend/app/utils/logging_utils.py` | Safe logging configuration; never log message contents or secrets |

This is a responsibility guide, not permission to add or move files outside the approved structure.

## 5. Database Design

### 5.1 Entity relationship diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--o{ CONVERSATIONS : owns
    CONVERSATIONS ||--o{ MESSAGES : contains
    MESSAGES ||--o| PRIVACY_REPORTS : has
    AUTH_USERS ||--o| USER_SETTINGS : configures

    AUTH_USERS {
        uuid id PK
    }
    PROFILES {
        uuid id PK,FK
        text display_name
        timestamptz created_at
        timestamptz updated_at
    }
    CONVERSATIONS {
        uuid id PK
        uuid user_id FK
        text title
        timestamptz created_at
        timestamptz updated_at
    }
    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        text role
        text content
        timestamptz created_at
    }
    PRIVACY_REPORTS {
        uuid id PK
        uuid message_id FK
        jsonb category_counts
        integer redaction_count
        text validation_status
        timestamptz created_at
    }
    USER_SETTINGS {
        uuid user_id PK,FK
        jsonb preferences
        timestamptz updated_at
    }
```

The `AUTH_USERS` entity represents Supabase Auth's managed `auth.users` table; it is not an application-created table.

### 5.2 Planned table responsibilities

| Table | Ownership and content |
|---|---|
| `profiles` | One profile per authenticated user; basic non-sensitive profile fields |
| `conversations` | Conversation metadata and the authenticated owner |
| `messages` | Sanitized user message content and validated assistant response content |
| `privacy_reports` | Category counts, redaction count, and safe validation metadata; no raw detected values |
| `user_settings` | User-owned privacy and application preferences |

### 5.3 Database security requirements

- Enable RLS on all user-owned application tables.
- Policies must scope reads, inserts, updates, and deletes to the authenticated owner.
- The backend must derive identity from a verified access token; never trust a client-supplied owner ID.
- A message must be reachable only through a conversation owned by the authenticated user.
- Privacy reports must be reachable only through their associated message and owned conversation.
- Do not store original prompts, detected raw PII values, secrets, or original-to-placeholder mappings.
- Never expose the Supabase service-role key in the frontend.
- Exact SQL constraints, indexes, foreign-key actions, and RLS policies will be specified in the database implementation design before schema creation.

## 6. Frontend Responsibility Map

| Blueprint path | Responsibility |
|---|---|
| `frontend/src/pages/Login.jsx`, `Register.jsx` | Authentication screens |
| `frontend/src/pages/Dashboard.jsx` | Privacy statistics overview |
| `frontend/src/pages/Chat.jsx` | Chat input, answer, and privacy report |
| `frontend/src/pages/History.jsx` | User's sanitized conversation history |
| `frontend/src/pages/Settings.jsx` | Privacy and application settings |
| `frontend/src/services/supabase.js` | Supabase client and session access |
| `frontend/src/services/api.js` | Axios configuration and API requests |
| `frontend/src/routes/` | Public/protected route handling |
| `frontend/src/context/` | Shared session/application state |
| `frontend/src/components/` | Reusable UI components grouped by approved folders |

The frontend is not a trusted security boundary. Backend authentication, validation, redaction, authorization, and RLS remain mandatory.

## 7. Deployment View

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| V[Vercel: React Frontend]
    V -->|HTTPS API + access token| R[Render: FastAPI Backend]
    R -->|Auth verification / database access| S[Supabase Auth + PostgreSQL]
    R -->|Sanitized prompt only| G[Gemini API]
```

- Frontend secrets must not contain Gemini or Supabase service-role credentials.
- Backend secrets are configured in the Render environment.
- Supabase URL and publishable/anon key may be used by the frontend according to Supabase's intended client security model; RLS is mandatory.
- Configure CORS for the deployed frontend origin.
- Use HTTPS for deployed communication.
- Confirm provider terms, quotas, and free-tier behavior before public deployment.

## 8. Architecture Acceptance Checks

1. A chat request without a valid access token is rejected before user data access.
2. User identity is derived from the verified token, not the request body.
3. Gemini receives only the redacted and validated prompt.
4. Detection, redaction, or outgoing-validation failure prevents the Gemini call.
5. Logs and persisted records contain no original prompt or detected raw PII values.
6. A user cannot retrieve, change, or delete another user's conversations or settings.
7. AI response validation runs before a response is returned or persisted as a normal assistant answer.
8. Health checks do not expose credentials, environment values, or user data.

## 9. Design Decisions and Deferred Details

The following remain intentionally deferred to the corresponding design/implementation step:
- Exact supported India-specific identifier recognizers and their test datasets.
- Presidio recognizer configuration and confidence thresholds.
- Exact SQL column constraints, indexes, and deletion behavior.
- Detailed UI wireframes and visual design tokens.
- Exact Gemini model/version and provider request parameters.
- Retention options beyond the deletion behavior that is implemented and tested.

No technology, architecture layer, module, or folder has been added or replaced by this document.
