"""Strict Pydantic v2 schemas for Nidan backend API and LLM outputs."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


class ProcessTranscriptRequest(BaseModel):
    transcript: str = Field(..., min_length=1, description="Transcribed text to process")
    templateId: str = Field(default="abdomen-pelvis", description="Template identifier")
    mode: str = Field(default="direct", description="'direct' or 'smart'")
    activeSection: Optional[str] = Field(default=None, description="Currently focused section ID")
    commandMode: bool = Field(default=False, description="Whether explicit voice command mode is active")


class VerifyRefactorRequest(BaseModel):
    transcript: str = Field(..., min_length=1, description="Raw Whisper transcript or spoken text")
    templateId: str = Field(default="abdomen-pelvis", description="Template identifier")
    currentDraft: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Structured JSON draft state: {placeholders: {...}, sections: {...}}",
    )


class AuditSectionItem(BaseModel):
    id: str = Field(..., description="Section identifier")
    heading: str = Field(..., description="Section heading text")
    paragraphs: List[str] = Field(default_factory=list, description="Populated paragraphs")


class AuditReportRequest(BaseModel):
    templateId: str = Field(default="abdomen-pelvis", description="Template identifier")
    sections: List[AuditSectionItem] = Field(..., description="Populated report sections")


class DraftRequest(BaseModel):
    templateId: str = Field(..., min_length=1)
    templateName: str = Field(..., min_length=1)
    html: str = Field(..., min_length=1)
    isAutosave: bool = False
    rawTranscript: Optional[str] = Field(default=None, description="Last raw Whisper transcript for feedback loop")
    llmOutput: Optional[Dict[str, Any]] = Field(default=None, description="Last LLM output JSON for feedback loop")


class VerifyRefactorLLMOutput(BaseModel):
    """Strict schema validated against Groq LLM JSON output."""

    correctedTranscript: str = ""
    placeholders: Dict[str, str] = Field(default_factory=dict)
    sectionTexts: Dict[str, List[str]] = Field(default_factory=dict)
    corrections: List[str] = Field(default_factory=list)
    missingFindings: List[str] = Field(default_factory=list)
    doctorFeedback: str = ""
    unmatchedText: List[str] = Field(default_factory=list)

    @field_validator("placeholders", mode="before")
    @classmethod
    def coerce_placeholders(cls, v: Any) -> Dict[str, str]:
        if not isinstance(v, dict):
            return {}
        return {
            str(k): str(val).strip()
            for k, val in v.items()
            if val is not None and str(val).strip() != ""
        }

    @field_validator("sectionTexts", mode="before")
    @classmethod
    def coerce_section_texts(cls, v: Any) -> Dict[str, List[str]]:
        if not isinstance(v, dict):
            return {}
        result: Dict[str, List[str]] = {}
        for sec_id, lines in v.items():
            if isinstance(lines, list):
                cleaned = [str(x).strip() for x in lines if str(x).strip()]
                if cleaned:
                    result[str(sec_id)] = cleaned
            elif isinstance(lines, str) and lines.strip():
                result[str(sec_id)] = [lines.strip()]
        return result

    @field_validator("corrections", "missingFindings", "unmatchedText", mode="before")
    @classmethod
    def coerce_str_list(cls, v: Any) -> List[str]:
        if not isinstance(v, list):
            return []
        return [str(x).strip() for x in v if str(x).strip()]


class AuditReportLLMOutput(BaseModel):
    """Strict schema validated against Groq Audit LLM JSON output."""

    auditPassed: bool = True
    issues: List[str] = Field(default_factory=list)
    fixedSections: Dict[str, List[str]] = Field(default_factory=dict)

    @field_validator("fixedSections", mode="before")
    @classmethod
    def coerce_fixed_sections(cls, v: Any) -> Dict[str, List[str]]:
        if not isinstance(v, dict):
            return {}
        result: Dict[str, List[str]] = {}
        for sec_id, lines in v.items():
            if isinstance(lines, list):
                cleaned = [str(x).strip() for x in lines if str(x).strip()]
                if cleaned:
                    result[str(sec_id)] = cleaned
            elif isinstance(lines, str) and lines.strip():
                result[str(sec_id)] = [lines.strip()]
        return result

    @field_validator("issues", mode="before")
    @classmethod
    def coerce_issues(cls, v: Any) -> List[str]:
        if not isinstance(v, list):
            return []
        return [str(x).strip() for x in v if str(x).strip()]
