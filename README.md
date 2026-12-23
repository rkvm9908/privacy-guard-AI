# 🔐 PrivacyGuard AI
### Privacy-Preserving AI Chatbot with Intelligent PII Detection & Redaction

<p align="center">
  <strong>Detect • Redact • Protect</strong>
</p>

<p align="center">
  An AI-powered chatbot designed to protect sensitive personal information before it reaches external AI services.
</p>

---

## 🌟 Overview

**PrivacyGuard AI** is a privacy-focused AI chatbot that uses intelligent Personally Identifiable Information (PII) detection and redaction to reduce the exposure of sensitive user information during AI interactions.

Before a message is sent to Google Gemini, the backend detects supported personal information, replaces sensitive values with safe placeholders, and validates the sanitized prompt.

The application also validates AI responses and provides privacy reports, secure authentication, and sanitized conversation history.

## ✨ Key Features

- **Intelligent PII Detection** – Identifies supported personal information using Microsoft Presidio and custom recognizers.
- **Automatic Data Redaction** – Replaces detected sensitive values with placeholders before AI processing.
- **Privacy-Preserving AI Chat** – Sends sanitized prompts to Google Gemini.
- **Response Validation** – Checks AI-generated responses for unexpected sensitive information.
- **Secure Authentication** – Google OAuth authentication using Supabase Auth.
- **Privacy Dashboard** – Displays privacy activity and detection statistics.
- **Sanitized Chat History** – Stores permitted sanitized conversations.
- **Privacy Settings** – Provides user-specific privacy preferences.
- **Responsive Interface** – Modern dark-themed UI with responsive layouts.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | Tailwind CSS, CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| PII Detection | Microsoft Presidio |
| Custom Detection | Regular Expressions, Custom Recognizers |
| AI Integration | Google Gemini API |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Database Security | PostgreSQL Row Level Security (RLS) |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[Authentication Verification]
    D --> E[PII Detection Engine]
    E --> F[PII Redaction Engine]
    F --> G[Sanitized Prompt Validation]
    G --> H[Google Gemini API]
    H --> I[Response Validation]
    I --> J[Privacy-Safe Response]
    J --> B
    C --> K[Supabase PostgreSQL]
    B --> L[Privacy Dashboard]
```

## 🔄 Privacy Processing Workflow

1. The user enters a message through the chat interface.
2. The frontend sends the request with an authenticated access token.
3. FastAPI verifies the user's authentication.
4. The PII detection engine identifies supported sensitive entities.
5. The redaction engine replaces detected values with placeholders.
6. The backend validates the sanitized prompt.
7. Only the sanitized prompt is sent to Google Gemini.
8. The AI response is checked by the response validation layer.
9. Permitted sanitized conversation content and privacy metadata are stored.
10. The frontend displays the AI response and privacy report.

### 🛡️ Privacy-First Design

- Original unsanitized prompts are not stored in the database.
- Original detected PII values are not included in privacy reports.
- Gemini API credentials remain on the backend.
- Authentication and user ownership are verified.
- Database access is protected using Row Level Security.
- External AI requests are blocked when detection, redaction, or outgoing-prompt validation fails.

## 📂 Main Application Modules

| Module | Description |
|---|---|
| Authentication | Secure user login, logout and session handling |
| AI Chat | Interactive AI-powered conversations |
| PII Detection | Identifies supported sensitive information |
| PII Redaction | Replaces sensitive values with placeholders |
| AI Integration | Processes sanitized prompts using Gemini |
| Privacy Dashboard | Displays detection and redaction statistics |
| Chat History | Manages sanitized conversations |
| Privacy Settings | Manages user privacy preferences |

## ⚙️ Local Installation & Setup

### Prerequisites

- Python 3.11 or 3.12 (compatible with selected dependencies)
- Node.js and npm
- Git
- Supabase project
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/rkvm9908/privacy-guard-AI.git
cd privacy-guard-AI
```

### 2. Backend Setup

```powershell
cd backend

python -m venv venv
.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

Configure the backend environment variables using the provided `.env.example` as reference.

Start the FastAPI server:

```powershell
uvicorn app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

FastAPI documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install
```

Configure the frontend environment variables using `.env.example`.

Start the development server:

```powershell
npm run dev
```

Frontend:

```text
http://localhost:5173
```

## 🔑 Environment Configuration

Configure the required environment variables using the project's `.env.example` files.

**Frontend configuration:**

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
VITE_API_BASE_URL=http://127.0.0.1:8000
```

**Backend configuration:**

```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
SUPABASE_SECRET_KEY=your_supabase_secret_key
GEMINI_API_KEY=your_gemini_api_key
```

Use the exact variable names required by the backend configuration. Never commit actual credentials or `.env` files to GitHub.

## 🗄️ Database

PrivacyGuard AI uses Supabase PostgreSQL for application data.

Main database entities:

- `profiles` – User profile information.
- `conversations` – Conversation metadata and ownership.
- `messages` – Sanitized messages and AI responses.
- `privacy_reports` – PII categories, counts and safe metadata.
- `user_settings` – User-specific preferences.

Row Level Security (RLS) helps ensure users can access only their own records.

## 🚀 Deployment

| Component | Hosting Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase |
| Authentication | Supabase Auth |
| AI Service | Google Gemini |

Production deployment requires correctly configured environment variables, OAuth redirect URLs, CORS origins, and HTTPS.

## 🧪 Testing

The project includes testing considerations for:

- Email and phone number detection.
- Multiple PII entities in a single message.
- Supported Indian-specific patterns.
- PII redaction consistency.
- Messages without detected PII.
- Authentication and authorization.
- User data isolation.
- Detection and redaction failures.
- AI provider errors.
- Response validation.

Use synthetic test information during development and demonstrations.

## ⚠️ Privacy & Limitations

PrivacyGuard AI is a portfolio and demonstration project, not a certified enterprise privacy solution.

Automated PII detection may produce false positives or miss sensitive information. Redaction reduces exposure but does not guarantee complete privacy protection.

Do not submit real personal, financial, medical, confidential, or third-party information during public demonstrations.

Review the external AI provider's data-handling terms before using the application.

## 🎯 Project Objective

The primary objective of PrivacyGuard AI is to demonstrate how intelligent PII detection, automated redaction, secure authentication, and AI response validation can be combined to build more privacy-conscious AI applications.

## 👨‍💻 Developer

**Mathuprasanth R K**

GitHub: [@rkvm9908](https://github.com/rkvm9908)

Project Repository: [PrivacyGuard AI](https://github.com/rkvm9908/privacy-guard-AI)

---

<p align="center">
  <strong>🔐 Privacy First. Smarter AI. Safer Conversations.</strong>
</p>

<p align="center">
  Built with ❤️ using Python, React, FastAPI and Google Gemini.
</p>
