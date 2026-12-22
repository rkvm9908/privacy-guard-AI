# PrivacyGuard AI --- Project Blueprint

**Document:** Project Blueprint\
**Version:** 1.0\
**Status:** Agreed baseline --- implementation not yet started\
**Project type:** Full-stack AI + privacy + cybersecurity portfolio
application

------------------------------------------------------------------------

## 1. Project Overview

**Project name:** PrivacyGuard AI\
**Full title:** Privacy-Preserving AI Chatbot with Intelligent PII
Detection & Redaction Engine

PrivacyGuard AI is a privacy-focused AI chatbot. It detects personally
identifiable information (PII) in a user's message and redacts supported
sensitive values before sending the sanitized prompt to an external AI
provider.

The application provides a chat interface, privacy reports, sanitized
chat history, user authentication, and privacy settings.

### 1.1 Main objectives

-   Detect supported PII in user messages.
-   Replace sensitive values with placeholders before external AI
    processing.
-   Send sanitized prompts only to the configured AI provider.
-   Validate AI responses for unexpected sensitive information.
-   Show users what categories of PII were detected and redacted.
-   Securely manage accounts, conversations, and privacy settings.
-   Provide clear error handling when privacy checks or AI services
    fail.

### 1.2 Scope and honest claims

This is a portfolio/demo application, not a certified enterprise privacy
product. Automated PII detection can miss sensitive information or
produce false positives. The application must communicate this
limitation and must not claim 100% detection or complete privacy
protection.

Use synthetic/test data in demos. Do not submit real personal,
financial, medical, confidential, or third-party information to an
external AI provider during development or public demonstrations.

------------------------------------------------------------------------

## 2. Agreed Technology Stack --- v1.0

  -------------------------------------------------------------------------
  Layer                   Technology                Purpose
  ----------------------- ------------------------- -----------------------
  Frontend                React + Vite              Web application UI

  Frontend language       JavaScript                Client-side application
                                                    logic

  Styling                 Tailwind CSS              Responsive UI styling

  Routing                 React Router              Page navigation

  HTTP client             Axios                     Frontend/backend
                                                    communication

  Backend                 Python + FastAPI          REST API and
                                                    application services

  Validation              Pydantic                  Request and response
                                                    validation

  PII detection           Microsoft Presidio        PII recognition

  Additional detection    Custom regular            Supported
                          expressions/recognizers   India-specific patterns

  AI provider             Gemini API                AI-generated responses

  Database                Supabase PostgreSQL       Persistent application
                                                    data

  Authentication          Supabase Auth             User authentication

  Database security       PostgreSQL Row Level      User data isolation
                          Security (RLS)            

  Version control         Git + GitHub              Source control

  Frontend hosting        Vercel                    Frontend deployment

  Backend hosting         Render                    Backend deployment
  -------------------------------------------------------------------------

### 2.1 Environment compatibility

-   The development machine has Windows 10, 8 GB RAM, an Intel i3 CPU,
    and an HDD.
-   Keep local development lightweight. Do not require a local large
    language model.
-   Use a dedicated Python 3.11 or 3.12 virtual environment for the
    backend, subject to checking the selected Presidio package versions.
-   The existing Python 3.10 installation must not be changed or broken.
-   Avoid adding Docker or other heavy tools unless separately approved.

### 2.2 Free-tier deployment assumptions

Vercel, Render, Supabase, and Gemini may offer free tiers or free
quotas, but availability, limits, policies, and pricing can change.
Confirm current terms before deployment.

Potential limitations include sleeping/temporary backend instances,
paused free database projects, quota limits, and external AI
data-handling terms. The public demo must use synthetic information. Do
not describe free-tier deployment as production-grade privacy or
availability.

------------------------------------------------------------------------

## 3. System Architecture

### 3.1 High-level data flow

1.  User enters a message in the React chat interface.
2.  React sends the message and authenticated session token to FastAPI
    over HTTPS.
3.  FastAPI validates the request and verifies the Supabase access
    token.
4.  The PII detection service identifies supported sensitive entities.
5.  The redaction service replaces detected values with safe
    placeholders.
6.  The backend validates that the outgoing prompt is sanitized.
7.  Only the sanitized prompt is sent to Gemini.
8.  The response validator checks the AI response for unexpected
    sensitive information.
9.  The backend stores only permitted sanitized conversation content and
    privacy metadata.
10. React displays the response and privacy report.

### 3.2 Fail-closed privacy rule

If PII detection, redaction, or outgoing-prompt validation fails, the
backend must not send the original message to the external AI provider.
It must return a safe error response.

### 3.3 Data handling rules

-   Never send the original unsanitized user message to Gemini.
-   Never store original unsanitized prompts in the database.
-   Never write raw prompts, detected PII values, credentials, or API
    keys to application logs.
-   Store only sanitized messages and the minimum privacy metadata
    needed by the product.
-   Do not persist original-value-to-placeholder mappings in v1.0.
-   Do not reconstruct original PII in AI responses in v1.0.
-   Keep Gemini credentials on the backend only.
-   Verify authentication on the backend; never trust a user ID supplied
    by the client.
-   Enforce user ownership using Supabase RLS and backend authorization
    checks.
-   Apply HTTPS in deployed environments.
-   Use synthetic data for test cases and public demonstrations.

------------------------------------------------------------------------

## 4. Main Application Modules

The project has exactly eight main modules in the agreed v1.0 scope.

### Module 1 --- Authentication & User Management

-   User registration
-   User login and logout
-   Session handling
-   Protected application routes
-   Backend access-token verification
-   User profile basics

### Module 2 --- AI Chat Interface

-   New conversation
-   Message input and submission
-   AI response display
-   Conversation navigation
-   Loading and error states

### Module 3 --- PII Detection Engine

-   Detect supported person names where recognition is reliable
-   Detect email addresses
-   Detect phone numbers
-   Detect supported address patterns
-   Detect selected India-specific identifiers using carefully tested
    custom recognizers
-   Return entity category, position, and confidence metadata
-   Handle false positives and uncertain detections safely

### Module 4 --- PII Redaction Engine

-   Replace detected sensitive values with placeholders
-   Use consistent placeholders within a message, such as `[EMAIL_1]`
-   Produce redaction metadata without retaining original values
-   Validate the sanitized result
-   Block external AI calls if redaction fails

### Module 5 --- AI Integration

-   Backend-only Gemini API integration
-   Send sanitized prompts only
-   Handle provider errors and quota limits
-   Validate responses before returning them to the frontend
-   Keep AI provider integration isolated so another provider could be
    considered later only with approval

### Module 6 --- Privacy Dashboard

-   Total processed messages
-   PII detection counts by category
-   Redaction statistics
-   Privacy activity overview
-   Clear explanation that counts reflect detections, not guaranteed
    protection

### Module 7 --- Chat History Management

-   Save sanitized conversations
-   List a user's conversations
-   View a conversation
-   Delete a conversation
-   Ensure one user cannot access another user's history

### Module 8 --- Privacy & Security Settings

-   Privacy preferences
-   Data retention options where implemented
-   Chat deletion controls
-   Account settings
-   Clear privacy notices and limitations

------------------------------------------------------------------------

## 5. Planned Project Folder Structure

``` text
PrivacyGuard-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── chat/
│   │   │   ├── dashboard/
│   │   │   └── layout/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Chat.jsx
│   │   │   ├── History.jsx
│   │   │   └── Settings.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── supabase.js
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── auth.py
│   │   │       ├── chat.py
│   │   │       ├── privacy.py
│   │   │       ├── history.py
│   │   │       └── settings.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   └── dependencies.py
│   │   ├── schemas/
│   │   │   ├── chat.py
│   │   │   ├── privacy.py
│   │   │   └── user.py
│   │   ├── services/
│   │   │   ├── pii_detector.py
│   │   │   ├── pii_redactor.py
│   │   │   ├── ai_service.py
│   │   │   ├── chat_service.py
│   │   │   └── response_validator.py
│   │   ├── database/
│   │   │   ├── supabase.py
│   │   │   └── queries.py
│   │   ├── utils/
│   │   │   └── logging_utils.py
│   │   └── main.py
│   ├── tests/
│   │   ├── test_pii_detector.py
│   │   ├── test_pii_redactor.py
│   │   ├── test_chat.py
│   │   └── test_security.py
│   ├── requirements.txt
│   └── .env.example
│
├── database/
│   ├── schema.sql
│   ├── policies.sql
│   └── seed.sql
│
├── docs/
│   ├── PROJECT_BLUEPRINT.md
│   ├── SRS.md
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   └── TESTING.md
│
├── .gitignore
└── README.md
```

This is the planned structure. Create files as the relevant development
phase requires them. Do not create unnecessary empty files or
restructure the project without approval.

------------------------------------------------------------------------

## 6. Database Design

Use Supabase PostgreSQL.

  -----------------------------------------------------------------------
  Table                               Purpose
  ----------------------------------- -----------------------------------
  profiles                            Application profile information
                                      associated with an authenticated
                                      user

  conversations                       Conversation metadata and ownership

  messages                            Sanitized user messages and AI
                                      responses

  privacy_reports                     PII categories, counts, and safe
                                      processing metadata

  user_settings                       Privacy and application preferences
  -----------------------------------------------------------------------

### 6.1 Relationships

-   One authenticated user has one profile.
-   One authenticated user can own multiple conversations.
-   One conversation can contain multiple messages.
-   A message can have an associated privacy report.
-   One authenticated user can have one settings record.

### 6.2 Database security

-   Enable RLS on all user-owned tables.
-   Restrict reads, inserts, updates, and deletes to the owning
    authenticated user.
-   Do not trust client-supplied ownership IDs.
-   Do not store original PII values in privacy reports.
-   Never place Supabase service-role credentials in frontend code.
-   Use least-privilege credentials and backend authorization checks.

------------------------------------------------------------------------

## 7. Planned REST API Endpoints

All application endpoints use the `/api/v1` prefix.

  ---------------------------------------------------------------------------
  Method                  Endpoint                    Purpose
  ----------------------- --------------------------- -----------------------
  POST                    `/api/v1/chat`              Process a chat message
                                                      through the privacy
                                                      pipeline and AI service

  GET                     `/api/v1/history`           List the authenticated
                                                      user's conversations

  GET                     `/api/v1/history/{id}`      Retrieve an owned
                                                      conversation

  DELETE                  `/api/v1/history/{id}`      Delete an owned
                                                      conversation

  GET                     `/api/v1/privacy/stats`     Retrieve privacy
                                                      statistics

  POST                    `/api/v1/privacy/analyze`   Analyze synthetic/test
                                                      text without sending it
                                                      to an AI provider

  GET                     `/api/v1/settings`          Retrieve the
                                                      authenticated user's
                                                      settings

  PUT                     `/api/v1/settings`          Update the
                                                      authenticated user's
                                                      settings

  GET                     `/health`                   Backend health check
  ---------------------------------------------------------------------------

All protected endpoints must verify authentication and ownership.
Request/response schemas and error formats will be documented before
implementation.

------------------------------------------------------------------------

## 8. SDLC Implementation Plan

Follow these phases in order. Complete and verify each phase before
moving to the next.

### Phase 1 --- Requirement Analysis

-   Finalize objectives and scope.
-   Define user roles.
-   Define functional requirements.
-   Define non-functional requirements.
-   Define PII categories and limitations.
-   Prepare and approve `docs/SRS.md`.

### Phase 2 --- System Design

-   Confirm the agreed architecture.
-   Confirm folder structure.
-   Prepare database ER diagram.
-   Define API contracts.
-   Prepare UI wireframes and design system.
-   Document security and privacy boundaries.

### Phase 3 --- Environment Setup

-   Create GitHub repository.
-   Set up React + Vite frontend.
-   Set up Python virtual environment and FastAPI backend.
-   Check Presidio/Python compatibility.
-   Configure Supabase project.
-   Add safe environment-variable templates.
-   Verify frontend and backend run locally.

### Phase 4 --- Frontend Development

-   Authentication screens.
-   Dashboard.
-   Chat interface.
-   Privacy report UI.
-   History page.
-   Settings page.
-   Responsive layouts and loading/error states.

### Phase 5 --- Backend Development

-   FastAPI application configuration.
-   Authentication verification.
-   Pydantic request/response schemas.
-   Database integration.
-   API route implementation.
-   Safe error handling.

### Phase 6 --- PII Engine Development

-   Configure Presidio.
-   Add tested custom recognizers for selected Indian PII patterns.
-   Implement detection service.
-   Implement redaction service.
-   Add confidence handling and safe failure behavior.
-   Verify sanitized output before any external request.

### Phase 7 --- AI Integration

-   Configure Gemini through backend environment variables.
-   Send sanitized prompts only.
-   Handle provider errors and rate limits.
-   Validate AI responses.
-   Ensure original user PII is never restored into responses.

### Phase 8 --- Testing

-   Unit tests.
-   API tests.
-   Integration tests.
-   Authentication and authorization tests.
-   RLS isolation tests.
-   PII precision, recall, and F1-score evaluation on a labelled
    synthetic dataset.
-   Fail-closed tests.
-   Error and quota handling tests.

### Phase 9 --- Deployment

-   Deploy frontend to Vercel.
-   Deploy backend to Render.
-   Configure Supabase production settings.
-   Configure environment variables securely.
-   Configure CORS and HTTPS.
-   Test deployed workflows using synthetic data.
-   Document free-tier limitations.

### Phase 10 --- Documentation & Final Review

-   Complete README.
-   Complete architecture documentation.
-   Complete API documentation.
-   Complete testing report.
-   Add screenshots and demo instructions.
-   Review GitHub repository for secrets and accidental sensitive data.
-   Prepare final project demonstration.

------------------------------------------------------------------------

## 9. Testing Strategy and Acceptance Criteria

  -----------------------------------------------------------------------
  Test case                           Expected result
  ----------------------------------- -----------------------------------
  Email address in prompt             Detected and redacted

  Indian mobile number                Detected and redacted according to
                                      configured patterns

  Supported person name               Detected when recognizer confidence
                                      is sufficient

  Supported Indian identifier         Detected by the relevant tested
                                      recognizer

  Multiple PII values                 All supported detected entities are
                                      redacted

  Message without detected PII        Passes through unchanged after
                                      validation

  Detection service failure           External AI request is blocked

  Redaction service failure           External AI request is blocked

  Invalid authentication              Protected request is rejected

  User attempts to access another     Access is denied
  user's history                      

  AI provider unavailable             Safe error returned

  Sensitive-looking content in AI     Response validator flags or blocks
  response                            according to policy

  Delete conversation                 Owned conversation and associated
                                      records are deleted according to
                                      retention policy
  -----------------------------------------------------------------------

Measure PII detection using precision, recall, and F1-score against
labelled synthetic test cases. Report actual test results; do not invent
accuracy figures or claim perfect detection.

------------------------------------------------------------------------

## 10. Deployment Plan

  Component                       Planned service
  ------------------------------- -----------------
  React frontend                  Vercel
  FastAPI backend                 Render
  Authentication and PostgreSQL   Supabase
  AI responses                    Gemini API
  Source control                  GitHub

Free tiers are for a portfolio demonstration and may have quotas,
sleeping instances, paused projects, temporary storage, or changing
terms. Check current provider policies before deployment.

Never use real sensitive information in a public demo. The external AI
provider's data-handling terms must be reviewed before sending any
content. Redaction reduces exposure but does not guarantee that every
sensitive detail is removed.

------------------------------------------------------------------------

## 11. Development Rules --- Must Follow

1.  Follow the approved SDLC phases in order.
2.  Do not change the agreed technology stack without asking for
    approval.
3.  Do not change the agreed folder structure, architecture, or module
    scope without asking for approval.
4.  Do not add unnecessary libraries or services.
5.  Keep the application lightweight for an 8 GB RAM Windows laptop.
6.  Provide exact Windows PowerShell commands.
7.  Explain the purpose of important files and code.
8.  Give complete, consistent code for each implementation step.
9.  Test each feature before proceeding.
10. Keep `.env` files and secrets out of Git.
11. Never log or persist original unsanitized prompts.
12. Update this blueprint and related documentation only when a project
    decision is explicitly approved.
13. When the user says **"next"**, continue with the next necessary
    guided implementation step and provide only the code and commands
    needed for that step.
14. Do not silently redesign or replace previously agreed choices.

------------------------------------------------------------------------

## 12. Milestones

  Milestone   Deliverable
  ----------- -----------------------------------------
  M1          SRS and architecture approved
  M2          Frontend/backend environments working
  M3          Authentication and database integration
  M4          PII detection and redaction engine
  M5          AI integration
  M6          Dashboard and chat history
  M7          Security and testing
  M8          Deployment and GitHub documentation

------------------------------------------------------------------------

## 13. Current Project Status

-   [x] Project name selected.
-   [x] React + Vite frontend selected.
-   [x] FastAPI backend selected.
-   [x] Presidio + custom PII detection approach selected.
-   [x] Gemini API selected for initial AI integration.
-   [x] Supabase PostgreSQL/Auth/RLS selected.
-   [x] Vercel + Render deployment plan selected.
-   [x] Eight main modules defined.
-   [x] Planned folder structure defined.
-   [x] Initial database entities defined.
-   [x] Initial API endpoints defined.
-   [x] SDLC phases defined.
-   [ ] Phase 1: Detailed SRS v1.0 to be prepared and approved.
-   [ ] Phase 2: Detailed design documents and wireframes.
-   [ ] Phase 3 onward: Implementation not started.

**Next approved workflow step:** Phase 1 --- prepare the detailed
Software Requirements Specification (SRS v1.0).

------------------------------------------------------------------------

**Document control:** This file is the project's agreed v1.0 baseline.
Any future change to architecture, technologies, folder structure,
modules, or scope must be discussed and approved before implementation.
