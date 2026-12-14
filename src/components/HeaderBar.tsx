import React from 'react';
import {
  FileSpreadsheet,
  FolderOpen,
  Presentation,
  Share2,
  Sparkles,
} from 'lucide-react';
import { GeminiConfig, SiteAudit } from '../types/audit';

interface HeaderBarProps {
  sites: SiteAudit[];
  activeSite: SiteAudit;
  geminiConfig: GeminiConfig;
  onSelectSite: (siteInternalId: string) => void;
  onOpenSitesModal: () => void;
  onOpenAiSettings: () => void;
  onExportPpt: () => void;
  onExportExcel: () => void;
  onOpenExportModal: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  sites,
  activeSite,
  geminiConfig,
  onSelectSite,
  onOpenSitesModal,
  onOpenAiSettings,
  onExportPpt,
  onExportExcel,
  onOpenExportModal,
}) => {
  const hasKey = Boolean(geminiConfig.apiKey.trim());

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur no-print">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-sm font-bold tracking-tight text-white shadow-sm">
              IN
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-slate-900">
                Indus Towers Africa
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Passive Site Audit &amp; Takeover Checksheet
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-2">
            <select
              aria-label="Active site selector"
              value={activeSite.id}
              onChange={(e) => onSelectSite(e.target.value)}
              className="max-w-[230px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
            >
              {sites.map((s) => {
                const label = `${s.metadata.siteId || 'New Site'} · ${
                  s.metadata.siteName || 'Untitled'
                }`;
                return (
                  <option key={s.id} value={s.id}>
                    {label}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={onOpenSitesModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FolderOpen className="h-3.5 w-3.5 text-emerald-700" />
              Sites ({sites.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiSettings}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              hasKey
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
            title="Configure free Google AI Studio Gemini API Key & Model"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{hasKey ? `Gemini AI · ${geminiConfig.model}` : 'Setup Gemini AI (Free)'}</span>
          </button>

          <button
            type="button"
            onClick={onExportPpt}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800"
          >
            <Presentation className="h-3.5 w-3.5" />
            PPT
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            Excel
          </button>

          <button
            type="button"
            onClick={onOpenExportModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <Share2 className="h-3.5 w-3.5" />
            PPT / Excel
          </button>
        </div>
      </div>
    </header>
  );
};
