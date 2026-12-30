"""REST & WebSocket API routes for Nidan backend."""

import asyncio
import base64
import logging
import os
import time

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect

from app.db.database import (
    check_db_health,
    delete_draft,
    get_ai_metrics,
    get_autosave,
    list_drafts,
    log_ai_interaction,
    save_doctor_feedback,
    save_draft,
)
from app.models.schemas import (
    AuditReportRequest,
    DraftRequest,
)
from app.services.langgraph_workflow import run_nidan_graph
from app.services.llm_verifier import (
    audit_report_with_llm,
    local_audit_fallback,
)
from app.services.template_engine import get_template, list_templates
from app.services.transcription import whisper_service

logger = logging.getLogger("voicedoc.api")
router = APIRouter()


@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "nidan-backend",
        "modelStatus": whisper_service.status,
        "dbStatus": check_db_health(),
    }


@router.get("/api/ai-metrics")
def api_ai_metrics():
    """Return local observability metrics for Whisper transcription, LLM verification, and audits."""
    return get_ai_metrics()


@router.get("/api/drafts")
def api_list_drafts():
    """List saved report drafts from PostgreSQL."""
    return {"drafts": list_drafts()}


@router.post("/api/drafts")
def api_save_draft(req: DraftRequest):
    """Save a manual draft or autosave to PostgreSQL and log doctor feedback when provided."""
    saved = save_draft(
        template_id=req.templateId,
        template_name=req.templateName,
        html=req.html,
        is_autosave=req.isAutosave,
    )
    if not req.isAutosave and (req.rawTranscript or req.llmOutput):
        save_doctor_feedback(
            template_id=req.templateId,
            final_report_html=req.html,
            raw_whisper_text=req.rawTranscript,
            llm_output_json=req.llmOutput,
        )
    return saved


@router.get("/api/drafts/autosave/{template_id}")
def api_get_autosave(template_id: str):
    """Get the latest autosaved draft for a template."""
    return {"draft": get_autosave(template_id)}


@router.delete("/api/drafts/{draft_id}")
def api_delete_draft(draft_id: int):
    """Delete a saved draft from PostgreSQL."""
    if not delete_draft(draft_id):
        raise HTTPException(status_code=404, detail="Draft not found")
    return {"deleted": True}


@router.get("/api/model-status")
def model_status():
    """Return local Faster Whisper model loading/readiness status."""
    return whisper_service.get_status()


@router.get("/api/templates")
def api_list_templates():
    """List all available JSON medical report templates."""
    return {"templates": list_templates()}


@router.get("/api/templates/{template_id}")
def api_get_template(template_id: str):
    """Return full configuration for a specific report template."""
    tpl = get_template(template_id)
    if not tpl:
        raise HTTPException(status_code=404, detail=f"Template '{template_id}' not found")
    return tpl


@router.post("/api/transcribe")
async def api_transcribe(
    file: UploadFile = File(...),
    previousText: str = Form(default=""),
):
    """Transcribe an uploaded audio chunk using local Faster Whisper and log latency."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio payload")

    _, ext = os.path.splitext(file.filename or "audio.webm")
    suffix = ext if ext else ".webm"

    t0 = time.perf_counter()
    try:
        result = whisper_service.transcribe_bytes(
            audio_bytes=audio_bytes,
            suffix=suffix,
            previous_text=previousText,
        )
        latency_ms = int((time.perf_counter() - t0) * 1000)
        log_ai_interaction(
            endpoint="/api/transcribe",
            model=whisper_service.model_name,
            llm_used=False,
            latency_ms=latency_ms,
            raw_input=f"audio_bytes={len(audio_bytes)}",
            output_json={"text": result.get("rawText", ""), "duration": result.get("duration", 0)},
        )
        return result
    except Exception as exc:
        latency_ms = int((time.perf_counter() - t0) * 1000)
        log_ai_interaction(
            endpoint="/api/transcribe",
            model=whisper_service.model_name,
            llm_used=False,
            latency_ms=latency_ms,
            error_message=str(exc),
        )
        logger.exception("Transcription error: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/api/audit-report")
def api_audit_report(req: AuditReportRequest):
    """Audit populated report sections for misplaced findings, spelling, and medical syntax."""
    tpl = get_template(req.templateId)
    if not tpl:
        raise HTTPException(status_code=404, detail=f"Template '{req.templateId}' not found")

    section_dicts = [s.model_dump() for s in req.sections]
    t0 = time.perf_counter()
    try:
        res = audit_report_with_llm(sections=section_dicts, template=tpl)
        latency_ms = int((time.perf_counter() - t0) * 1000)
        log_ai_interaction(
            endpoint="/api/audit-report",
            template_id=req.templateId,
            model=res.get("model"),
            llm_used=True,
            latency_ms=latency_ms,
            raw_input=f"sections={len(section_dicts)}",
            output_json=res,
        )
        return res
    except Exception as exc:
        latency_ms = int((time.perf_counter() - t0) * 1000)
        logger.exception("Report audit failed, using local fallback: %s", exc)
        fallback = local_audit_fallback(sections=section_dicts, template=tpl)
        log_ai_interaction(
            endpoint="/api/audit-report",
            template_id=req.templateId,
            model=fallback.get("model"),
            llm_used=False,
            latency_ms=latency_ms,
            raw_input=f"sections={len(section_dicts)}",
            output_json=fallback,
            error_message=str(exc),
        )
        return fallback


@router.websocket("/ws/nidan-graph")
async def ws_nidan_graph(websocket: WebSocket):
    """
    LangGraph WebSocket pipeline:
    voice audio (or text) + templateId -> Whisper -> LLM tool -> doctor validation
    -> 1-time LLM retry on error -> push validated template patch over WebSocket.
    """
    await websocket.accept()
    loop = asyncio.get_running_loop()

    try:
        while True:
            payload = await websocket.receive_json()
            template_id = str(payload.get("templateId") or "abdomen-pelvis")
            current_draft = payload.get("currentDraft")
            raw_transcript = str(payload.get("transcript") or "")
            audio_suffix = str(payload.get("suffix") or ".webm")
            audio_b64 = payload.get("audioBase64")
            audio_bytes = base64.b64decode(audio_b64) if audio_b64 else None

            def emit_status(step: str, message: str) -> None:
                asyncio.run_coroutine_threadsafe(
                    websocket.send_json({"type": "status", "step": step, "message": message}),
                    loop,
                )

            t0 = time.perf_counter()
            result = await asyncio.to_thread(
                run_nidan_graph,
                template_id=template_id,
                audio_bytes=audio_bytes,
                audio_suffix=audio_suffix,
                raw_transcript=raw_transcript,
                current_draft=current_draft,
                status_callback=emit_status,
            )
            latency_ms = int((time.perf_counter() - t0) * 1000)
            log_ai_interaction(
                endpoint="/ws/nidan-graph",
                template_id=template_id,
                model=result.get("model"),
                llm_used=bool(result.get("llmUsed")),
                latency_ms=latency_ms,
                raw_input=result.get("rawTranscript", ""),
                output_json=result,
            )
            await websocket.send_json(result)
    except WebSocketDisconnect:
        logger.info("LangGraph WebSocket client disconnected")
    except Exception as exc:
        logger.exception("LangGraph WebSocket error: %s", exc)
        try:
            await websocket.send_json({"type": "error", "message": str(exc)})
        except Exception:
            pass
        await websocket.close(code=1011)
