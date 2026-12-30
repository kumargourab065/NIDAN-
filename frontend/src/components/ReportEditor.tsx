import React from 'react';
import { Editor, EditorContent } from '@tiptap/react';
import { Bold, Underline } from 'lucide-react';
import {
  NidanLetterheadFooter,
  NidanLetterheadHeader,
  PatientHeaderData,
} from './NidanLetterhead';

interface ReportEditorProps {
  editor: Editor | null;
  templateName: string;
  patient: PatientHeaderData;
  onChangePatient: (field: keyof PatientHeaderData, value: string) => void;
  unresolvedCount: number;
  lastSavedAt: string | null;
  activeSection: string | null;
}

const FONT_SIZES = ['11px', '12px', '13px', '14px', '16px', '18px'];

export const ReportEditor: React.FC<ReportEditorProps> = ({
  editor,
  templateName,
  patient,
  onChangePatient,
  lastSavedAt,
}) => {
  if (!editor) return null;

  return (
    <section className="w-full lg:w-[70%] bg-slate-100 flex flex-col h-full overflow-hidden">
      {/* Editor Formatting Sub-bar */}
      <div className="no-print bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              editor.chain().focus().toggleBold().run();
            }}
            className={`p-1.5 rounded border text-xs flex items-center gap-1 ${
              editor.isActive('bold')
                ? 'bg-teal-50 border-teal-400 text-teal-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Bold</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              editor.chain().focus().toggleUnderline().run();
            }}
            className={`p-1.5 rounded border text-xs flex items-center gap-1 ${
              editor.isActive('underline')
                ? 'bg-teal-50 border-teal-400 text-teal-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Underline"
          >
            <Underline className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Underline</span>
          </button>

          <div className="flex items-center gap-1.5 ml-2">
            <label htmlFor="font-size-select" className="text-xs text-slate-500">
              Font Size:
            </label>
            <select
              id="font-size-select"
              defaultValue="13px"
              onChange={(e) => {
                editor.chain().focus().setFontSize(e.target.value).run();
              }}
              className="text-xs border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              {FONT_SIZES.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          {lastSavedAt && (
            <span className="text-slate-400 hidden xl:inline">
              Auto-saved {lastSavedAt}
            </span>
          )}
        </div>
      </div>

      {/* Scrollable A4 Document Canvas */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        <div
          id="a4-report-sheet"
          className="font-times relative mx-auto w-full max-w-[210mm] min-h-[297mm] h-fit bg-white shadow-md border border-slate-200 rounded-sm px-6 sm:px-10 py-6 pb-8 text-slate-900 flex flex-col justify-between"
        >
          <div>
            <NidanLetterheadHeader
              templateName={templateName}
              patient={patient}
              editable
              onChangePatient={onChangePatient}
            />
            <div className="px-2">
              <EditorContent editor={editor} className="medical-report-editor" />
            </div>
          </div>

          <NidanLetterheadFooter reportDate={patient.reportDate} />
        </div>
      </div>
    </section>
  );
};
