
from fastapi import FastAPI
from datetime import datetime, timezone

app = FastAPI(
    title="PrivacyGuard AI",
    description="Privacy-Preserving AI Chatbot with Intelligent PII Detection & Redaction Engine",
    version="1.0.0",
)


@app.get("/")
async def root():
    return {
        "message": "Welcome to PrivacyGuard AI API",
        "status": "running",
        "version": "1.0.0",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "application": "PrivacyGuard AI",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
