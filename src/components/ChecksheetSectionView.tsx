import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CHECK_ITEMS, CHECK_SECTIONS } from '../data/checksheetData';
import { inspectChecksheetPhoto } from '../services/geminiInspector';
import {
  CheckItemDefinition,
  CheckItemResponse,
  CheckResult,
  CheckSectionDefinition,
  GeminiConfig,
  SiteAudit,
} from '../types/audit';
import { compressImageFile } from '../utils/imageUtils';

interface ChecksheetSectionViewProps {
  section: CheckSectionDefinition;
  site: SiteAudit;
  geminiConfig: GeminiConfig;
  onUpdateResponse: (itemId: string, updated: CheckItemResponse) => void;
  onMarkRestPass: (sectionId: string) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAiSettings: () => void;
}

type FilterMode = 'All' | 'Pending' | 'Defects' | 'Photos';

const RESULT_OPTIONS: CheckResult[] = ['Pending', 'Pass', 'Defect', 'Fail', 'N/A'];

function getResultBadgeClass(result: CheckResult, active: boolean): string {
  if (!active) {
    return 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50';
  }
  switch (result) {
    case 'Pass':
      return 'border-emerald-600 bg-emerald-600 text-white';
    case 'Defect':
      return 'border-amber-500 bg-amber-500 text-white';
    case 'Fail':
      return 'border-red-600 bg-red-600 text-white';
    case 'N/A':
      return 'border-slate-500 bg-slate-600 text-white';
    default:
      return 'border-slate-400 bg-slate-200 text-slate-800';
  }
}

export const ChecksheetSectionView: React.FC<ChecksheetSectionViewProps> = ({
  section,
  site,
  geminiConfig,
  onUpdateResponse,
  onMarkRestPass,
  onNavigateSection,
  onOpenAiSettings,
}) => {
  const [filter, setFilter] = useState<FilterMode>('All');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<{ itemId: string; message: string } | null>(null);

  const sectionItems = useMemo(
    () => CHECK_ITEMS.filter((it) => it.sectionId === section.id),
    [section.id]
  );

  const sectionIndex = CHECK_SECTIONS.findIndex((s) => s.id === section.id);
  const prevSection = sectionIndex > 0 ? CHECK_SECTIONS[sectionIndex - 1] : null;
  const nextSection =
    sectionIndex >= 0 && sectionIndex < CHECK_SECTIONS.length - 1
      ? CHECK_SECTIONS[sectionIndex + 1]
      : null;

  const counts = useMemo(() => {
    let pending = 0;
    let defects = 0;
    let photos = 0;
    for (const item of sectionItems) {
      const r = site.responses[item.id];
      const res = r?.result ?? 'Pending';
      if (res === 'Pending') pending++;
      if (res === 'Defect' || res === 'Fail') defects++;
      if (item.photoReq || r?.photoDataUrl) photos++;
    }
    return { all: sectionItems.length, pending, defects, photos };
  }, [sectionItems, site.responses]);

  const filteredItems = useMemo(() => {
    return sectionItems.filter((item) => {
      const r = site.responses[item.id];
      const res = r?.result ?? 'Pending';
      if (filter === 'Pending') return res === 'Pending';
      if (filter === 'Defects') return res === 'Defect' || res === 'Fail';
      if (filter === 'Photos') return item.photoReq || Boolean(r?.photoDataUrl);
      return true;
    });
  }, [sectionItems, site.responses, filter]);

  const getResp = (itemId: string): CheckItemResponse =>
    site.responses[itemId] ?? { value: '', observation: '', result: 'Pending' };

  const handlePhotoUpload = async (
    item: CheckItemDefinition,
    file: File | undefined,
    autoInspect: boolean
  ) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      const current = getResp(item.id);
      const updated: CheckItemResponse = {
        ...current,
        photoDataUrl: compressed.dataUrl,
        photoName: compressed.fileName,
      };
      onUpdateResponse(item.id, updated);

      if (autoInspect) {
        await runAiInspect(item, updated);
      }
    } catch (err) {
      setAiError({
        itemId: item.id,
        message: err instanceof Error ? err.message : 'Failed to process photo.',
      });
    }
  };

  const runAiInspect = async (item: CheckItemDefinition, overrideResp?: CheckItemResponse) => {
    const resp = overrideResp ?? getResp(item.id);
    if (!resp.photoDataUrl) return;
    if (!geminiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }

    setAnalyzingId(item.id);
    setAiError(null);
    try {
      const inspection = await inspectChecksheetPhoto(geminiConfig, item, resp.photoDataUrl, site);
      onUpdateResponse(item.id, {
        ...resp,
        aiInspection: inspection,
      });
    } catch (err) {
      setAiError({
        itemId: item.id,
        message: err instanceof Error ? err.message : 'Gemini inspection failed.',
      });
    } finally {
      setAnalyzingId(null);
    }
  };

  const applyAiSuggestion = (item: CheckItemDefinition) => {
    const resp = getResp(item.id);
    const ai = resp.aiInspection;
    if (!ai) return;

    let nextValue = resp.value;
    if (ai.suggestedValue) {
      if (item.fieldType === 'select' && item.options) {
        const exact = item.options.find(
          (opt) => opt.toLowerCase() === ai.suggestedValue.toLowerCase()
        );
        if (exact) nextValue = exact;
      } else {
        nextValue = ai.suggestedValue;
      }
    }

    const readingPrefix = ai.extractedReadings ? `[Reading: ${ai.extractedReadings}] ` : '';
    onUpdateResponse(item.id, {
      ...resp,
      value: nextValue,
      observation: `${readingPrefix}${ai.observation}`.trim(),
      result: ai.suggestedResult,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {section.code}
            </div>
            <h2 className="text-lg font-bold text-slate-900">{section.title}</h2>
            <p className="text-xs text-slate-500">{section.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Pending', 'Defects', 'Photos'] as FilterMode[]).map((mode) => {
              const count =
                mode === 'All'
                  ? counts.all
                  : mode === 'Pending'
                  ? counts.pending
                  : mode === 'Defects'
                  ? counts.defects
                  : counts.photos;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilter(mode)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    filter === mode
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {mode} ({count})
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onMarkRestPass(section.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark Rest Pass
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3 w-14">S.No</th>
                <th className="px-3 py-3 w-64">Check Item</th>
                <th className="px-3 py-3 w-56">Recorded Value</th>
                <th className="px-3 py-3">Observation</th>
                <th className="px-3 py-3 w-48">Photo &amp; Gemini AI</th>
                <th className="px-3 py-3 w-64">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const resp = getResp(item.id);
                const isAnalyzing = analyzingId === item.id;
                const rowError = aiError?.itemId === item.id ? aiError.message : null;
                const ai = resp.aiInspection;

                return (
                  <React.Fragment key={item.id}>
                    <tr className="align-top hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono font-bold text-slate-600">{item.sNo}</td>

                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              item.mandate === 'Mandate'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.mandate}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                            {item.unitLabel}
                          </span>
                          <span className="text-[10px] text-slate-400">{item.fillWhen}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        {item.fieldType === 'select' && item.options ? (
                          <select
                            value={resp.value}
                            onChange={(e) =>
                              onUpdateResponse(item.id, { ...resp, value: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                          >
                            <option value="">Select...</option>
                            {item.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={item.fieldType === 'number' ? 'number' : 'text'}
                            value={resp.value}
                            placeholder={item.placeholder ?? 'Enter value...'}
                            onChange={(e) =>
                              onUpdateResponse(item.id, { ...resp, value: e.target.value })
                            }
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                          />
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <textarea
                          rows={2}
                          value={resp.observation}
                          placeholder="Auditor observation..."
                          onChange={(e) =>
                            onUpdateResponse(item.id, { ...resp, observation: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                        />
                      </td>

                      <td className="px-3 py-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                              <Camera className="h-3 w-3 text-emerald-700" />
                              <span>{resp.photoDataUrl ? 'Replace' : 'Upload'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  handlePhotoUpload(item, e.target.files?.[0], false);
                                  e.target.value = '';
                                }}
                              />
                            </label>

                            {item.photoReq && !resp.photoDataUrl && (
                              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                                PhotoReq
                              </span>
                            )}
                          </div>

                          {resp.photoDataUrl && (
                            <div className="flex items-center gap-2">
                              <img
                                src={resp.photoDataUrl}
                                alt={item.title}
                                className="h-10 w-10 rounded-md border border-slate-200 object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => runAiInspect(item)}
                                disabled={isAnalyzing}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {isAnalyzing ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                {isAnalyzing ? 'Scanning' : 'AI Inspect'}
                              </button>
                              <button
                                type="button"
                                title="Remove photo"
                                onClick={() =>
                                  onUpdateResponse(item.id, {
                                    ...resp,
                                    photoDataUrl: undefined,
                                    photoName: undefined,
                                    aiInspection: undefined,
                                  })
                                }
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}

                          {rowError && (
                            <div className="text-[11px] font-medium text-red-600">{rowError}</div>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {RESULT_OPTIONS.map((res) => (
                            <button
                              key={res}
                              type="button"
                              onClick={() => onUpdateResponse(item.id, { ...resp, result: res })}
                              className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${getResultBadgeClass(
                                res,
                                resp.result === res
                              )}`}
                            >
                              {res}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>

                    {ai && (
                      <tr className="bg-indigo-50/60">
                        <td colSpan={6} className="px-4 py-3">
                          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-indigo-200 bg-white p-3">
                            <div className="space-y-1 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                                  <Sparkles className="h-3 w-3" />
                                  Gemini AI Inspection ({ai.confidence}% conf.)
                                </span>
                                <span className="font-bold text-slate-900">
                                  {ai.detectedEquipment}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    ai.suggestedResult === 'Pass'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : ai.suggestedResult === 'Defect' || ai.suggestedResult === 'Fail'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  Suggested: {ai.suggestedResult}
                                  {ai.severity !== 'None' ? ` · ${ai.severity}` : ''}
                                </span>
                              </div>

                              {ai.extractedReadings && (
                                <div className="text-slate-700">
                                  <span className="font-semibold">Extracted Readings:</span>{' '}
                                  {ai.extractedReadings}
                                </div>
                              )}
                              {ai.suggestedValue && (
                                <div className="text-slate-700">
                                  <span className="font-semibold">Suggested Field Value:</span>{' '}
                                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                                    {ai.suggestedValue}
                                  </code>
                                </div>
                              )}
                              <div className="text-slate-700">
                                <span className="font-semibold">Observation:</span> {ai.observation}
                              </div>
                              {ai.recommendedCapa && (
                                <div className="flex items-start gap-1 text-amber-800">
                                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    <strong>Recommended CAPA ({ai.recommendedContractor}):</strong>{' '}
                                    {ai.recommendedCapa}
                                  </span>
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => applyAiSuggestion(item)}
                              className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                            >
                              Apply to Checksheet Row
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">
                    No checksheet items match the &ldquo;{filter}&rdquo; filter in this section.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={!prevSection}
          onClick={() => prevSection && onNavigateSection(prevSection.id)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          {prevSection ? `Previous: ${prevSection.shortTitle}` : 'First Section'}
        </button>

        <button
          type="button"
          disabled={!nextSection}
          onClick={() => nextSection && onNavigateSection(nextSection.id)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
        >
          {nextSection ? `Next: ${nextSection.shortTitle}` : 'End of Sections'}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
