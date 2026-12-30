"""FastAPI application entrypoint for Nidan backend."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.db.database import init_db
from app.services.transcription import whisper_service

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize PostgreSQL tables and load Faster Whisper model on startup."""
    init_db()
    whisper_service.start_background_load()
    yield


app = FastAPI(
    title="Nidan API",
    description="Local speech-to-medical-report transcription, structured LLM verification, audit, and observability",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
