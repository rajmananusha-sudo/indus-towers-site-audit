import React, { useRef } from 'react';
import {
  FileSpreadsheet,
  FileUp,
  Presentation,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { SiteAudit } from '../types/audit';

interface ExportShareModalProps {
  isOpen: boolean;
  activeSite: SiteAudit;
  onClose: () => void;
  onExportSitePptx: () => void;
  onExportSiteExcel: () => void;
  onExportMasterExcel: () => void;
  onExportMasterPptx: () => void;
  onExportSiteJson: () => void;
  onImportSiteJson: (sites: SiteAudit[]) => void;
}

export const ExportShareModal: React.FC<ExportShareModalProps> = ({
  isOpen,
  activeSite,
  onClose,
  onExportSitePptx,
  onExportSiteExcel,
  onExportMasterExcel,
  onExportMasterPptx,
  onExportSiteJson,
  onImportSiteJson,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      onImportSiteJson(Array.isArray(parsed) ? parsed : [parsed]);
      onClose();
    } catch {
      alert('Invalid JSON site file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Export Reports &amp; Share</h2>
            <p className="text-xs text-slate-500">
              {activeSite.metadata.siteId || 'New Site'} · Generated 100% client-side
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5 p-5">
          <button
            type="button"
            onClick={onExportSitePptx}
            className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Presentation className="h-5 w-5 text-emerald-700" />
            Download PowerPoint (.pptx)
          </button>

          <button
            type="button"
            onClick={onExportSiteExcel}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            Download Site Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(() => window.print(), 100);
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-5 w-5 text-slate-700" />
            Print / Save PDF Report
          </button>

          <div className="my-2 border-t border-slate-200 pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Fleet &amp; Field Handover
          </div>

          <button
            type="button"
            onClick={onExportMasterExcel}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-sky-700" />
            Master Excel (.xlsx)
          </button>

          <button
            type="button"
            onClick={onExportMasterPptx}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Presentation className="h-4 w-4 text-sky-700" />
            Master Fleet PPT (.pptx)
          </button>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onExportSiteJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Share2 className="h-3.5 w-3.5" />
              Send Site File
            </button>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <FileUp className="h-3.5 w-3.5" />
              Import Site File
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
