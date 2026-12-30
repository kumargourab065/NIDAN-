import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import html2pdf from 'html2pdf.js';

import { TopToolbar } from './components/TopToolbar';
import { ReportEditor } from './components/ReportEditor';
import { VoiceAssistantPanel } from './components/VoiceAssistantPanel';
import { PreviewModal } from './components/PreviewModal';
import { NewReportModal } from './components/NewReportModal';
import {
  NidanLetterheadFooter,
  NidanLetterheadHeader,
  PatientHeaderData,
} from './components/NidanLetterhead';
import { useVoiceRecorder } from './hooks/useVoiceRecorder';
import {
  auditReportApi,
  fetchAutosaveApi,
  fetchDrafts,
  fetchModelStatus,
  fetchTemplate,
  fetchTemplates,
  runNidanGraphWs,
  saveDraftApi,
} from './services/api';
import {
  ModelStatus,
  ReportTemplate,
  SavedDraft,
  TemplateSummary,
  VerifyRefactorResponse,
} from './types';
import { FontSize } from './utils/fontSizeExtension';
import { PlaceholderHighlighter } from './utils/placeholderHighlighter';
import {
  applyAuditFixesToHtml,
  applySmartUpdatesToHtml,
  buildInitialReportHtml,
  countUnresolvedPlaceholders,
  extractPatientHeaderFromTemplate,
  extractPopulatedSectionsForAudit,
  extractStructuredDraftState,
  sanitizeForPreviewOrPrint,
  stripLegacyHeaderFooterFromHtml,
} from './utils/templateHtml';

const AUTOSAVE_KEY = 'voicedoc_autosave_v3';
const DRAFTS_KEY = 'voicedoc_drafts_v3';

// Clear legacy localStorage cache automatically
try {
  localStorage.removeItem('voicedoc_autosave_v1');
  localStorage.removeItem('voicedoc_drafts_v1');
  localStorage.removeItem('voicedoc_autosave_v2');
  localStorage.removeItem('voicedoc_drafts_v2');
} catch {
  // ignore
}

export default function App() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('abdomen-pelvis');
  const [currentTemplate, setCurrentTemplate] = useState<ReportTemplate | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);

  const [commandMode, setCommandMode] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string | null>('liver');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [unmatchedItems, setUnmatchedItems] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [llmResult, setLlmResult] = useState<VerifyRefactorResponse | null>(null);
  const [isVerifyingLlm, setIsVerifyingLlm] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [editorHtml, setEditorHtml] = useState<string>('');
  const [unresolvedCount, setUnresolvedCount] = useState<number>(0);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);
  const [isAuditingPreview, setIsAuditingPreview] = useState<boolean>(false);
  const [auditIssues, setAuditIssues] = useState<string[]>([]);
  const [newReportModalOpen, setNewReportModalOpen] = useState<boolean>(false);
  const [patientHeader, setPatientHeader] = useState<PatientHeaderData>({
    patientName: 'Mr. JAIMINI RATH',
    ageGender: '65 Years/Male',
    referBy: 'DR SELF',
    regCentre: 'Nidan-Bapuji Nagar',
    clientName: '',
    registrationNo: '2501130132',
    regDate: '13-Jan-25 09:08 AM',
    reportDate: '13-Jan-25 10:04 AM',
  });

  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;
  const commandModeRef = useRef(commandMode);
  commandModeRef.current = commandMode;
  const templateIdRef = useRef(selectedTemplateId);
  templateIdRef.current = selectedTemplateId;
  const currentTemplateRef = useRef(currentTemplate);
  currentTemplateRef.current = currentTemplate;
  const autosaveTimerRef = useRef<number | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      FontSize,
      PlaceholderHighlighter,
    ],
    content: '',
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      setEditorHtml(html);
      setUnresolvedCount(countUnresolvedPlaceholders(html));
      // Instant localStorage autosave + debounced PostgreSQL autosave
      try {
        localStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({
            templateId: templateIdRef.current,
            html,
            updatedAt: new Date().toISOString(),
          })
        );
        setLastSavedAt(new Date().toLocaleTimeString());
      } catch {
        // Ignore storage quota errors
      }
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = window.setTimeout(() => {
        const tpl = currentTemplateRef.current;
        if (!tpl) return;
        saveDraftApi({
          templateId: tpl.id,
          templateName: tpl.templateName,
          html,
          isAutosave: true,
        }).catch(() => {});
      }, 2000);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      // Detect which section heading precedes the cursor
      const { from } = ed.state.selection;
      let detected: string | null = null;
      ed.state.doc.descendants((node, pos) => {
        if (pos > from) return false;
        if (node.type.name === 'heading' && node.textContent) {
          const txt = node.textContent.toLowerCase();
          if (txt.includes('liver')) detected = 'liver';
          else if (txt.includes('cbd')) detected = 'cbd';
          else if (txt.includes('gallbladder')) detected = 'gallbladder';
          else if (txt.includes('pancreas')) detected = 'pancreas';
          else if (txt.includes('aorta')) detected = 'aorta';
          else if (txt.includes('spleen')) detected = 'spleen';
          else if (txt.includes('right kidney')) detected = 'right_kidney';
          else if (txt.includes('left kidney')) detected = 'left_kidney';
          else if (txt.includes('kidney')) detected = 'kidneys';
          else if (txt.includes('ureter')) detected = 'ureters';
          else if (txt.includes('bladder')) detected = 'bladder';
          else if (txt.includes('prostate')) detected = 'prostate';
          else if (txt.includes('uterus')) detected = 'uterus';
          else if (txt.includes('right ovary')) detected = 'right_ovary';
          else if (txt.includes('left ovary')) detected = 'left_ovary';
          else if (txt.includes('pouch of douglas')) detected = 'pod';
          else if (txt.includes('additional')) detected = 'additional';
          else if (txt.includes('impression')) detected = 'impression';
          else if (txt.includes('suggestion')) detected = 'suggestion';
        }
      });
      if (detected) setActiveSection(detected);
    },
  });

  // Load templates & restore autosave if matching
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const list = await fetchTemplates();
        if (!mounted) return;
        setTemplates(list);
        const defaultId = list[0]?.id || 'abdomen-pelvis';
        setSelectedTemplateId(defaultId);

        const tpl = await fetchTemplate(defaultId);
        if (!mounted) return;
        setCurrentTemplate(tpl);
        setPatientHeader(extractPatientHeaderFromTemplate(tpl));

        // Load saved drafts from PostgreSQL
        fetchDrafts()
          .then((dbDrafts) => {
            if (mounted && dbDrafts.length > 0) {
              setSavedDrafts(dbDrafts);
            }
          })
          .catch(() => {});

        // Always start with a clean blank template on page open (manual drafts remain in Load Draft)
        if (editor) {
          const initial = buildInitialReportHtml(tpl);
          editor.commands.setContent(initial);
          setEditorHtml(initial);
          setUnresolvedCount(countUnresolvedPlaceholders(initial));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load templates');
      }
    }
    if (editor) {
      init();
    }
    return () => {
      mounted = false;
    };
  }, [editor]);

  // Poll Whisper model status until ready
  useEffect(() => {
    let timer: number | null = null;
    const checkStatus = async () => {
      try {
        const status = await fetchModelStatus();
        setModelStatus(status);
        if (status.status === 'loading') {
          timer = window.setTimeout(checkStatus, 2500);
        }
      } catch {
        timer = window.setTimeout(checkStatus, 4000);
      }
    };
    checkStatus();
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const runLangGraphAudioPipeline = useCallback(
    async (audioBlob?: Blob, textTranscript?: string) => {
      if (!editor) return;
      setError(null);
      setIsVerifyingLlm(true);
      try {
        const result = await runNidanGraphWs({
          audioBlob,
          transcript: textTranscript,
          templateId: templateIdRef.current,
          currentDraft: extractStructuredDraftState(editor.getHTML()),
        });

        setLiveTranscript(result.correctedTranscript || result.rawTranscript || '');
        setLlmResult({
          llmUsed: result.llmUsed,
          model: result.model,
          correctedTranscript: result.correctedTranscript,
          placeholders: result.placeholders,
          sectionTexts: result.sectionTexts,
          corrections: result.corrections,
          missingFindings: result.missingFindings,
          doctorFeedback: result.doctorFeedback,
          unmatchedText: result.unmatchedText,
        });

        const hasUpdates =
          Object.keys(result.placeholders || {}).length > 0 ||
          Object.keys(result.sectionTexts || {}).length > 0;
        if (hasUpdates) {
          const updatedHtml = applySmartUpdatesToHtml(
            editor.getHTML(),
            result.placeholders,
            result.sectionTexts
          );
          editor.commands.setContent(updatedHtml, true);
          setEditorHtml(updatedHtml);
          setUnresolvedCount(countUnresolvedPlaceholders(updatedHtml));
        }

        const combinedWarnings = [
          ...(result.clinicalWarnings || []),
          ...(result.retryCount > 0 ? ['Auto-retried LLM once after validation check.'] : []),
        ];
        setWarnings(combinedWarnings);
        if ((result.unmatchedText || []).length > 0) {
          setUnmatchedItems((prev) => [...prev, ...result.unmatchedText]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'LangGraph pipeline failed');
      } finally {
        setIsVerifyingLlm(false);
      }
    },
    [editor]
  );

  const {
    state: recordingState,
    elapsedSeconds,
    analyser,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
  } = useVoiceRecorder({
    onIncrementalTranscript: (text) => {
      setLiveTranscript(text);
    },
    onFinalAudio: runLangGraphAudioPipeline,
    onError: (errMsg) => setError(errMsg),
  });

  const handleSelectTemplate = async (id: string) => {
    setSelectedTemplateId(id);
    try {
      const tpl = await fetchTemplate(id);
      setCurrentTemplate(tpl);
      setPatientHeader(extractPatientHeaderFromTemplate(tpl));
      const initial = buildInitialReportHtml(tpl);
      editor?.commands.setContent(initial);
      setEditorHtml(initial);
      setUnresolvedCount(countUnresolvedPlaceholders(initial));
      setUnmatchedItems([]);
      setWarnings([]);
      setLlmResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch template');
    }
  };

  const handleNewReport = () => {
    setNewReportModalOpen(true);
  };

  const handleStartTemplateReport = async (templateId: string) => {
    setNewReportModalOpen(false);
    try {
      const tpl = await fetchTemplate(templateId);
      setSelectedTemplateId(templateId);
      setCurrentTemplate(tpl);
      setPatientHeader(extractPatientHeaderFromTemplate(tpl));
      const initial = buildInitialReportHtml(tpl);
      editor?.commands.setContent(initial);
      setEditorHtml(initial);
      setUnresolvedCount(countUnresolvedPlaceholders(initial));
      setLiveTranscript('');
      setUnmatchedItems([]);
      setWarnings([]);
      setLlmResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load template');
    }
  };

  const handleSaveDraft = async () => {
    if (!editor || !currentTemplate) return;
    const html = editor.getHTML();
    try {
      const saved = await saveDraftApi({
        templateId: currentTemplate.id,
        templateName: currentTemplate.templateName,
        html,
        isAutosave: false,
        rawTranscript: liveTranscript || undefined,
        llmOutput: llmResult ? (llmResult as unknown as Record<string, unknown>) : undefined,
      });
      const next = [saved, ...savedDrafts].slice(0, 20);
      setSavedDrafts(next);
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
      setLastSavedAt(new Date().toLocaleTimeString());
    } catch {
      const draft: SavedDraft = {
        id: `draft-${Date.now()}`,
        templateId: currentTemplate.id,
        templateName: currentTemplate.templateName,
        html,
        updatedAt: new Date().toISOString(),
      };
      const next = [draft, ...savedDrafts].slice(0, 10);
      setSavedDrafts(next);
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(next));
      setLastSavedAt(new Date().toLocaleTimeString());
    }
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    if (!editor) return;
    const clean = stripLegacyHeaderFooterFromHtml(draft.html);
    editor.commands.setContent(clean);
    setEditorHtml(clean);
    setUnresolvedCount(countUnresolvedPlaceholders(clean));
  };

  const pdfRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadPdf = () => {
    const target = pdfRef.current;
    if (!target) return;

    html2pdf()
      .set({
        margin: 0,
        filename: `Nidan-Report-${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      })
      .from(target)
      .save();
  };

  const handleOpenPreview = async () => {
    setPreviewOpen(true);
    setAuditIssues([]);
    const currentHtml = editor?.getHTML() || editorHtml;
    const sections = extractPopulatedSectionsForAudit(currentHtml);
    if (sections.length === 0) return;

    setIsAuditingPreview(true);
    try {
      const audit = await auditReportApi({
        templateId: templateIdRef.current,
        sections,
      });
      setAuditIssues(audit.issues || []);
      if (audit.fixedSections && Object.keys(audit.fixedSections).length > 0 && editor) {
        const fixedHtml = applyAuditFixesToHtml(editor.getHTML(), audit.fixedSections);
        editor.commands.setContent(fixedHtml, true);
        setEditorHtml(fixedHtml);
        setUnresolvedCount(countUnresolvedPlaceholders(fixedHtml));
      }
    } catch {
      // Non-blocking: preview still works even if audit fails
    } finally {
      setIsAuditingPreview(false);
    }
  };

  const handlePrint = () => {
    if (!previewOpen) {
      // Open preview first so doctor reviews before printing
      handleOpenPreview();
      return;
    }
    window.print();
  };

  const cleanPrintHtml = sanitizeForPreviewOrPrint(editorHtml);

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      <TopToolbar
        templates={templates}
        selectedTemplateId={selectedTemplateId}
        onSelectTemplate={handleSelectTemplate}
        onNewReport={handleNewReport}
        onSaveDraft={handleSaveDraft}
        savedDrafts={savedDrafts}
        onLoadDraft={handleLoadDraft}
        onUndo={() => editor?.chain().focus().undo().run()}
        onRedo={() => editor?.chain().focus().redo().run()}
        canUndo={Boolean(editor?.can().undo())}
        canRedo={Boolean(editor?.can().redo())}
        onPreview={handleOpenPreview}
        onDownloadPdf={handleDownloadPdf}
        onPrint={handlePrint}
      />

      <main className="no-print flex-1 flex flex-col lg:flex-row overflow-hidden">
        <ReportEditor
          editor={editor}
          templateName={currentTemplate?.templateName || 'U/S OF ABDOMEN & PELVIS'}
          patient={patientHeader}
          onChangePatient={(field, value) =>
            setPatientHeader((prev) => ({ ...prev, [field]: value }))
          }
          unresolvedCount={unresolvedCount}
          lastSavedAt={lastSavedAt}
          activeSection={activeSection}
        />

        <VoiceAssistantPanel
          recordingState={recordingState}
          elapsedSeconds={elapsedSeconds}
          analyser={analyser}
          onStart={startRecording}
          onPause={pauseRecording}
          onResume={resumeRecording}
          onStop={stopRecording}
          commandMode={commandMode}
          onToggleCommandMode={() => setCommandMode((v) => !v)}
          modelStatus={modelStatus}
          activeSection={activeSection}
          liveTranscript={liveTranscript}
          onChangeLiveTranscript={setLiveTranscript}
          onInsertTranscript={() => runLangGraphAudioPipeline(undefined, liveTranscript)}
          onClearTranscript={() => setLiveTranscript('')}
          unmatchedItems={unmatchedItems}
          onInsertUnmatched={(item, idx) => {
            editor?.chain().focus().insertContent(`${item} `).run();
            setUnmatchedItems((prev) => prev.filter((_, i) => i !== idx));
          }}
          onClearUnmatched={() => setUnmatchedItems([])}
          warnings={warnings}
          llmResult={llmResult}
          isVerifyingLlm={isVerifyingLlm}
          error={error}
        />
      </main>

      <NewReportModal
        isOpen={newReportModalOpen}
        templates={templates}
        currentTemplateId={selectedTemplateId}
        onSelect={handleStartTemplateReport}
        onClose={() => setNewReportModalOpen(false)}
      />

      <PreviewModal
        isOpen={previewOpen}
        templateName={currentTemplate?.templateName || 'U/S OF ABDOMEN & PELVIS'}
        patient={patientHeader}
        rawHtml={editorHtml}
        isAuditing={isAuditingPreview}
        auditIssues={auditIssues}
        onClose={() => setPreviewOpen(false)}
        onDownloadPdf={handleDownloadPdf}
        onPrint={() => window.print()}
      />

      {/* Offscreen A4 Sheet for PDF Export */}
      <div className="no-print fixed left-[-9999px] top-0 pointer-events-none">
        <div
          ref={pdfRef}
          className="font-times w-[210mm] min-h-[297mm] bg-white px-10 py-6 text-slate-900 flex flex-col justify-between"
        >
          <div>
            <NidanLetterheadHeader
              templateName={currentTemplate?.templateName || 'U/S OF ABDOMEN & PELVIS'}
              patient={patientHeader}
            />
            <div
              className="medical-report-preview px-2"
              dangerouslySetInnerHTML={{ __html: cleanPrintHtml }}
            />
          </div>
          <NidanLetterheadFooter reportDate={patientHeader.reportDate} />
        </div>
      </div>

      {/* Dedicated A4 Print Container */}
      <div className="print-only">
        <div className="flex flex-col justify-between min-h-[265mm]">
          <div>
            <NidanLetterheadHeader
              templateName={currentTemplate?.templateName || 'U/S OF ABDOMEN & PELVIS'}
              patient={patientHeader}
            />
            <div
              className="medical-report-preview px-2"
              dangerouslySetInnerHTML={{ __html: cleanPrintHtml }}
            />
          </div>
          <NidanLetterheadFooter reportDate={patientHeader.reportDate} />
        </div>
      </div>
    </div>
  );
}
