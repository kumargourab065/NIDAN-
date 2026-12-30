"""Spoken number and medical measurement parser for VoiceDoc AI."""

import re
from typing import Dict, List, Optional, Tuple

ONES = {
    "zero": 0, "oh": 0, "one": 1, "two": 2, "three": 3, "four": 4,
    "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9,
    "ten": 10, "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14,
    "fifteen": 15, "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
}

TENS = {
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}

NUMBER_WORD_PATTERN = (
    r"(?:zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|"
    r"thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|"
    r"twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)"
)

NUM_OR_WORD = rf"(?:\d+(?:\.\d+)?|{NUMBER_WORD_PATTERN}(?:[\s-]+{NUMBER_WORD_PATTERN})*)"
FULL_NUM_EXPR = rf"({NUM_OR_WORD}(?:\s+point\s+{NUM_OR_WORD})?)"


def words_to_int_str(phrase: str) -> Optional[str]:
    """Convert a spoken integer phrase (0-999) into its string representation."""
    cleaned = re.sub(r"[-]+", " ", phrase.strip().lower())
    tokens = [t for t in cleaned.split() if t and t != "and"]
    if not tokens:
        return None

    if len(tokens) == 1 and re.fullmatch(r"\d+", tokens[0]):
        return tokens[0]

    total = 0
    current = 0
    for tok in tokens:
        if tok in ONES:
            current += ONES[tok]
        elif tok in TENS:
            current += TENS[tok]
        elif tok == "hundred":
            current = (current if current > 0 else 1) * 100
        else:
            return None
    total += current
    return str(total)


def parse_spoken_number(expr: str) -> Optional[str]:
    """Convert a numeric or spoken number expression (with optional 'point') to a decimal string."""
    s = expr.strip().lower()
    if re.fullmatch(r"\d+(?:\.\d+)?", s):
        return s

    if " point " in s:
        parts = s.split(" point ", 1)
        int_part = words_to_int_str(parts[0])
        if int_part is None:
            return None
        # Fractional part: either single multi-digit number or digit-by-digit
        frac_tokens = [t for t in re.split(r"[\s-]+", parts[1].strip()) if t]
        if not frac_tokens:
            return None
        if all(t in ONES and ONES[t] < 10 for t in frac_tokens):
            frac_str = "".join(str(ONES[t]) for t in frac_tokens)
        elif len(frac_tokens) == 1 and re.fullmatch(r"\d+", frac_tokens[0]):
            frac_str = frac_tokens[0]
        else:
            frac_val = words_to_int_str(parts[1])
            if frac_val is None:
                return None
            frac_str = frac_val
        return f"{int_part}.{frac_str}"

    return words_to_int_str(s)


def normalize_numbers_in_text(text: str) -> str:
    """Replace spoken numbers in a sentence with digits while preserving surrounding text."""
    pattern = re.compile(rf"\b{FULL_NUM_EXPR}\b", re.IGNORECASE)

    def _repl(match: re.Match) -> str:
        raw = match.group(0)
        parsed = parse_spoken_number(raw)
        return parsed if parsed is not None else raw

    return pattern.sub(_repl, text)


def extract_measurements(
    section_id: str, sentence: str
) -> Tuple[Dict[str, str], List[str], str]:
    """
    Extract structured measurements from a sentence for a given section.

    Returns:
        (placeholders_dict, warnings_list, remaining_sentence)
    """
    placeholders: Dict[str, str] = {}
    warnings: List[str] = []
    remaining = sentence.strip()

    # Check for unit ambiguity (mm vs cm for organs expecting cm)
    mm_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(?:mm|millimetres?|millimeters?)\b", remaining, re.IGNORECASE)

    if section_id == "liver":
        pat = re.compile(
            rf"(?:(?:liver|lever|labor)\s+(?:(?:size|measures?)\s*(?:(?:is|in|at)\s*)?|(?:is|in|at)\s*)?[\s,:-]*){FULL_NUM_EXPR}(?:\s*(?:cm|centimetres?|centimeters?))?\b",
            re.IGNORECASE,
        )
        m = pat.search(remaining)
        if m:
            val = parse_spoken_number(m.group(1))
            if val:
                placeholders["liverSize"] = val
                remaining = (remaining[:m.start()] + remaining[m.end():]).strip(" .,;")
        elif mm_match and re.search(r"\bliver\b", remaining, re.IGNORECASE):
            warnings.append(
                f"Liver measurement given in mm ({mm_match.group(0)}); template expects cm. Please review manually."
            )

    elif section_id == "spleen":
        pat = re.compile(
            rf"(?:spleen\s+(?:(?:size|measures?)\s*(?:is\s*)?|is\s*)?[\s,:-]*){FULL_NUM_EXPR}\s*(?:cm|centimetres?|centimeters?)\b",
            re.IGNORECASE,
        )
        m = pat.search(remaining)
        if m:
            val = parse_spoken_number(m.group(1))
            if val:
                placeholders["spleenSize"] = val
                remaining = (remaining[:m.start()] + remaining[m.end():]).strip(" .,;")
        elif mm_match and re.search(r"\bspleen\b", remaining, re.IGNORECASE):
            warnings.append(
                f"Spleen measurement given in mm ({mm_match.group(0)}); template expects cm. Please review manually."
            )

    elif section_id == "kidneys":
        # Right kidney — explicit 'right kidney' only
        rk_pat = re.compile(
            rf"right\s+kidney\s+(?:measures?|size|is)?\s*{FULL_NUM_EXPR}\s*(?:x|by|×)\s*{FULL_NUM_EXPR}\s*(?:cm|centimetres?|centimeters?)\b",
            re.IGNORECASE,
        )
        lk_pat = re.compile(
            rf"left\s+kidney\s+(?:measures?|size|is)?\s*{FULL_NUM_EXPR}\s*(?:x|by|×)\s*{FULL_NUM_EXPR}\s*(?:cm|centimetres?|centimeters?)\b",
            re.IGNORECASE,
        )

        rm = rk_pat.search(remaining)
        if rm:
            l_val = parse_spoken_number(rm.group(1))
            w_val = parse_spoken_number(rm.group(2))
            if l_val and w_val:
                placeholders["rightKidneyLength"] = l_val
                placeholders["rightKidneyWidth"] = w_val
                remaining = (remaining[:rm.start()] + remaining[rm.end():]).strip(" .,;")

        lm = lk_pat.search(remaining)
        if lm:
            l_val = parse_spoken_number(lm.group(1))
            w_val = parse_spoken_number(lm.group(2))
            if l_val and w_val:
                placeholders["leftKidneyLength"] = l_val
                placeholders["leftKidneyWidth"] = w_val
                remaining = (remaining[:lm.start()] + remaining[lm.end():]).strip(" .,;")

        if not rm and not lm and re.search(r"\bkidney\b", remaining, re.IGNORECASE):
            ambig_dim = re.search(
                rf"{FULL_NUM_EXPR}\s*(?:x|by|×)\s*{FULL_NUM_EXPR}\s*(?:cm|centimetres?|centimeters?|mm|millimetres?|millimeters?)\b",
                remaining,
                re.IGNORECASE,
            )
            if ambig_dim:
                warnings.append(
                    f"Kidney measurement '{ambig_dim.group(0)}' does not specify right or left kidney. Please review manually."
                )

    elif section_id == "prostate":
        pat = re.compile(
            rf"(?:prostate\s+(?:volume\s+(?:is)?|measures?|is)?[\s,:-]*){FULL_NUM_EXPR}\s*(?:cc|ml|cubic\s+centimetres?)\b",
            re.IGNORECASE,
        )
        m = pat.search(remaining)
        if m:
            val = parse_spoken_number(m.group(1))
            if val:
                placeholders["prostateVolume"] = val
                remaining = (remaining[:m.start()] + remaining[m.end():]).strip(" .,;")

    return placeholders, warnings, remaining
