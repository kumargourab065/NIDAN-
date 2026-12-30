"""Groq LLM verification, correction, auditing, and schema-validated retry service."""

import json
import logging
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Type, TypeVar

from groq import Groq
from pydantic import BaseModel, ValidationError

from app.core.config import (
    GROQ_API_KEY,
    GROQ_AUDIT_MODEL as AUDIT_GROQ_MODEL,
    GROQ_MODEL as DEFAULT_GROQ_MODEL,
    GROQ_TIMEOUT_SECONDS,
    PROMPTS_DIR,
)
from app.models.schemas import AuditReportLLMOutput, VerifyRefactorLLMOutput

logger = logging.getLogger("voicedoc.llm")
MAX_SCHEMA_RETRIES = 1

T = TypeVar("T", bound=BaseModel)


def _load_prompt(filename: str) -> str:
    path = PROMPTS_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Prompt file missing: {path}")
    return path.read_text(encoding="utf-8")


def _build_template_schema_summary(template: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Build a compact schema of all template sections, placeholders, and units for the LLM."""
    schema = []
    for sec in template.get("sections", []):
        measurements = [
            {
                "pattern": mt.get("pattern"),
                "placeholders": mt.get("placeholders", []),
            }
            for mt in sec.get("measurementTemplates", [])
        ]
        schema.append(
            {
                "id": sec.get("id"),
                "heading": sec.get("heading"),
                "textPlaceholder": sec.get("textPlaceholder"),
                "measurements": measurements,
            }
        )
    return schema


def _call_groq_structured(
    model: str,
    system_prompt: str,
    user_prompt: str,
    schema_cls: Type[T],
) -> T:
    """
    Call Groq Chat Completions with JSON mode and validate against a Pydantic schema.
    Retries once with explicit validation feedback if JSON parsing or validation fails.
    """
    api_key = os.getenv("GROQ_API_KEY", GROQ_API_KEY).strip()
    if not api_key:
        raise RuntimeError("GROQ_API_KEY is not configured")

    client = Groq(api_key=api_key, timeout=GROQ_TIMEOUT_SECONDS, max_retries=0)
    messages: List[Dict[str, str]] = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    last_error: Optional[Exception] = None
    for attempt in range(MAX_SCHEMA_RETRIES + 1):
        completion = client.chat.completions.create(
            model=model,
            temperature=0.0,
            response_format={"type": "json_object"},
            messages=messages,
        )
        raw_content = completion.choices[0].message.content or "{}"
        try:
            data = json.loads(raw_content)
            return schema_cls.model_validate(data)
        except (json.JSONDecodeError, ValidationError) as exc:
            last_error = exc
            logger.warning(
                "LLM output failed %s validation on attempt %d: %s",
                schema_cls.__name__,
                attempt + 1,
                exc,
            )
            if attempt < MAX_SCHEMA_RETRIES:
                messages.append({"role": "assistant", "content": raw_content})
                messages.append(
                    {
                        "role": "user",
                        "content": (
                            f"Your previous JSON failed schema validation: {exc}. "
                            "Return ONLY a valid JSON object matching the exact required schema."
                        ),
                    }
                )

    raise ValueError(f"LLM output failed schema validation after retries: {last_error}")


def verify_and_refactor_with_llm(
    raw_transcript: str,
    template: Dict[str, Any],
    current_draft: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Send raw Whisper transcript + full template schema + clean JSON draft state to Groq LLM.
    Returns Pydantic-validated structured output.
    """
    system_prompt = _load_prompt("verify_and_refactor_system.txt")
    user_template = _load_prompt("verify_and_refactor_user.txt")
    schema_summary = _build_template_schema_summary(template)

    user_prompt = user_template.format(
        template_name=template.get("templateName", "Medical Report"),
        template_schema_json=json.dumps(schema_summary, indent=2),
        current_draft_json=json.dumps(current_draft or {}, indent=2),
        raw_transcript=raw_transcript.strip(),
    )

    validated = _call_groq_structured(
        model=DEFAULT_GROQ_MODEL,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        schema_cls=VerifyRefactorLLMOutput,
    )

    return {
        "llmUsed": True,
        "model": DEFAULT_GROQ_MODEL,
        "correctedTranscript": validated.correctedTranscript or raw_transcript.strip(),
        "placeholders": validated.placeholders,
        "sectionTexts": validated.sectionTexts,
        "corrections": validated.corrections,
        "missingFindings": validated.missingFindings,
        "doctorFeedback": validated.doctorFeedback,
        "unmatchedText": validated.unmatchedText,
    }


def audit_report_with_llm(
    sections: List[Dict[str, Any]],
    template: Dict[str, Any],
) -> Dict[str, Any]:
    """Audit all populated report sections using Groq with strict Pydantic validation."""
    if not sections:
        return {
            "llmUsed": True,
            "model": AUDIT_GROQ_MODEL,
            "auditPassed": True,
            "issues": [],
            "fixedSections": {},
        }

    system_prompt = _load_prompt("audit_report_system.txt")
    user_template = _load_prompt("audit_report_user.txt")
    schema_summary = _build_template_schema_summary(template)

    user_prompt = user_template.format(
        template_name=template.get("templateName", "Medical Report"),
        template_schema_json=json.dumps(schema_summary, indent=2),
        populated_sections_json=json.dumps(sections, indent=2),
    )

    validated = _call_groq_structured(
        model=AUDIT_GROQ_MODEL,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        schema_cls=AuditReportLLMOutput,
    )

    return {
        "llmUsed": True,
        "model": AUDIT_GROQ_MODEL,
        "auditPassed": validated.auditPassed,
        "issues": validated.issues,
        "fixedSections": validated.fixedSections,
    }


LOCAL_SPELLING_FIXES = {
    "lever": "liver",
    "labor": "liver",
    "globular": "gallbladder",
    "calculas": "calculus",
    "hotel van": "portal vein",
    "hydronephrosiss": "hydronephrosis",
}


def local_audit_fallback(
    sections: List[Dict[str, Any]],
    template: Dict[str, Any],
) -> Dict[str, Any]:
    """Fast deterministic fallback audit when Groq API is unreachable."""
    issues: List[str] = []
    fixed_sections: Dict[str, List[str]] = {}

    for sec in sections:
        sec_id = str(sec.get("id", ""))
        heading = str(sec.get("heading", sec_id))
        paragraphs = [str(p) for p in (sec.get("paragraphs") or []) if str(p).strip()]
        new_paragraphs: List[str] = []
        changed = False

        for p in paragraphs:
            updated = p
            for wrong, right in LOCAL_SPELLING_FIXES.items():
                pat = re.compile(rf"\b{re.escape(wrong)}\b", re.IGNORECASE)
                if pat.search(updated):
                    updated = pat.sub(
                        lambda m: right.capitalize() if m.group(0)[0].isupper() else right,
                        updated,
                    )
                    issues.append(f"Fixed spelling '{wrong}' -> '{right}' in {heading}")
                    changed = True

            if sec_id == "cbd" and re.search(r"\b(liver|portal vein)\b", updated, re.IGNORECASE):
                issues.append(f"Possible Liver finding inside {heading}: '{updated}'")

            new_paragraphs.append(updated)

        if changed:
            fixed_sections[sec_id] = new_paragraphs

    return {
        "llmUsed": False,
        "model": "local-audit-fallback",
        "auditPassed": len(issues) == 0,
        "issues": issues,
        "fixedSections": fixed_sections,
    }
