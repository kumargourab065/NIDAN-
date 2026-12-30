"""PostgreSQL persistence for Nidan report drafts, AI observability logs, and feedback."""

import json
import logging
import os
from typing import Any, Dict, List, Optional

import psycopg
from psycopg.rows import dict_row

from app.core.config import DATABASE_URL

logger = logging.getLogger("voicedoc.db")


def get_connection() -> psycopg.Connection:
    """Open a short-lived PostgreSQL connection with dict_row factory."""
    return psycopg.connect(DATABASE_URL, row_factory=dict_row, connect_timeout=5)


def init_db() -> None:
    """Create report_drafts, ai_interaction_logs, and doctor_feedback tables if missing."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS report_drafts (
                        id SERIAL PRIMARY KEY,
                        template_id TEXT NOT NULL,
                        template_name TEXT NOT NULL,
                        html TEXT NOT NULL,
                        is_autosave BOOLEAN NOT NULL DEFAULT FALSE,
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS ai_interaction_logs (
                        id SERIAL PRIMARY KEY,
                        endpoint TEXT NOT NULL,
                        template_id TEXT,
                        model TEXT,
                        llm_used BOOLEAN NOT NULL DEFAULT FALSE,
                        latency_ms INTEGER NOT NULL DEFAULT 0,
                        raw_input TEXT,
                        output_json JSONB,
                        error_message TEXT,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );
                    """
                )
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS doctor_feedback (
                        id SERIAL PRIMARY KEY,
                        template_id TEXT NOT NULL,
                        raw_whisper_text TEXT,
                        llm_output_json JSONB,
                        final_report_html TEXT NOT NULL,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );
                    """
                )
            conn.commit()
        logger.info("PostgreSQL tables (report_drafts, ai_interaction_logs, doctor_feedback) ready.")
    except Exception as exc:
        logger.exception("Failed to initialize PostgreSQL database: %s", exc)
        raise


def check_db_health() -> str:
    """Return 'connected' if PostgreSQL responds to SELECT 1, else error string."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1;")
                cur.fetchone()
        return "connected"
    except Exception as exc:
        return f"error: {exc}"


def log_ai_interaction(
    endpoint: str,
    latency_ms: int,
    template_id: Optional[str] = None,
    model: Optional[str] = None,
    llm_used: bool = False,
    raw_input: Optional[str] = None,
    output_json: Optional[Dict[str, Any]] = None,
    error_message: Optional[str] = None,
) -> None:
    """Non-blocking audit log of every transcription, LLM verification, and report audit."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO ai_interaction_logs
                        (endpoint, template_id, model, llm_used, latency_ms, raw_input, output_json, error_message)
                    VALUES (%s, %s, %s, %s, %s, %s, %s::jsonb, %s);
                    """,
                    (
                        endpoint,
                        template_id,
                        model,
                        llm_used,
                        latency_ms,
                        raw_input,
                        json.dumps(output_json) if output_json is not None else None,
                        error_message,
                    ),
                )
            conn.commit()
    except Exception as exc:
        logger.warning("Failed to record AI interaction log: %s", exc)


def save_doctor_feedback(
    template_id: str,
    final_report_html: str,
    raw_whisper_text: Optional[str] = None,
    llm_output_json: Optional[Dict[str, Any]] = None,
) -> None:
    """Record (raw_whisper, llm_output, final_doctor_report) for evaluation & prompt tuning."""
    try:
        with get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO doctor_feedback
                        (template_id, raw_whisper_text, llm_output_json, final_report_html)
                    VALUES (%s, %s, %s::jsonb, %s);
                    """,
                    (
                        template_id,
                        raw_whisper_text,
                        json.dumps(llm_output_json) if llm_output_json is not None else None,
                        final_report_html,
                    ),
                )
            conn.commit()
    except Exception as exc:
        logger.warning("Failed to save doctor feedback: %s", exc)


def get_ai_metrics() -> Dict[str, Any]:
    """Return local observability metrics for Whisper & LLM endpoints."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    COUNT(*) FILTER (WHERE endpoint = '/api/transcribe') AS total_transcriptions,
                    ROUND(AVG(latency_ms) FILTER (WHERE endpoint = '/api/transcribe'))::int AS avg_transcribe_ms,
                    COUNT(*) FILTER (WHERE endpoint = '/api/verify-and-refactor') AS total_verifications,
                    COUNT(*) FILTER (WHERE endpoint = '/api/verify-and-refactor' AND llm_used = TRUE) AS llm_verifications,
                    ROUND(AVG(latency_ms) FILTER (WHERE endpoint = '/api/verify-and-refactor'))::int AS avg_verify_ms,
                    COUNT(*) FILTER (WHERE endpoint = '/api/audit-report') AS total_audits
                FROM ai_interaction_logs;
                """
            )
            stats = cur.fetchone() or {}
            cur.execute("SELECT COUNT(*) AS cnt FROM doctor_feedback;")
            fb = cur.fetchone() or {"cnt": 0}

    total_v = stats.get("total_verifications") or 0
    llm_v = stats.get("llm_verifications") or 0
    return {
        "totalTranscriptions": stats.get("total_transcriptions") or 0,
        "avgTranscribeLatencyMs": stats.get("avg_transcribe_ms") or 0,
        "totalVerifications": total_v,
        "llmSuccessRate": round((llm_v / total_v) * 100, 1) if total_v > 0 else 0.0,
        "avgVerifyLatencyMs": stats.get("avg_verify_ms") or 0,
        "totalAudits": stats.get("total_audits") or 0,
        "totalFeedbackSamples": fb.get("cnt") or 0,
    }


def list_drafts(limit: int = 20) -> List[Dict[str, Any]]:
    """Return saved (non-autosave) drafts ordered newest first."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, template_id AS "templateId",
                       template_name AS "templateName", html,
                       updated_at AS "updatedAt"
                FROM report_drafts
                WHERE is_autosave = FALSE
                ORDER BY updated_at DESC
                LIMIT %s;
                """,
                (limit,),
            )
            rows = cur.fetchall()
            for r in rows:
                if r.get("updatedAt"):
                    r["updatedAt"] = r["updatedAt"].isoformat()
            return rows


def save_draft(
    template_id: str,
    template_name: str,
    html: str,
    is_autosave: bool = False,
) -> Dict[str, Any]:
    """Save a manual draft or upsert the single autosave row for a template."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            if is_autosave:
                cur.execute(
                    "SELECT id FROM report_drafts WHERE template_id = %s AND is_autosave = TRUE LIMIT 1;",
                    (template_id,),
                )
                existing = cur.fetchone()
                if existing:
                    cur.execute(
                        """
                        UPDATE report_drafts
                        SET template_name = %s, html = %s, updated_at = NOW()
                        WHERE id = %s
                        RETURNING id::text AS id, template_id AS "templateId",
                                  template_name AS "templateName", html,
                                  updated_at AS "updatedAt";
                        """,
                        (template_name, html, existing["id"]),
                    )
                    row = cur.fetchone()
                    conn.commit()
                    row["updatedAt"] = row["updatedAt"].isoformat()
                    return row

            cur.execute(
                """
                INSERT INTO report_drafts (template_id, template_name, html, is_autosave)
                VALUES (%s, %s, %s, %s)
                RETURNING id::text AS id, template_id AS "templateId",
                          template_name AS "templateName", html,
                          updated_at AS "updatedAt";
                """,
                (template_id, template_name, html, is_autosave),
            )
            row = cur.fetchone()
            conn.commit()
            row["updatedAt"] = row["updatedAt"].isoformat()
            return row


def get_autosave(template_id: str) -> Optional[Dict[str, Any]]:
    """Return the latest autosave for a template, if present."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT id::text AS id, template_id AS "templateId",
                       template_name AS "templateName", html,
                       updated_at AS "updatedAt"
                FROM report_drafts
                WHERE template_id = %s AND is_autosave = TRUE
                ORDER BY updated_at DESC
                LIMIT 1;
                """,
                (template_id,),
            )
            row = cur.fetchone()
            if row and row.get("updatedAt"):
                row["updatedAt"] = row["updatedAt"].isoformat()
            return row


def delete_draft(draft_id: int) -> bool:
    """Delete a draft by ID."""
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM report_drafts WHERE id = %s;", (draft_id,))
            deleted = cur.rowcount > 0
        conn.commit()
        return deleted
