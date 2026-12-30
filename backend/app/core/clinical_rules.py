"""Clinical reference ranges and doctor's-term validation rules for Nidan templates."""

import re
from typing import Any, Dict, List, Tuple

# Reference ranges derived from standard adult ultrasound criteria & NIDAN Abdomen/Pelvis report.
# Structure: placeholder_key -> { label, unit, min_normal, max_normal, min_plausible, max_plausible }
CLINICAL_RANGES: Dict[str, Dict[str, Any]] = {
    "liverSize": {
        "label": "Liver size",
        "unit": "cm",
        "min_normal": 10.0,
        "max_normal": 16.0,
        "min_plausible": 5.0,
        "max_plausible": 30.0,
    },
    "spleenSize": {
        "label": "Spleen size",
        "unit": "cm",
        "min_normal": 7.0,
        "max_normal": 13.0,
        "min_plausible": 3.0,
        "max_plausible": 25.0,
    },
    "rightKidneyLength": {
        "label": "Right kidney length",
        "unit": "cm",
        "min_normal": 8.5,
        "max_normal": 12.5,
        "min_plausible": 4.0,
        "max_plausible": 20.0,
    },
    "rightKidneyWidth": {
        "label": "Right kidney width",
        "unit": "cm",
        "min_normal": 3.5,
        "max_normal": 6.0,
        "min_plausible": 1.5,
        "max_plausible": 12.0,
    },
    "leftKidneyLength": {
        "label": "Left kidney length",
        "unit": "cm",
        "min_normal": 8.5,
        "max_normal": 12.5,
        "min_plausible": 4.0,
        "max_plausible": 20.0,
    },
    "leftKidneyWidth": {
        "label": "Left kidney width",
        "unit": "cm",
        "min_normal": 3.5,
        "max_normal": 6.0,
        "min_plausible": 1.5,
        "max_plausible": 12.0,
    },
    "prostateVolume": {
        "label": "Prostate volume",
        "unit": "cc",
        "min_normal": 5.0,
        "max_normal": 30.0,
        "min_plausible": 2.0,
        "max_plausible": 200.0,
    },
}

_NUMBER_RE = re.compile(r"[-+]?\d+(?:\.\d+)?")


def _extract_allowed_keys(template: Dict[str, Any]) -> Tuple[set[str], set[str]]:
    """Return (allowed_placeholders, allowed_section_ids) for a template."""
    placeholders: set[str] = set()
    section_ids: set[str] = set()
    for sec in template.get("sections", []):
        sec_id = sec.get("id")
        if sec_id:
            section_ids.add(str(sec_id))
        for mt in sec.get("measurementTemplates", []):
            for ph in mt.get("placeholders", []):
                placeholders.add(str(ph))
    return placeholders, section_ids


def validate_doctor_output(
    llm_output: Dict[str, Any],
    template: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Validate LLM-extracted data in doctor's terms and against template schema.

    Returns:
      {
        "retryErrors": List[str],       # Structural or implausible errors that trigger 1 LLM retry
        "clinicalWarnings": List[str],  # Abnormal clinical alerts shown to the doctor
        "parameterStatus": Dict[str, str],  # e.g. {"liverSize": "normal" | "abnormal" | "critical"}
      }
    """
    retry_errors: List[str] = []
    clinical_warnings: List[str] = []
    parameter_status: Dict[str, str] = {}

    allowed_placeholders, allowed_sections = _extract_allowed_keys(template)

    placeholders = llm_output.get("placeholders", {})
    section_texts = llm_output.get("sectionTexts", {})

    if not isinstance(placeholders, dict):
        retry_errors.append("placeholders must be a JSON object mapping placeholder names to strings.")
        placeholders = {}
    if not isinstance(section_texts, dict):
        retry_errors.append("sectionTexts must be a JSON object mapping section IDs to string lists.")
        section_texts = {}

    # 1. Check unknown placeholder keys
    for key in placeholders:
        if allowed_placeholders and key not in allowed_placeholders:
            retry_errors.append(
                f"Unknown placeholder '{key}'. Allowed placeholders: {sorted(allowed_placeholders)}."
            )

    # 2. Check unknown section IDs
    for sec_id in section_texts:
        if allowed_sections and sec_id not in allowed_sections:
            retry_errors.append(
                f"Unknown section ID '{sec_id}'. Allowed section IDs: {sorted(allowed_sections)}."
            )

    # 3. Validate numeric clinical measurements in doctor's terms
    for key, raw_val in placeholders.items():
        rule = CLINICAL_RANGES.get(key)
        if not rule:
            continue

        match = _NUMBER_RE.search(str(raw_val))
        if not match:
            retry_errors.append(
                f"{rule['label']} ('{key}') must be a numeric value in {rule['unit']}, got '{raw_val}'."
            )
            parameter_status[key] = "invalid"
            continue

        value = float(match.group(0))
        min_norm = rule["min_normal"]
        max_norm = rule["max_normal"]
        min_plaus = rule["min_plausible"]
        max_plaus = rule["max_plausible"]
        unit = rule["unit"]
        label = rule["label"]

        if value < min_plaus or value > max_plaus:
            parameter_status[key] = "critical"
            msg = (
                f"Abnormal / critical value: {label} is {value:g} {unit} "
                f"(normal range {min_norm:g}–{max_norm:g} {unit}). "
                f"Please verify for pathology (e.g., organ enlargement) or possible speech/unit error."
            )
            clinical_warnings.append(msg)
            retry_errors.append(
                f"{label} value {value:g} {unit} is outside plausible range "
                f"({min_plaus:g}–{max_plaus:g} {unit}). Confirm whether this was a transcription/unit error "
                f"(for example, mm vs cm) or keep only if explicitly dictated."
            )
        elif value < min_norm or value > max_norm:
            parameter_status[key] = "abnormal"
            status_word = "enlarged/above normal" if value > max_norm else "below normal"
            clinical_warnings.append(
                f"{label} is {value:g} {unit} ({status_word}; normal {min_norm:g}–{max_norm:g} {unit})."
            )
        else:
            parameter_status[key] = "normal"

    return {
        "retryErrors": retry_errors,
        "clinicalWarnings": clinical_warnings,
        "parameterStatus": parameter_status,
    }
