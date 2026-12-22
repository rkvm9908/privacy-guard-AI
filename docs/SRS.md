# Software Requirements Specification (SRS)

**Project:** PrivacyGuard AI  
**Document version:** 1.0  
**Status:** Initial draft  
**Baseline:** `docs/PROJECT_BLUEPRINT.md`

## 1. Introduction

### 1.1 Purpose
This document defines the functional and non-functional requirements for PrivacyGuard AI, a privacy-focused AI chatbot that detects supported personally identifiable information (PII), redacts it, and sends only a sanitized prompt to the configured AI provider.

### 1.2 Scope
The application provides:
- User registration, login, logout, and protected sessions.
- An AI chat interface with privacy-aware message processing.
- PII detection and redaction before external AI processing.
- AI response validation.
- Privacy statistics and reports.
- Sanitized conversation history and deletion.
- User privacy and application settings.

The v1.0 application is a portfolio/demo system. It is not a certified privacy product and does not guarantee detection of every sensitive value.

### 1.3 Intended users
The v1.0 application supports registered end users. Each user can access only their own profile, conversations, messages, reports, and settings. Administrative roles are outside the agreed v1.0 scope unless separately approved.

### 1.4 Definitions
- **PII:** Information that can identify or relate to an individual.
- **Detection:** Recognition of supported PII entities in submitted text.
- **Redaction:** Replacement of detected values with placeholders.
- **Sanitized prompt:** The message after supported PII values have been replaced.
- **RLS:** PostgreSQL Row Level Security.

## 2. Overall Description

### 2.1 Product perspective
PrivacyGuard AI is a React + Vite frontend backed by a Python + FastAPI REST API. Supabase provides authentication and PostgreSQL storage. Microsoft Presidio and approved custom recognizers perform PII detection. Gemini generates AI responses using sanitized prompts only.

### 2.2 Operating environment
- Windows 10 development environment.
- Frontend: React, Vite, JavaScript, Tailwind CSS, React Router, Axios.
- Backend: Python 3.11 or 3.12 virtual environment, FastAPI, Pydantic.
- PII processing: Microsoft Presidio and tested custom recognizers.
- Data/authentication: Supabase Auth and PostgreSQL with RLS.
- AI provider: Gemini API, accessed only by the backend.
- Deployment: Vercel frontend and Render backend.

### 2.3 Constraints
- Preserve the approved architecture, technology stack, eight modules, and folder structure.
- Keep development lightweight for an 8 GB RAM Windows computer.
- Do not require a local large language model or Docker.
- Never expose API keys or Supabase service-role credentials in frontend code or Git.
- Use synthetic/test data for development and demonstrations.
- Never send original unsanitized prompts to Gemini or persist them in the database/logs.
- Do not persist original-value-to-placeholder mappings in v1.0.

### 2.4 Assumptions and dependencies
- Users have internet access for Supabase and Gemini connectivity.
- Supabase, Gemini, Vercel, and Render availability and free-tier limits may change.
- PII detection quality depends on recognizer coverage, language, context, and confidence thresholds.

## 3. Functional Requirements

### FR-01: Authentication and user management
1. The system shall allow a user to register and log in through Supabase Auth.
2. The system shall allow the authenticated user to log out.
3. The frontend shall protect authenticated application routes.
4. The backend shall verify the Supabase access token for protected requests.
5. The system shall associate application data with the authenticated user identity, not a client-supplied owner ID.

### FR-02: AI chat interface
1. The system shall allow an authenticated user to start a conversation.
2. The system shall accept a text message and submit it to the backend.
3. The system shall display the AI response, processing state, and safe error messages.
4. The system shall show a privacy report for the processed message.
5. The system shall support navigation between the user's conversations.

### FR-03: PII detection
1. The system shall detect supported email addresses and phone numbers.
2. The system shall detect supported person names and address patterns where recognition is sufficiently reliable.
3. The system shall use tested custom recognizers for selected India-specific identifiers.
4. The detector shall return entity category, text position, and confidence metadata without exposing detected values in logs or persisted reports.
5. The system shall handle uncertain detections conservatively and document known limitations.

### FR-04: PII redaction
1. The system shall replace detected PII values with category-based placeholders such as `[EMAIL_1]`.
2. The system shall use consistent placeholders for repeated values within a message where supported by the implementation.
3. The system shall produce safe metadata describing redaction categories and counts.
4. The system shall validate the sanitized output before external AI processing.
5. The system shall block the external AI request if detection, redaction, or validation fails.

### FR-05: AI integration and response validation
1. The backend shall keep Gemini credentials private.
2. The backend shall send only validated sanitized prompts to Gemini.
3. The system shall handle provider errors, timeouts, and quota limits with safe responses.
4. The system shall inspect AI responses for supported sensitive patterns before returning them.
5. The system shall not restore original PII values into AI responses.

### FR-06: Privacy dashboard
1. The system shall display the authenticated user's processed-message totals.
2. The system shall display detected PII counts by category and redaction statistics.
3. The system shall present privacy activity in a clear visual summary.
4. The dashboard shall explain that statistics represent detections and do not guarantee complete protection.

### FR-07: Chat history management
1. The system shall save permitted sanitized conversation content and minimum required metadata.
2. The system shall list conversations belonging to the authenticated user.
3. The system shall allow the user to view an owned conversation.
4. The system shall allow the user to delete an owned conversation and its associated records according to the implemented retention policy.
5. The system shall deny access to another user's conversation data.

### FR-08: Privacy and security settings
1. The system shall allow the user to view and update supported privacy/application preferences.
2. The system shall provide chat deletion controls.
3. The system shall display privacy notices, data-handling information, and detection limitations.
4. The system shall not claim settings or retention behavior that have not been implemented.

## 4. External Interface Requirements

### 4.1 User interface
The web interface shall provide registration, login, dashboard, chat, history, and settings pages. It shall provide responsive layouts, clear loading states, validation feedback, and safe error messages.

### 4.2 API interface
Application REST endpoints shall use the `/api/v1` prefix. The planned endpoints are:
- `POST /api/v1/chat`
- `GET /api/v1/history`
- `GET /api/v1/history/{id}`
- `DELETE /api/v1/history/{id}`
- `GET /api/v1/privacy/stats`
- `POST /api/v1/privacy/analyze`
- `GET /api/v1/settings`
- `PUT /api/v1/settings`
- `GET /health`

Protected endpoints shall require valid authentication and enforce ownership. Detailed request/response schemas will be documented in the API design phase.

### 4.3 Third-party interfaces
- Supabase Auth for authentication and access tokens.
- Supabase PostgreSQL for application data.
- Gemini API for AI responses, receiving sanitized prompts only.

## 5. Data Requirements

The database shall use the following planned tables:
- `profiles`: application profile linked to an authenticated user.
- `conversations`: conversation metadata and ownership.
- `messages`: sanitized user messages and AI responses.
- `privacy_reports`: PII categories, counts, and safe processing metadata.
- `user_settings`: user privacy and application preferences.

RLS shall be enabled on all user-owned tables. Policies shall restrict operations to the owning authenticated user. Original unsanitized prompts, detected PII values, secrets, and original-to-placeholder mappings shall not be stored.

## 6. Non-Functional Requirements

### NFR-01: Security
- All deployed traffic shall use HTTPS.
- Backend authentication and authorization shall be enforced on protected endpoints.
- Secrets shall be stored in environment variables and excluded from version control.
- Logs shall not contain raw prompts, detected PII values, access tokens, or API keys.
- The system shall fail closed when privacy processing cannot be verified.

### NFR-02: Privacy
- Only sanitized prompts may be sent to the external AI provider.
- Only permitted sanitized content and minimum privacy metadata may be persisted.
- Public demonstrations shall use synthetic data.
- Privacy notices shall clearly describe limitations and third-party processing.

### NFR-03: Reliability
- Provider and database failures shall produce controlled error responses.
- A privacy pipeline failure shall never trigger a fallback that sends the original prompt.
- The frontend shall communicate loading, success, and failure states.

### NFR-04: Performance
- The application shall avoid unnecessary heavyweight local services.
- API and UI operations shall provide reasonable response times under the selected free-tier environment.
- External provider latency and free-tier cold starts shall be documented as dependencies.

### NFR-05: Usability and compatibility
- The interface shall be responsive and usable on common desktop and mobile screen sizes.
- Forms shall provide understandable validation messages.
- Development instructions shall target the agreed Windows environment.

### NFR-06: Maintainability
- Frontend, API, detection, redaction, AI, and database responsibilities shall remain separated according to the approved project structure.
- Code shall use clear names and consistent error handling.
- Automated tests shall cover privacy-critical behavior.

## 7. Security and Privacy Rules

1. Original unsanitized user messages must never be sent to Gemini.
2. Original unsanitized prompts and detected raw PII values must never be written to application logs.
3. Original unsanitized prompts must never be persisted in the database.
4. Original-value-to-placeholder mappings must not be persisted in v1.0.
5. If detection, redaction, or outgoing validation fails, the external AI call must be blocked.
6. The backend must verify the user's access token and derive identity from the verified token.
7. RLS and backend authorization checks must prevent cross-user data access.
8. Supabase service-role keys and Gemini API keys must remain backend-only.
9. AI responses must be checked for unexpected supported sensitive information.
10. Automated detection may miss PII or produce false positives; the product must communicate this limitation.

## 8. Acceptance Criteria

The v1.0 release is acceptable when:
- A user can register, log in, and log out.
- Protected endpoints reject invalid or missing authentication.
- Supported synthetic email and phone test values are detected and redacted.
- Other configured recognizers pass their documented synthetic test cases.
- The outgoing Gemini request contains only the sanitized prompt.
- Detection, redaction, or validation failures block the Gemini request.
- Sanitized conversations can be saved, listed, viewed, and deleted by their owner.
- Cross-user access attempts are denied by backend checks and RLS.
- Privacy statistics display category counts without storing raw PII.
- AI provider failures return safe, understandable errors.
- Unit, API, integration, and security tests pass for the implemented scope.
- Deployment and documentation accurately describe free-tier and detection limitations.

## 9. Testing Approach

Testing shall include unit tests for detection and redaction, API tests for request validation and authentication, integration tests for the privacy-to-AI pipeline, RLS ownership tests, failure-path tests, and labelled synthetic-data evaluation using precision, recall, and F1-score. Metrics shall be reported from actual test results only.

## 10. Out of Scope for v1.0

- Certified enterprise or regulatory compliance claims.
- Guaranteed detection of every possible PII type or language.
- Local large language model hosting.
- Restoring original PII values into AI responses.
- Persisting original-to-placeholder mappings.
- Administrative roles and admin dashboards.
- Additional AI providers without approval.
- Unapproved changes to the agreed stack, architecture, modules, or folder structure.

## 11. Approval and Change Control

This SRS follows the approved v1.0 project blueprint. Any change to the technology stack, architecture, folder structure, module scope, or privacy boundaries must be discussed and explicitly approved before implementation.

**Next SDLC step after SRS review:** Phase 2 — System Design.
