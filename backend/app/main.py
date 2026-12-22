from fastapi import FastAPI

app = FastAPI(
    title="PrivacyGuard AI API",
    description="Privacy-Preserving AI Chatbot with Intelligent PII Detection and Redaction Engine",
    version="1.0.0"
)


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}
