import React, { useState } from 'react';
import { X, Printer, FileDown, ShieldCheck } from 'lucide-react';
import { sanitizeForPreviewOrPrint } from '../utils/templateHtml';
import {
  NidanLetterheadFooter,
  NidanLetterheadHeader,
  PatientHeaderData,
} from './NidanLetterhead';

interface PreviewModalProps {
  isOpen: boolean;
  templateName: string;
  patient: PatientHeaderData;
  rawHtml: string;
  isAuditing?: boolean;
  auditIssues?: string[];
  onClose: () => void;
  onDownloadPdf: () => void;
  onPrint: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  isOpen,
  templateName,
  patient,
  rawHtml,
  isAuditing = false,
  auditIssues = [],
  onClose,
  onDownloadPdf,
  onPrint,
}) => {
  const [doctorReviewed, setDoctorReviewed] = useState(false);

  if (!isOpen) return null;

  const cleanHtml = sanitizeForPreviewOrPrint(rawHtml);

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50 gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Final Report Preview (A4 Print Layout)
            </h2>
            <p className="text-xs text-slate-500">
              Empty measurement sentences and unresolved placeholders are automatically suppressed.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isAuditing ? (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 animate-pulse">
                Checking spelling &amp; sections...
              </span>
            ) : auditIssues.length > 0 ? (
              <span
                title={auditIssues.join('\n')}
                className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                ✓ Auto-fixed {auditIssues.length} issue{auditIssues.length > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                ✓ Verified
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-y-auto bg-slate-200 p-6">
          <div
            id="preview-a4-sheet"
            className="font-times relative mx-auto w-full max-w-[210mm] min-h-[297mm] h-fit bg-white shadow-lg px-10 py-6 pb-8 text-slate-900 flex flex-col justify-between"
          >
            <div>
              <NidanLetterheadHeader templateName={templateName} patient={patient} />
              <div
                className="medical-report-preview px-2"
                dangerouslySetInnerHTML={{ __html: cleanHtml }}
              />
            </div>
            <NidanLetterheadFooter reportDate={patient.reportDate} />
          </div>
        </div>

        {/* Modal Footer with Doctor Review Gate */}
        <div className="px-5 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={doctorReviewed}
              onChange={(e) => setDoctorReviewed(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>I have reviewed all dictated findings and measurements before printing/exporting.</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDownloadPdf}
              disabled={!doctorReviewed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-40 rounded-md"
            >
              <FileDown className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onPrint}
              disabled={!doctorReviewed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-40 rounded-md"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
