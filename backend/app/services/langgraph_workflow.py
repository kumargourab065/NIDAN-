"""LangGraph workflow for Nidan: Whisper -> LLM Tool -> Doctor Validation -> 1-time Retry -> Output."""

import json
import logging
import os
import re
from typing import Any, Callable, Dict, List, Optional, TypedDict

from groq import Groq
from langgraph.graph import END, START, StateGraph
from pydantic import ValidationError

from app.core.clinical_rules import validate_doctor_output
from app.core.config import (
    GROQ_API_KEY,
    GROQ_MODEL,
    GROQ_TIMEOUT_SECONDS,
    PROMPTS_DIR,
)
from app.models.schemas import VerifyRefactorLLMOutput
from app.services.template_engine import get_template, process_transcript
from app.services.transcription import whisper_service

logger = logging.getLogger("nidan.langgraph")

MAX_RETRIES = 1


class NidanGraphState(TypedDict, total=False):
    audio_bytes: Optional[bytes]
    audio_suffix: str
    template_id: str
    current_draft: Optional[Dict[str, Any]]
    raw_transcript: str
    template: Dict[str, Any]
    llm_output: Dict[str, Any]
    llm_used: bool
    model: str
    retry_count: int
    retry_errors: List[str]
    clinical_warnings: List[str]
    parameter_status: Dict[str, str]
    status_callback: Optional[Callable[[str, str], None]]


def _emit(state: NidanGraphState, step: str, message: str) -> None:
    cb = state.get("status_callback")
    if callable(cb):
        cb(step, message)


def _get_template_by_id_tool(template_id: str) -> Dict[str, Any]:
    """Tool: fetch full medical report template JSON by template_id."""
    tpl = get_template(template_id)
    if not tpl:
        raise ValueError(f"Template '{template_id}' not found")
    return tpl


def _build_template_schema(template: Dict[str, Any]) -> List[Dict[str, Any]]:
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
                "currentTemplateContent": sec.get("content", ""),
                "measurements": measurements,
            }
        )
    return schema


def _load_prompt(filename: str) -> str:
    path = PROMPTS_DIR / filename
    return path.read_text(encoding="utf-8")


def _call_llm_correction_tool(
    raw_transcript: str,
    template: Dict[str, Any],
    current_draft: Optional[Dict[str, Any]],
    previous_errors: List[str],
    previous_output: Optional[Dict[str, Any]],
) -> VerifyRefactorLLMOutput:
    """Tool: call Groq LLM to correct Whisper text into doctor's terms and map to template."""
    api_key = os.getenv("GROQ_API_KEY", GROQ_API_KEY).strip()
    if not api_key:
        raise RuntimeError("GROQ_API_KEY is not configured")

    system_prompt = _load_prompt("verify_and_refactor_system.txt")
    user_template = _load_prompt("verify_and_refactor_user.txt")
    user_prompt = user_template.format(
        template_name=template.get("templateName", ""),
        template_schema_json=json.dumps(_build_template_schema(template), indent=2),
        current_draft_json=json.dumps(current_draft or {}, indent=2),
        raw_transcript=raw_transcript.strip(),
    )

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    if previous_errors:
        messages.append(
            {
                "role": "assistant",
                "content": json.dumps(previous_output or {}),
            }
        )
        messages.append(
            {
                "role": "user",
                "content": (
                    "Your previous JSON output failed doctor/schema validation with these errors:\n"
                    + "\n".join(f"- {e}" for e in previous_errors)
                    + "\nPlease correct the data and return strictly valid JSON matching the exact schema."
                ),
            }
        )

    client = Groq(api_key=api_key, timeout=GROQ_TIMEOUT_SECONDS, max_retries=0)
    completion = client.chat.completions.create(
        model=GROQ_MODEL,
        temperature=0.0,
        response_format={"type": "json_object"},
        messages=messages,
    )
    raw_json = completion.choices[0].message.content or "{}"
    parsed = json.loads(raw_json)
    return VerifyRefactorLLMOutput.model_validate(parsed)


def whisper_node(state: NidanGraphState) -> Dict[str, Any]:
    """Node 1: Convert audio bytes to raw text using local Faster Whisper."""
    existing_text = (state.get("raw_transcript") or "").strip()
    audio_bytes = state.get("audio_bytes")

    if existing_text and not audio_bytes:
        _emit(state, "whisper", "Using provided transcript text")
        return {"raw_transcript": existing_text}

    if not audio_bytes:
        raise ValueError("Neither audio nor transcript was provided")

    _emit(state, "whisper", "Transcribing voice with Faster Whisper...")
    result = whisper_service.transcribe_bytes(
        audio_bytes=audio_bytes,
        suffix=state.get("audio_suffix") or ".webm",
    )
    raw_text = (result.get("rawText") or result.get("text") or "").strip()
    return {"raw_transcript": raw_text}


def llm_tool_node(state: NidanGraphState) -> Dict[str, Any]:
    """Node 2: Load template via tool and run LLM correction into doctor's terms."""
    retry_count = state.get("retry_count", 0)
    if retry_count > 0:
        _emit(state, "retrying", "Validation found issues — retrying LLM once to correct...")
    else:
        _emit(state, "llm", "Loading template and correcting text in doctor's terms...")

    template = state.get("template") or _get_template_by_id_tool(
        state.get("template_id", "abdomen-pelvis")
    )
    raw_transcript = (state.get("raw_transcript") or "").strip()
    if not raw_transcript:
        return {
            "template": template,
            "llm_used": False,
            "model": "none",
            "llm_output": {
                "correctedTranscript": "",
                "placeholders": {},
                "sectionTexts": {},
                "corrections": [],
                "missingFindings": [],
                "doctorFeedback": "No speech detected in audio.",
                "unmatchedText": [],
            },
        }

    try:
        validated = _call_llm_correction_tool(
            raw_transcript=raw_transcript,
            template=template,
            current_draft=state.get("current_draft"),
            previous_errors=state.get("retry_errors", []) if retry_count > 0 else [],
            previous_output=state.get("llm_output") if retry_count > 0 else None,
        )
        return {
            "template": template,
            "llm_used": True,
            "model": GROQ_MODEL,
            "llm_output": validated.model_dump(),
        }
    except (RuntimeError, ValidationError, json.JSONDecodeError, Exception) as exc:
        logger.warning("LLM tool failed (%s), using local regex fallback", exc)
        fallback = process_transcript(
            transcript=raw_transcript,
            template_id=template.get("id", "abdomen-pelvis"),
            mode="smart",
            active_section=None,
            command_mode=False,
        )
        return {
            "template": template,
            "llm_used": False,
            "model": "regex-fallback",
            "llm_output": {
                "correctedTranscript": raw_transcript,
                "placeholders": fallback.get("placeholders", {}),
                "sectionTexts": fallback.get("sectionTexts", {}),
                "corrections": [],
                "missingFindings": [],
                "doctorFeedback": f"LLM unavailable ({exc}); used local parser.",
                "unmatchedText": fallback.get("unmatchedText", []),
            },
        }


def _normalize_measurement_updates(
    raw_transcript: str,
    llm_output: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Ensure spoken organ measurements land in `placeholders` (for in-place replacement)
    and strip redundant measurement-only lines from `sectionTexts` so ready-made
    templates never get duplicate lines appended.
    """
    placeholders: Dict[str, str] = dict(llm_output.get("placeholders") or {})
    section_texts: Dict[str, List[str]] = {
        k: list(v) for k, v in (llm_output.get("sectionTexts") or {}).items()
    }
    text = raw_transcript or ""

    # Fallback numeric extraction when Whisper inserts filler words like "liver normal size, age 14.3 cm"
    if "liverSize" not in placeholders:
        m = re.search(r"\bliver\b[^.;\n]{0,35}?(\d+(?:\.\d+)?)\s*(?:cm|centimeter|centimetres)\b", text, re.I)
        if m:
            placeholders["liverSize"] = m.group(1)
    if "spleenSize" not in placeholders:
        m = re.search(r"\bspleen\b[^.;\n]{0,35}?(\d+(?:\.\d+)?)\s*(?:cm|centimeter|centimetres)\b", text, re.I)
        if m:
            placeholders["spleenSize"] = m.group(1)
    if "prostateVolume" not in placeholders:
        m = re.search(r"\bprostate\b[^.;\n]{0,35}?(\d+(?:\.\d+)?)\s*(?:cc|ml)\b", text, re.I)
        if m:
            placeholders["prostateVolume"] = m.group(1)
    if "rightKidneyLength" not in placeholders or "rightKidneyWidth" not in placeholders:
        m = re.search(
            r"\bright\s+kidney\b[^.;\n]{0,30}?(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*cm\b",
            text,
            re.I,
        )
        if m:
            placeholders["rightKidneyLength"] = m.group(1)
            placeholders["rightKidneyWidth"] = m.group(2)
    if "leftKidneyLength" not in placeholders or "leftKidneyWidth" not in placeholders:
        m = re.search(
            r"\bleft\s+kidney\b[^.;\n]{0,30}?(\d+(?:\.\d+)?)\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*cm\b",
            text,
            re.I,
        )
        if m:
            placeholders["leftKidneyLength"] = m.group(1)
            placeholders["leftKidneyWidth"] = m.group(2)

    # Remove redundant measurement-only lines from sectionTexts when that organ's placeholder is updated
    organ_placeholder_map = {
        "liver": ["liverSize"],
        "spleen": ["spleenSize"],
        "prostate": ["prostateVolume"],
        "kidneys": ["rightKidneyLength", "rightKidneyWidth", "leftKidneyLength", "leftKidneyWidth"],
    }
    measurement_only_re = re.compile(
        r"^[\s,;:-]*(?:normal\s+(?:in\s+)?size|size|age|measures?|volume)?[\s,;:-]*\d+(?:\.\d+)?(?:\s*[x×by]+\s*\d+(?:\.\d+)?)?\s*(?:cm|mm|cc|ml)?\.?$",
        re.I,
    )
    for sec_id, ph_keys in organ_placeholder_map.items():
        if sec_id not in section_texts:
            continue
        if any(k in placeholders for k in ph_keys):
            cleaned_lines: List[str] = []
            for line in section_texts[sec_id]:
                stripped = re.sub(r"^[\s,;:-]+", "", line).strip()
                # Drop short measurement-only fragments (e.g. ", normal size, age 14.3 cm.")
                if (
                    measurement_only_re.match(line)
                    or (len(stripped) <= 45 and re.search(r"\d+(?:\.\d+)?\s*(?:cm|mm|cc|ml)", stripped, re.I))
                ):
                    continue
                if stripped:
                    cleaned_lines.append(stripped)
            if cleaned_lines:
                section_texts[sec_id] = cleaned_lines
            else:
                section_texts.pop(sec_id, None)

    updated = dict(llm_output)
    updated["placeholders"] = placeholders
    updated["sectionTexts"] = section_texts
    return updated


def validate_node(state: NidanGraphState) -> Dict[str, Any]:
    """Node 3: Validate LLM output against template schema and clinical doctor's-term rules."""
    _emit(state, "validating", "Validating medical parameters and clinical ranges...")
    template = state.get("template") or {}
    llm_output = _normalize_measurement_updates(
        state.get("raw_transcript") or "",
        state.get("llm_output") or {},
    )
    validation = validate_doctor_output(llm_output=llm_output, template=template)
    return {
        "llm_output": llm_output,
        "retry_errors": validation["retryErrors"],
        "clinical_warnings": validation["clinicalWarnings"],
        "parameter_status": validation["parameterStatus"],
    }


def prepare_retry_node(state: NidanGraphState) -> Dict[str, Any]:
    """Increment retry counter before looping back to LLM tool once."""
    return {"retry_count": state.get("retry_count", 0) + 1}


def _should_retry(state: NidanGraphState) -> str:
    errors = state.get("retry_errors", [])
    retry_count = state.get("retry_count", 0)
    llm_used = state.get("llm_used", False)
    if errors and retry_count < MAX_RETRIES and llm_used:
        return "retry"
    return "done"


def _build_graph():
    builder = StateGraph(NidanGraphState)
    builder.add_node("whisper", whisper_node)
    builder.add_node("llm_tool", llm_tool_node)
    builder.add_node("validate", validate_node)
    builder.add_node("prepare_retry", prepare_retry_node)

    builder.add_edge(START, "whisper")
    builder.add_edge("whisper", "llm_tool")
    builder.add_edge("llm_tool", "validate")
    builder.add_conditional_edges(
        "validate",
        _should_retry,
        {
            "retry": "prepare_retry",
            "done": END,
        },
    )
    builder.add_edge("prepare_retry", "llm_tool")
    return builder.compile()


nidan_graph = _build_graph()


def run_nidan_graph(
    *,
    template_id: str,
    audio_bytes: Optional[bytes] = None,
    audio_suffix: str = ".webm",
    raw_transcript: str = "",
    current_draft: Optional[Dict[str, Any]] = None,
    status_callback: Optional[Callable[[str, str], None]] = None,
) -> Dict[str, Any]:
    """Execute the compiled LangGraph pipeline and return a WebSocket-ready result payload."""
    initial_state: NidanGraphState = {
        "audio_bytes": audio_bytes,
        "audio_suffix": audio_suffix,
        "template_id": template_id,
        "current_draft": current_draft,
        "raw_transcript": raw_transcript,
        "retry_count": 0,
        "retry_errors": [],
        "clinical_warnings": [],
        "parameter_status": {},
        "status_callback": status_callback,
    }
    final_state = nidan_graph.invoke(initial_state)
    llm_output = final_state.get("llm_output") or {}

    return {
        "type": "result",
        "templateId": template_id,
        "rawTranscript": final_state.get("raw_transcript", ""),
        "llmUsed": final_state.get("llm_used", False),
        "model": final_state.get("model", "unknown"),
        "retryCount": final_state.get("retry_count", 0),
        "validationErrors": final_state.get("retry_errors", []),
        "clinicalWarnings": final_state.get("clinical_warnings", []),
        "parameterStatus": final_state.get("parameter_status", {}),
        "correctedTranscript": llm_output.get("correctedTranscript", ""),
        "placeholders": llm_output.get("placeholders", {}),
        "sectionTexts": llm_output.get("sectionTexts", {}),
        "corrections": llm_output.get("corrections", []),
        "missingFindings": llm_output.get("missingFindings", []),
        "doctorFeedback": llm_output.get("doctorFeedback", ""),
        "unmatchedText": llm_output.get("unmatchedText", []),
    }
