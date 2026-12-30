import React from 'react';
import { X, FileText } from 'lucide-react';
import { TemplateSummary } from '../types';

interface NewReportModalProps {
  isOpen: boolean;
  templates: TemplateSummary[];
  currentTemplateId: string;
  onSelect: (templateId: string) => void;
  onClose: () => void;
}

export const NewReportModal: React.FC<NewReportModalProps> = ({
  isOpen,
  templates,
  currentTemplateId,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Select Report Template</h2>
            <p className="text-xs text-slate-500">
              Choose a template to start a new medical report.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200"
            aria-label="Close template selector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          {templates.map((tpl) => {
            const isActive = tpl.id === currentTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelect(tpl.id)}
                className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-start gap-3 ${
                  isActive
                    ? 'border-teal-500 bg-teal-50/70 ring-1 ring-teal-500'
                    : 'border-slate-200 hover:border-teal-400 hover:bg-slate-50'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">
                      {tpl.templateName}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {tpl.sectionCount} sections
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{tpl.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
