import React from 'react';
import {
  FilePlus2,
  Save,
  Undo2,
  Redo2,
  Eye,
  FileDown,
  Printer,
  Stethoscope,
  FolderOpen,
} from 'lucide-react';
import { SavedDraft, TemplateSummary } from '../types';

interface TopToolbarProps {
  templates: TemplateSummary[];
  selectedTemplateId: string;
  onSelectTemplate: (id: string) => void;
  onNewReport: () => void;
  onSaveDraft: () => void;
  savedDrafts: SavedDraft[];
  onLoadDraft: (draft: SavedDraft) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onPreview: () => void;
  onDownloadPdf: () => void;
  onPrint: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  templates,
  selectedTemplateId,
  onSelectTemplate,
  onNewReport,
  onSaveDraft,
  savedDrafts,
  onLoadDraft,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onPreview,
  onDownloadPdf,
  onPrint,
}) => {
  return (
    <header className="no-print bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm z-20">
      {/* Left: Nidan Logo */}
      <div className="flex items-center gap-3">
        <img
          src="/nidan-logo.png"
          alt="Nidan Diagnostic & Research Centre"
          className="h-10 w-auto object-contain"
        />
      </div>

      {/* Right: Document Actions */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onNewReport}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
          title="Clear and start a new report"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-teal-700" />
          New Report
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
          title="Save draft to local browser storage"
        >
          <Save className="w-3.5 h-3.5 text-teal-700" />
          Save Draft
        </button>

        {savedDrafts.length > 0 && (
          <div className="relative group">
            <select
              aria-label="Load saved draft"
              defaultValue=""
              onChange={(e) => {
                const draft = savedDrafts.find((d) => d.id === e.target.value);
                if (draft) onLoadDraft(draft);
                e.target.value = '';
              }}
              className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-md px-2 py-1.5 border border-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="" disabled>
                Load Draft ({savedDrafts.length})
              </option>
              {savedDrafts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.templateName} — {new Date(d.updatedAt).toLocaleTimeString()}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-md transition-colors"
          title="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Undo
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-md transition-colors"
          title="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" />
          Redo
        </button>

        <div className="h-5 w-px bg-slate-200 mx-1" />

        <button
          type="button"
          onClick={onPreview}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-md transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          Preview
        </button>

        <button
          type="button"
          onClick={onDownloadPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-md shadow-sm transition-colors"
        >
          <FileDown className="w-3.5 h-3.5" />
          Download PDF
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-md shadow-sm transition-colors"
        >
          <Printer className="w-3.5 h-3.5" />
          Print
        </button>
      </div>
    </header>
  );
};
