"""Local Faster Whisper transcription service for VoiceDoc AI."""

import logging
import os
import tempfile
import threading
from typing import Any, Dict, List, Optional

from faster_whisper import WhisperModel

from app.core.config import (
    WHISPER_CACHE_DIR as CACHE_DIR,
    WHISPER_COMPUTE_TYPE as COMPUTE_TYPE,
    WHISPER_DEVICE as DEVICE,
    WHISPER_INITIAL_PROMPT as MEDICAL_INITIAL_PROMPT,
    WHISPER_MODEL as DEFAULT_MODEL,
)

logger = logging.getLogger("voicedoc.transcription")


class WhisperService:
    """Manages local Faster Whisper model lifecycle and audio transcription."""

    def __init__(self) -> None:
        self._model: Optional[WhisperModel] = None
        self._lock = threading.Lock()
        self.status: str = "loading"
        self.model_name: str = DEFAULT_MODEL
        self.device: str = DEVICE
        self.compute_type: str = COMPUTE_TYPE
        self.error_message: Optional[str] = None

    def load_model(self) -> None:
        """Download (if needed) and load the Faster Whisper model into memory."""
        with self._lock:
            if self._model is not None:
                self.status = "ready"
                return
            try:
                self.status = "loading"
                os.makedirs(CACHE_DIR, exist_ok=True)
                logger.info(
                    "Loading Faster Whisper model '%s' (device=%s, compute=%s, cache=%s)...",
                    self.model_name,
                    self.device,
                    self.compute_type,
                    CACHE_DIR,
                )
                self._model = WhisperModel(
                    self.model_name,
                    device=self.device,
                    compute_type=self.compute_type,
                    download_root=CACHE_DIR,
                )
                self.status = "ready"
                self.error_message = None
                logger.info("Faster Whisper model '%s' is ready.", self.model_name)
            except Exception as exc:
                self.status = "error"
                self.error_message = str(exc)
                logger.exception("Failed to load Faster Whisper model: %s", exc)

    def start_background_load(self) -> None:
        """Start loading the model in a background daemon thread."""
        t = threading.Thread(target=self.load_model, daemon=True)
        t.start()

    def get_status(self) -> Dict[str, Any]:
        """Return current model status for /api/model-status."""
        return {
            "status": self.status,
            "model": self.model_name,
            "device": self.device,
            "computeType": self.compute_type,
            "message": self.error_message
            or ("Model loaded and ready" if self.status == "ready" else "Loading Whisper model..."),
        }

    def transcribe_bytes(
        self, audio_bytes: bytes, suffix: str = ".webm", previous_text: str = ""
    ) -> Dict[str, Any]:
        """
        Transcribe audio bytes locally using Faster Whisper with VAD silence filtering.
        Temporary audio file is deleted immediately after transcription.
        """
        if self._model is None:
            self.load_model()
        if self._model is None:
            raise RuntimeError(f"Whisper model unavailable: {self.error_message}")

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
                tmp.write(audio_bytes)
                tmp_path = tmp.name

            segments_gen, info = self._model.transcribe(
                tmp_path,
                language="en",
                beam_size=5,
                initial_prompt=MEDICAL_INITIAL_PROMPT,
                vad_filter=True,
                vad_parameters={"min_silence_duration_ms": 400},
                condition_on_previous_text=False,
            )

            segments: List[Dict[str, Any]] = []
            texts: List[str] = []
            for seg in segments_gen:
                clean = seg.text.strip()
                if clean:
                    segments.append(
                        {
                            "start": round(seg.start, 2),
                            "end": round(seg.end, 2),
                            "text": clean,
                        }
                    )
                    texts.append(clean)

            raw_text = " ".join(texts).strip()
            deduped_text = deduplicate_overlap(previous_text, raw_text)

            return {
                "text": deduped_text,
                "rawText": raw_text,
                "segments": segments,
                "language": info.language,
                "duration": round(info.duration, 2),
            }
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass


def deduplicate_overlap(previous_text: str, new_text: str) -> str:
    """Prevent duplicate trailing/leading words across incremental audio chunks."""
    if not previous_text or not new_text:
        return new_text

    prev_words = previous_text.strip().split()
    new_words = new_text.strip().split()
    max_check = min(len(prev_words), len(new_words), 8)

    for k in range(max_check, 0, -1):
        prev_tail = [w.lower().strip(".,!?") for w in prev_words[-k:]]
        new_head = [w.lower().strip(".,!?") for w in new_words[:k]]
        if prev_tail == new_head:
            return " ".join(new_words[k:]).strip()

    return new_text


whisper_service = WhisperService()
