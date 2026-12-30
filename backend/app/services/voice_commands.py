"""Explicit voice command parser for VoiceDoc AI."""

import re
from typing import Optional, Tuple


COMMAND_PATTERNS = [
    (re.compile(r"^next\s+section\.?$", re.IGNORECASE), "NEXT_SECTION", None),
    (re.compile(r"^go\s+to\s+liver\.?$", re.IGNORECASE), "GOTO_SECTION", "liver"),
    (re.compile(r"^go\s+to\s+gall\s*bladder\.?$", re.IGNORECASE), "GOTO_SECTION", "gallbladder"),
    (re.compile(r"^go\s+to\s+kidneys?\.?$", re.IGNORECASE), "GOTO_SECTION", "kidneys"),
    (re.compile(r"^go\s+to\s+impression\.?$", re.IGNORECASE), "GOTO_SECTION", "impression"),
    (re.compile(r"^go\s+to\s+spleen\.?$", re.IGNORECASE), "GOTO_SECTION", "spleen"),
    (re.compile(r"^go\s+to\s+pancreas\.?$", re.IGNORECASE), "GOTO_SECTION", "pancreas"),
    (re.compile(r"^go\s+to\s+prostate\.?$", re.IGNORECASE), "GOTO_SECTION", "prostate"),
    (re.compile(r"^go\s+to\s+(?:urinary\s+)?bladder\.?$", re.IGNORECASE), "GOTO_SECTION", "bladder"),
    (re.compile(r"^go\s+to\s+suggestion\.?$", re.IGNORECASE), "GOTO_SECTION", "suggestion"),
    (re.compile(r"^new\s+line\.?$", re.IGNORECASE), "NEW_LINE", None),
    (re.compile(r"^new\s+paragraph\.?$", re.IGNORECASE), "NEW_PARAGRAPH", None),
    (re.compile(r"^(?:full\s+stop|period)\.?$", re.IGNORECASE), "PUNCTUATION", "."),
    (re.compile(r"^comma\.?$", re.IGNORECASE), "PUNCTUATION", ","),
    (re.compile(r"^undo\s+last\s+dictation\.?$", re.IGNORECASE), "UNDO_LAST", None),
]

PREFIX_RE = re.compile(r"^(?:command|voice\s*doc)\s+(.+)$", re.IGNORECASE)


def parse_voice_command(
    text: str, command_mode: bool = False
) -> Optional[Tuple[str, Optional[str]]]:
    """
    Detect a voice command only when command_mode is enabled OR
    when the utterance starts with an explicit 'command ' / 'voicedoc ' prefix.

    Returns:
        (command_type, argument) or None if not a command.
    """
    cleaned = text.strip()
    if not cleaned:
        return None

    candidate = None
    m = PREFIX_RE.match(cleaned)
    if m:
        candidate = m.group(1).strip()
    elif command_mode:
        candidate = cleaned

    if not candidate:
        return None

    for pattern, cmd_type, arg in COMMAND_PATTERNS:
        if pattern.match(candidate):
            return (cmd_type, arg)

    return None
