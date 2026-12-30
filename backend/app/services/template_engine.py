"""JSON template loader and smart dictation routing engine for VoiceDoc AI."""

import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.core.config import TEMPLATES_DIR
from app.services.number_parser import extract_measurements, normalize_numbers_in_text
from app.services.voice_commands import parse_voice_command


def list_templates() -> List[Dict[str, Any]]:
    """Return summary metadata for all JSON templates in templates/."""
    templates: List[Dict[str, Any]] = []
    if not TEMPLATES_DIR.exists():
        return templates

    for path in sorted(TEMPLATES_DIR.glob("*.json")):
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
            templates.append(
                {
                    "id": data.get("id", path.stem),
                    "templateName": data.get("templateName", path.stem),
                    "subtitle": data.get("subtitle", ""),
                    "sectionCount": len(data.get("sections", [])),
                }
            )
    return templates


def get_template(template_id: str) -> Optional[Dict[str, Any]]:
    """Load a full template JSON by ID."""
    safe_id = os.path.basename(template_id)
    path = TEMPLATES_DIR / f"{safe_id}.json"
    if not path.exists():
        # Fallback: search by id field inside json files
        for candidate in TEMPLATES_DIR.glob("*.json"):
            with open(candidate, "r", encoding="utf-8") as f:
                data = json.load(f)
                if data.get("id") == template_id:
                    return data
        return None

    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def _split_sentences(text: str) -> List[str]:
    """
    Split transcript into sentences without breaking decimal numbers like 13.3,
    and also split before major section headings if Whisper omitted a period.
    """
    # Protect decimals by temporarily replacing digit.digit
    protected = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", text.strip())
    # Insert boundary before major section headings when preceded by content, comma, or 'and'
    major_headings = (
        r"(?:cbd|common\s+bile\s+duct|gall\s*bladder|globular|pancreas|aorta|spleen|"
        r"right\s+kidney|left\s+kidney|urinary\s+bladder|prostate|"
        r"additional\s+findings|final\s+impression|impression|suggested|suggestion)"
    )
    protected = re.sub(
        rf"(?:,\s*|\s+and\s+|\s+)(?={major_headings}\b)",
        "\n",
        protected,
        flags=re.IGNORECASE,
    )
    parts = re.split(r"(?<=[.!?])\s+|\n+", protected)
    sentences = []
    for p in parts:
        restored = p.replace("<DOT>", ".").strip()
        if restored:
            sentences.append(restored)
    return sentences


def _match_section(
    sentence: str, sections: List[Dict[str, Any]]
) -> Optional[Dict[str, Any]]:
    """Find the best matching section for a sentence using longest keyword match."""
    lower = sentence.lower()
    best_section = None
    best_score = 0

    for sec in sections:
        for kw in sec.get("keywords", []):
            kw_l = kw.lower()
            # Match whole word/phrase boundary
            m = re.search(rf"\b{re.escape(kw_l)}\b", lower)
            if m:
                # Prefer matches near the start of the sentence and longer keywords
                pos_bonus = 20 if m.start() < 15 else 0
                score = len(kw_l) + pos_bonus
                if score > best_score:
                    best_score = score
                    best_section = sec

    return best_section


def _strip_leading_section_label(sentence: str, section: Dict[str, Any]) -> str:
    """Strip only a leading section heading name like 'Gallbladder is ' cleanly."""
    result = sentence.strip()
    heading = section.get("heading", "").strip()
    candidates = [heading] if heading else []
    if heading.lower() == "gallbladder":
        candidates.extend(["gall bladder", "globular"])
    elif heading.lower() == "liver":
        candidates.extend(["lever", "labor"])
    elif heading.lower() == "impression":
        candidates.append("final impression")
    elif heading.lower() == "urinary bladder":
        candidates.append("bladder")

    for kw in sorted(candidates, key=len, reverse=True):
        pat = re.compile(
            rf"^(?:the\s+)?{re.escape(kw)}\s*(?::|-|\bis\b|\bare\b)?\s*",
            re.IGNORECASE,
        )
        m = pat.match(result)
        if m:
            remainder = result[m.end():].strip()
            if remainder:
                # Capitalize first character while preserving rest of string
                return remainder[0].upper() + remainder[1:]
            return ""
    return result


def process_transcript(
    transcript: str,
    template_id: str,
    mode: str = "direct",
    active_section: Optional[str] = None,
    command_mode: bool = False,
) -> Dict[str, Any]:
    """
    Process a spoken transcript according to mode ('direct' or 'smart').

    Returns structured updates:
      - commands: list of detected explicit voice commands
      - placeholders: dict of placeholderKey -> value
      - sectionTexts: dict of sectionId -> list of sentences to append
      - directText: text for direct cursor insertion (with spoken numbers normalized if applicable)
      - unmatchedText: list of sentences that could not be matched to any section
      - activeSection: updated active section ID
      - warnings: list of ambiguity/unit warnings requiring manual review
    """
    template = get_template(template_id)
    if not template:
        return {
            "commands": [],
            "placeholders": {},
            "sectionTexts": {},
            "directText": transcript.strip(),
            "unmatchedText": [],
            "activeSection": active_section,
            "warnings": [f"Template '{template_id}' not found."],
        }

    # Apply common phonetic medical corrections in local engine
    phonetic_fixes = [
        (r"\blabor\b", "liver"),
        (r"\blever\b", "liver"),
        (r"\bglobular\b", "gallbladder"),
        (r"\bhotel van\b", "portal vein"),
        (r"\bcalculas\b", "calculus"),
    ]
    cleaned_transcript = transcript
    for pat_str, repl in phonetic_fixes:
        cleaned_transcript = re.sub(pat_str, repl, cleaned_transcript, flags=re.IGNORECASE)

    sections = template.get("sections", [])
    sentences = _split_sentences(cleaned_transcript)

    commands: List[Dict[str, Optional[str]]] = []
    placeholders: Dict[str, str] = {}
    section_texts: Dict[str, List[str]] = {}
    unmatched: List[str] = []
    warnings: List[str] = []
    direct_parts: List[str] = []
    current_section_id = active_section

    for sent in sentences:
        # 1. Check explicit voice commands first
        cmd = parse_voice_command(sent, command_mode=command_mode)
        if cmd:
            cmd_type, cmd_arg = cmd
            commands.append({"type": cmd_type, "arg": cmd_arg})
            if cmd_type == "GOTO_SECTION" and cmd_arg:
                current_section_id = cmd_arg
            elif cmd_type == "NEXT_SECTION" and sections:
                ids = [s["id"] for s in sections]
                if current_section_id in ids:
                    idx = ids.index(current_section_id)
                    current_section_id = ids[min(idx + 1, len(ids) - 1)]
                else:
                    current_section_id = ids[0]
            continue

        if mode == "direct":
            # In direct dictation, preserve doctor's exact words (normalize spoken numbers only if clear)
            direct_parts.append(sent)
            continue

        # 2. Smart dictation mode
        matched_sec = _match_section(sent, sections)
        if matched_sec:
            current_section_id = matched_sec["id"]
            target_sec = matched_sec
        elif current_section_id:
            target_sec = next(
                (s for s in sections if s["id"] == current_section_id), None
            )
        else:
            target_sec = None

        if not target_sec:
            unmatched.append(sent)
            continue

        sec_id = target_sec["id"]
        # Extract measurements
        extracted_ph, sec_warnings, remaining = extract_measurements(sec_id, sent)
        placeholders.update(extracted_ph)
        warnings.extend(sec_warnings)

        if remaining:
            # Strip redundant leading heading if this sentence started a section
            cleaned = (
                _strip_leading_section_label(remaining, target_sec)
                if matched_sec
                else remaining
            )
            if cleaned:
                cleaned = normalize_numbers_in_text(cleaned)
                if not cleaned.endswith((".", "!", "?")):
                    cleaned += "."
                section_texts.setdefault(sec_id, []).append(cleaned)

    return {
        "commands": commands,
        "placeholders": placeholders,
        "sectionTexts": section_texts,
        "directText": " ".join(direct_parts).strip(),
        "unmatchedText": unmatched,
        "activeSection": current_section_id,
        "warnings": warnings,
    }
