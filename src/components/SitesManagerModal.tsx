import React, { useRef } from 'react';
import {
  Copy,
  Database,
  Download,
  FileSpreadsheet,
  FolderPlus,
  Presentation,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SiteAudit } from '../types/audit';
import { computeSiteMetrics } from '../utils/auditMetrics';

interface SitesManagerModalProps {
  isOpen: boolean;
  sites: SiteAudit[];
  activeSiteId: string;
  onClose: () => void;
  onSelectSite: (siteInternalId: string) => void;
  onCreateBlankSite: () => void;
  onLoadSamples: () => void;
  onDuplicateSite: (site: SiteAudit) => void;
  onDeleteSite: (siteInternalId: string) => void;
  onImportJson: (sites: SiteAudit[]) => void;
  onBackupJson: () => void;
  onExportSiteExcel: (site: SiteAudit) => void;
  onExportSitePptx: (site: SiteAudit) => void;
  onExportMasterExcel: () => void;
  onExportMasterPptx: () => void;
  onOpenCapaHub: () => void;
}

export const SitesManagerModal: React.FC<SitesManagerModalProps> = ({
  isOpen,
  sites,
  activeSiteId,
  onClose,
  onSelectSite,
  onCreateBlankSite,
  onLoadSamples,
  onDuplicateSite,
  onDeleteSite,
  onImportJson,
  onBackupJson,
  onExportSiteExcel,
  onExportSitePptx,
  onExportMasterExcel,
  onExportMasterPptx,
  onOpenCapaHub,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      onImportJson(arr as SiteAudit[]);
    } catch {
      alert('Invalid JSON site backup file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Site Audits &amp; Local Storage Manager ({sites.length})
            </h2>
            <p className="text-xs text-slate-500">
              All site data is saved offline in browser storage at zero server cost.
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

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onCreateBlankSite();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Blank Site
          </button>

          <button
            type="button"
            onClick={onLoadSamples}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Database className="h-3.5 w-3.5" />
            Load 3 Samples
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={onBackupJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Backup JSON
          </button>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportMasterPptx}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Presentation className="h-3.5 w-3.5 text-emerald-700" />
              Master PPT
            </button>
            <button
              type="button"
              onClick={onExportMasterExcel}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              Master Excel
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenCapaHub();
                onClose();
              }}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              CAPA Hub
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="space-y-2.5">
            {sites.map((site) => {
              const m = computeSiteMetrics(site);
              const isCurrent = site.id === activeSiteId;
              return (
                <div
                  key={site.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {site.metadata.siteId || 'New Site'}
                      </span>
                      <span className="text-sm font-medium text-slate-700">
                        {site.metadata.siteName || 'Untitled'}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {site.metadata.country}
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Auditor: {site.metadata.auditor || '—'} · Checked: {m.checkedCount}/
                      {m.totalItems} · Readiness: {m.readinessScore}% · Defects:{' '}
                      {m.defectCount + m.failCount}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSite(site.id);
                        onClose();
                      }}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportSitePptx(site)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      PPTX
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportSiteExcel(site)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      XLSX
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateSite(site)}
                      title="Duplicate site"
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {sites.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteSite(site.id)}
                        title="Delete site"
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
