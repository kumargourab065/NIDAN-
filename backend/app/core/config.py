"""Centralized application configuration for Nidan backend."""

import os
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
PROMPTS_DIR = APP_DIR / "prompts"
TEMPLATES_DIR = APP_DIR / "templates"

# PostgreSQL
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:system@host.docker.internal:5432/voicedoc_ai",
)

# Local Faster Whisper STT
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "base.en")
WHISPER_CACHE_DIR = os.getenv("WHISPER_CACHE_DIR", "/app/whisper_models")
WHISPER_DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
WHISPER_COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
WHISPER_INITIAL_PROMPT = os.getenv(
    "WHISPER_INITIAL_PROMPT",
    (
        "Ultrasound medical report dictation. Terms: liver, CBD, common bile duct, "
        "gallbladder, pancreas, aorta, IVC, para-aortic area, spleen, right kidney, "
        "left kidney, bilateral ureters, urinary bladder, prostate, uterus, ovary, "
        "pouch of Douglas, portal vein, IHBR dilatation, parenchymal echogenicity, "
        "SOL, calculi, calculus, hydronephrosis, cortico medullary differentiation, "
        "peri renal area, Grade-I fatty liver, clinical correlation, cm, mm, cc, ml."
    ),
)

# Groq LLM
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GROQ_AUDIT_MODEL = os.getenv("GROQ_AUDIT_MODEL", "openai/gpt-oss-120b")
GROQ_TIMEOUT_SECONDS = float(os.getenv("GROQ_TIMEOUT_SECONDS", "8.0"))
