export interface TemplateSummary {
  id: string;
  templateName: string;
  subtitle: string;
  sectionCount: number;
}

export interface PatientField {
  key: string;
  label: string;
  default: string;
}

export interface MeasurementTemplate {
  pattern: string;
  placeholders: string[];
}

export interface TemplateSection {
  id: string;
  heading: string;
  keywords: string[];
  measurementTemplates: MeasurementTemplate[];
  textPlaceholder: string;
  content: string;
  allowFreeText: boolean;
}

export interface ReportTemplate {
  id: string;
  templateName: string;
  subtitle: string;
  centreName: string;
  patientFields: PatientField[];
  sections: TemplateSection[];
}

export interface ModelStatus {
  status: 'loading' | 'ready' | 'error';
  model: string;
  device: string;
  computeType: string;
  message: string;
}

export interface TranscribeResponse {
  text: string;
  rawText: string;
  segments: Array<{ start: number; end: number; text: string }>;
  language: string;
  duration: number;
}

export interface VoiceCommand {
  type: 'NEXT_SECTION' | 'GOTO_SECTION' | 'NEW_LINE' | 'NEW_PARAGRAPH' | 'PUNCTUATION' | 'UNDO_LAST';
  arg: string | null;
}

export interface ProcessTranscriptResponse {
  commands: VoiceCommand[];
  placeholders: Record<string, string>;
  sectionTexts: Record<string, string[]>;
  directText: string;
  unmatchedText: string[];
  activeSection: string | null;
  warnings: string[];
}

export type DictationMode = 'direct' | 'smart';

export interface SavedDraft {
  id: string;
  templateId: string;
  templateName: string;
  html: string;
  updatedAt: string;
}

export interface VerifyRefactorResponse {
  llmUsed: boolean;
  model: string;
  correctedTranscript: string;
  placeholders: Record<string, string>;
  sectionTexts: Record<string, string[]>;
  corrections: string[];
  missingFindings: string[];
  doctorFeedback: string;
  unmatchedText: string[];
}

export interface AuditReportResponse {
  llmUsed: boolean;
  model: string;
  auditPassed: boolean;
  issues: string[];
  fixedSections: Record<string, string[]>;
}

export interface GraphPipelineResult {
  type: 'result';
  templateId: string;
  rawTranscript: string;
  llmUsed: boolean;
  model: string;
  retryCount: number;
  validationErrors: string[];
  clinicalWarnings: string[];
  parameterStatus: Record<string, string>;
  correctedTranscript: string;
  placeholders: Record<string, string>;
  sectionTexts: Record<string, string[]>;
  corrections: string[];
  missingFindings: string[];
  doctorFeedback: string;
  unmatchedText: string[];
}
