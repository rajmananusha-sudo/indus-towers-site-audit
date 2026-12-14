import React, { useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  PenTool,
  Presentation,
  Printer,
  Share2,
  Sparkles,
} from 'lucide-react';
import { generateExecutiveSummary } from '../services/geminiInspector';
import {
  GeminiConfig,
  SignOffDecision,
  SiteAudit,
  StakeholderSignOff,
  TakeoverVerdict,
} from '../types/audit';
import { SiteAuditMetrics } from '../utils/auditMetrics';
import { SignatureModal } from './SignatureModal';

interface SummarySignOffViewProps {
  site: SiteAudit;
  metrics: SiteAuditMetrics;
  geminiConfig: GeminiConfig;
  onUpdateSite: (updater: (prev: SiteAudit) => SiteAudit) => void;
  onOpenAiSettings: () => void;
  onExportPptx: () => void;
  onExportExcel: () => void;
  onOpenShareModal: () => void;
}

const VERDICT_OPTIONS: TakeoverVerdict[] = [
  'Pending Completion',
  'Approved for Takeover',
  'Conditional Acceptance',
  'Rejected / Re-Audit',
];

const DECISION_OPTIONS: SignOffDecision[] = [
  'Pending',
  'Accepted',
  'Conditional Acceptance',
  'Rejected',
];

export const SummarySignOffView: React.FC<SummarySignOffViewProps> = ({
  site,
  metrics,
  geminiConfig,
  onUpdateSite,
  onOpenAiSettings,
  onExportPptx,
  onExportExcel,
  onOpenShareModal,
}) => {
  const [signingIdx, setSigningIdx] = useState<number | null>(null);
  const [draftingAi, setDraftingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const updateSignOff = (idx: number, patch: Partial<StakeholderSignOff>) => {
    onUpdateSite((prev) => ({
      ...prev,
      signOffs: prev.signOffs.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const handleDraftSummary = async () => {
    if (!geminiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    setDraftingAi(true);
    setAiError(null);
    try {
      const draft = await generateExecutiveSummary(geminiConfig, site);
      onUpdateSite((prev) => ({
        ...prev,
        summaryNarrative: draft.siteSummaryNarrative,
        urgentPunchList: draft.urgentPunchList,
        verdict: draft.recommendedVerdict,
      }));
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI summary.');
    } finally {
      setDraftingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Health & Scoring */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Site Audit Health &amp; Takeover Scoring
            </h2>
            <p className="text-xs text-slate-500">
              Target readiness threshold for unconditional takeover: 85%+
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Takeover Verdict:
            </label>
            <select
              value={site.verdict}
              onChange={(e) =>
                onUpdateSite((prev) => ({
                  ...prev,
                  verdict: e.target.value as TakeoverVerdict,
                }))
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {VERDICT_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold text-slate-500">Completed</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">
              {metrics.checkedCount}/{metrics.totalItems}
            </div>
            <div className="text-[11px] text-slate-500">{metrics.completionPct}% recorded</div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="text-xs font-semibold text-emerald-700">Pass Items</div>
            <div className="mt-1 text-2xl font-bold text-emerald-800">{metrics.passCount}</div>
            <div className="text-[11px] text-emerald-700">Compliant checkpoints</div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="text-xs font-semibold text-amber-700">Defects</div>
            <div className="mt-1 text-2xl font-bold text-amber-800">
              {metrics.defectCount + metrics.failCount}
            </div>
            <div className="text-[11px] text-amber-700">Action required</div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
            <div className="text-xs font-semibold text-sky-700">Readiness Score</div>
            <div className="mt-1 text-2xl font-bold text-sky-900">{metrics.readinessScore}%</div>
            <div className="text-[11px] text-sky-700">Target: 85%+</div>
          </div>
        </div>
      </div>

      {/* Narrative & Punch List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900">
            Executive Site Summary &amp; Field Narrative
          </h3>
          <button
            type="button"
            onClick={handleDraftSummary}
            disabled={draftingAi}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {draftingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {draftingAi ? 'Drafting with Gemini...' : 'Draft Summary with Gemini AI'}
          </button>
        </div>

        {aiError && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {aiError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Site Summary Narrative
            </label>
            <textarea
              rows={5}
              value={site.summaryNarrative}
              onChange={(e) =>
                onUpdateSite((prev) => ({ ...prev, summaryNarrative: e.target.value }))
              }
              placeholder="Summarize site condition, power availability, tower integrity, and takeover readiness..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Urgent Punch List &amp; Rectification Notes
            </label>
            <textarea
              rows={5}
              value={site.urgentPunchList}
              onChange={(e) =>
                onUpdateSite((prev) => ({ ...prev, urgentPunchList: e.target.value }))
              }
              placeholder="List critical items to fix before final takeover sign-off..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Handover Sign-Off Matrix */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">
            Handover Sign-Off Matrix (Airtel → Indus Africa)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Organisation</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Decision</th>
                <th className="px-3 py-3">Remarks</th>
                <th className="px-3 py-3">Signature</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {site.signOffs.map((row, idx) => (
                <tr key={row.role}>
                  <td className="px-3 py-3 font-bold capitalize text-slate-900">{row.role}</td>
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.name}
                      placeholder="Authorized Person Name"
                      onChange={(e) => updateSignOff(idx, { name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.organisation}
                      placeholder="Company / Department"
                      onChange={(e) => updateSignOff(idx, { organisation: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="date"
                      value={row.date}
                      onChange={(e) => updateSignOff(idx, { date: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <select
                      value={row.decision}
                      onChange={(e) =>
                        updateSignOff(idx, { decision: e.target.value as SignOffDecision })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {DECISION_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="text"
                      value={row.remarks}
                      placeholder="Approval remarks..."
                      onChange={(e) => updateSignOff(idx, { remarks: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      {row.signatureDataUrl && (
                        <img
                          src={row.signatureDataUrl}
                          alt={`${row.role} signature`}
                          className="h-8 w-20 rounded border border-slate-200 bg-white object-contain"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setSigningIdx(idx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <PenTool className="h-3 w-3 text-emerald-700" />
                        {row.signatureDataUrl ? 'Re-Sign' : 'Sign'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPptx}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Presentation className="h-4 w-4" />
            PowerPoint (.pptx)
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={onOpenShareModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Share2 className="h-4 w-4" />
            Share / Master
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            PDF
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateSite((prev) => ({
              ...prev,
              fleetStatus: 'Submitted (Review)',
              verdict:
                prev.verdict === 'Pending Completion'
                  ? metrics.defectCount + metrics.failCount === 0
                    ? 'Approved for Takeover'
                    : 'Conditional Acceptance'
                  : prev.verdict,
            }))
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          Mark Completed
        </button>
      </div>

      <SignatureModal
        isOpen={signingIdx !== null}
        roleTitle={signingIdx !== null ? site.signOffs[signingIdx]?.role ?? '' : ''}
        initialDataUrl={
          signingIdx !== null ? site.signOffs[signingIdx]?.signatureDataUrl : undefined
        }
        onClose={() => setSigningIdx(null)}
        onSave={(dataUrl) => {
          if (signingIdx !== null) {
            updateSignOff(signingIdx, { signatureDataUrl: dataUrl });
          }
        }}
      />
    </div>
  );
};
