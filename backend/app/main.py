from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Privacy-Preserving AI Chatbot with "
        "Intelligent PII Detection & Redaction Engine"
    ),
    version=settings.APP_VERSION,
)


# Frontend communication
allowed_origins = list({
    settings.FRONTEND_URL,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
})

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


# Operational health check
@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok"}


# Application information
@app.get("/", tags=["General"])
async def root():
    return {
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
    }


# Versioned application APIs
app.include_router(api_router)