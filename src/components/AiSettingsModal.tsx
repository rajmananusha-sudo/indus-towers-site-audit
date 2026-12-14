import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, Sparkles, X } from 'lucide-react';
import { testGeminiConnection } from '../services/geminiInspector';
import { GeminiConfig } from '../types/audit';

interface AiSettingsModalProps {
  isOpen: boolean;
  config: GeminiConfig;
  onClose: () => void;
  onSave: (config: GeminiConfig) => void;
}

export const AiSettingsModal: React.FC<AiSettingsModalProps> = ({
  isOpen,
  config,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<GeminiConfig>(config);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const reply = await testGeminiConnection(draft);
      setStatusMsg(reply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Gemini AI Photo Defect &amp; Equipment Inspector
              </h2>
              <p className="text-xs text-slate-500">
                100% client-side BYOK — runs free using Google AI Studio&apos;s free tier
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-900">
            <p className="font-semibold">Zero-cost web setup:</p>
            <p className="mt-1 text-indigo-800">
              Get a free API key from Google AI Studio, paste it below, and inspect telecom equipment
              photos directly in the browser using the Interactions API (<code>store: false</code>).
            </p>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-700 underline hover:text-indigo-900"
            >
              Get free Google AI Studio API Key <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-slate-500" />
              Gemini API Key
            </label>
            <input
              type="password"
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Free-Tier Model
              </label>
              <select
                value={draft.model}
                onChange={(e) =>
                  setDraft({ ...draft, model: e.target.value as GeminiConfig['model'] })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="gemini-4-hydrogen">gemini-4-hydrogen (Balanced Default)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fastest / Low Quota)</option>
                <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Lightweight)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Key Storage in Browser
              </label>
              <select
                value={draft.storageMode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    storageMode: e.target.value as GeminiConfig['storageMode'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="session">Session only (clears when tab closes)</option>
                <option value="local">Remember in this browser (localStorage)</option>
              </select>
            </div>
          </div>

          {statusMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || !draft.apiKey.trim()}
              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              {testing ? 'Testing...' : 'Test Gemini Connection'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Save AI Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
