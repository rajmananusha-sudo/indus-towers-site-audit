import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PANORAMIC_VIEW_TEMPLATES } from '../data/checksheetData';
import { inspectSitePhoto } from '../services/geminiInspector';
import {
  GeminiConfig,
  PanoramicViewCapture,
  PhotoCategory,
  SiteAudit,
  SitePhoto,
} from '../types/audit';
import { compressImageFile, getBrowserGps } from '../utils/imageUtils';

interface SitePhotosViewProps {
  site: SiteAudit;
  geminiConfig: GeminiConfig;
  onUpdatePhotos: (photos: SitePhoto[]) => void;
  onUpdatePanoramic: (viewId: string, capture: PanoramicViewCapture) => void;
  onOpenAiSettings: () => void;
}

export const SitePhotosView: React.FC<SitePhotosViewProps> = ({
  site,
  geminiConfig,
  onUpdatePhotos,
  onUpdatePanoramic,
  onOpenAiSettings,
}) => {
  const [analyzingKey, setAnalyzingKey] = useState<string | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generalPhotos = site.photos.filter((p) => p.category === 'General');
  const defectPhotos = site.photos.filter((p) => p.category === 'Defect');
  const capturedPanoramics = PANORAMIC_VIEW_TEMPLATES.filter(
    (tpl) => Boolean(site.panoramics[tpl.viewId]?.dataUrl)
  ).length;

  const handleUploadCategoryPhotos = async (category: PhotoCategory, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    const gps = await getBrowserGps();
    const added: SitePhoto[] = [];
    for (const file of Array.from(files)) {
      const compressed = await compressImageFile(file);
      added.push({
        id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        caption: file.name.replace(/\.[^.]+$/, ''),
        dataUrl: compressed.dataUrl,
        fileName: compressed.fileName,
        capturedAt: new Date().toISOString(),
        gpsCoords: gps,
      });
    }
    onUpdatePhotos([...site.photos, ...added]);
  };

  const handleUploadPanoramic = async (viewId: string, title: string, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    const [compressed, gps] = await Promise.all([compressImageFile(file), getBrowserGps()]);
    onUpdatePanoramic(viewId, {
      viewId,
      title,
      dataUrl: compressed.dataUrl,
      fileName: compressed.fileName,
      capturedAt: new Date().toISOString(),
      gpsCoords: gps,
    });
  };

  const analyzePhoto = async (photo: SitePhoto) => {
    if (!geminiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    setAnalyzingKey(photo.id);
    setErrorMsg(null);
    try {
      const triage = await inspectSitePhoto(
        geminiConfig,
        photo.dataUrl,
        `${photo.category} Site Photo (${photo.caption})`,
        site
      );
      onUpdatePhotos(
        site.photos.map((p) => (p.id === photo.id ? { ...p, aiInspection: triage } : p))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gemini photo triage failed.');
    } finally {
      setAnalyzingKey(null);
    }
  };

  const analyzePanoramic = async (capture: PanoramicViewCapture) => {
    if (!capture.dataUrl) return;
    if (!geminiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    setAnalyzingKey(capture.viewId);
    setErrorMsg(null);
    try {
      const triage = await inspectSitePhoto(
        geminiConfig,
        capture.dataUrl,
        `Mandatory Panoramic View: ${capture.title}`,
        site
      );
      onUpdatePanoramic(capture.viewId, { ...capture, aiInspection: triage });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gemini panoramic analysis failed.');
    } finally {
      setAnalyzingKey(null);
    }
  };

  const runBatchScan = async () => {
    if (!geminiConfig.apiKey.trim()) {
      onOpenAiSettings();
      return;
    }
    setBatchRunning(true);
    setErrorMsg(null);
    try {
      const updatedPhotos = [...site.photos];
      for (let i = 0; i < updatedPhotos.length; i++) {
        if (!updatedPhotos[i].aiInspection) {
          const triage = await inspectSitePhoto(
            geminiConfig,
            updatedPhotos[i].dataUrl,
            `${updatedPhotos[i].category} Site Photo (${updatedPhotos[i].caption})`,
            site
          );
          updatedPhotos[i] = { ...updatedPhotos[i], aiInspection: triage };
          onUpdatePhotos([...updatedPhotos]);
        }
      }

      for (const tpl of PANORAMIC_VIEW_TEMPLATES) {
        const cap = site.panoramics[tpl.viewId];
        if (cap?.dataUrl && !cap.aiInspection) {
          const triage = await inspectSitePhoto(
            geminiConfig,
            cap.dataUrl,
            `Mandatory Panoramic View: ${cap.title}`,
            site
          );
          onUpdatePanoramic(tpl.viewId, { ...cap, aiInspection: triage });
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Batch AI scan failed.');
    } finally {
      setBatchRunning(false);
    }
  };

  const renderPhotoCard = (photo: SitePhoto) => {
    const busy = analyzingKey === photo.id;
    const ai = photo.aiInspection;
    return (
      <div
        key={photo.id}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="relative h-44 bg-slate-100">
          <img
            src={photo.dataUrl}
            alt={photo.caption}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={() => onUpdatePhotos(site.photos.filter((p) => p.id !== photo.id))}
            className="absolute right-2 top-2 rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-red-600"
            title="Delete photo"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {photo.gpsCoords && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-white">
              <MapPin className="h-3 w-3 text-emerald-400" />
              {photo.gpsCoords}
            </span>
          )}
        </div>

        <div className="space-y-2 p-3">
          <input
            type="text"
            value={photo.caption}
            onChange={(e) =>
              onUpdatePhotos(
                site.photos.map((p) =>
                  p.id === photo.id ? { ...p, caption: e.target.value } : p
                )
              )
            }
            className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
          />

          <button
            type="button"
            onClick={() => analyzePhoto(photo)}
            disabled={busy || batchRunning}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {busy ? 'Analyzing with Gemini...' : ai ? 'Re-Analyze with Gemini' : 'Analyze with Gemini AI'}
          </button>

          {ai && (
            <div className="space-y-1 rounded-lg border border-indigo-100 bg-indigo-50/70 p-2.5 text-[11px] text-slate-800">
              <div className="flex items-center justify-between gap-2 font-bold text-indigo-900">
                <span>{ai.detectedAsset}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    ai.defectsFound
                      ? 'bg-red-100 text-red-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {ai.defectsFound ? ai.severity : 'Compliant'}
                </span>
              </div>
              <div className="text-slate-600">
                Category: <strong>{ai.matchedCategory}</strong> · {ai.confidence}% conf.
              </div>
              {ai.extractedText && (
                <div className="text-slate-700">
                  <strong>OCR/Text:</strong> {ai.extractedText}
                </div>
              )}
              <div>{ai.summaryObservation}</div>
              {ai.recommendedActions.length > 0 && (
                <ul className="list-disc pl-4 text-amber-900">
                  {ai.recommendedActions.map((act, idx) => (
                    <li key={idx}>{act}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Site Photographic Evidence &amp; Gemini AI Triage
          </h2>
          <p className="text-xs text-slate-500">
            Photos are compressed client-side, geotagged via browser GPS, and inspected on demand by
            Gemini Vision.
          </p>
        </div>

        <button
          type="button"
          onClick={runBatchScan}
          disabled={batchRunning}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          {batchRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {batchRunning ? 'Scanning Photos...' : 'Batch Scan Unanalyzed Photos'}
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* General & Defect Photos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              General Site Photos ({generalPhotos.length})
            </h3>
            <div className="flex gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                <Camera className="h-3.5 w-3.5" />
                Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadCategoryPhotos('General', e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <ImagePlus className="h-3.5 w-3.5" />
                Gallery
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleUploadCategoryPhotos('General', e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {generalPhotos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-slate-500">
              No general site photos uploaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {generalPhotos.map(renderPhotoCard)}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Defect Photos ({defectPhotos.length})
            </h3>
            <div className="flex gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700">
                <Camera className="h-3.5 w-3.5" />
                Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    handleUploadCategoryPhotos('Defect', e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <ImagePlus className="h-3.5 w-3.5" />
                Gallery
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleUploadCategoryPhotos('Defect', e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {defectPhotos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-slate-500">
              No defect evidence photos uploaded yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {defectPhotos.map(renderPhotoCard)}
            </div>
          )}
        </div>
      </div>

      {/* 10 Mandatory Panoramic Views */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              10 Mandatory &amp; Recommended Site Panoramic Views
            </h3>
            <p className="text-xs text-slate-500">
              Capture standardized handover angles across passive infrastructure zones.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            {capturedPanoramics} / 10 Views Captured
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PANORAMIC_VIEW_TEMPLATES.map((tpl, idx) => {
            const cap = site.panoramics[tpl.viewId] ?? {
              viewId: tpl.viewId,
              title: tpl.title,
            };
            const busy = analyzingKey === tpl.viewId;
            return (
              <div
                key={tpl.viewId}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-1">
                    <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                      #{idx + 1}
                    </span>
                    {cap.dataUrl && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-slate-800">{tpl.title}</div>
                </div>

                <div className="mt-3 space-y-2">
                  {cap.dataUrl ? (
                    <>
                      <img
                        src={cap.dataUrl}
                        alt={tpl.title}
                        className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => analyzePanoramic(cap)}
                          disabled={busy || batchRunning}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3" />
                          )}
                          {busy ? 'AI...' : 'AI Scan'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePanoramic(tpl.viewId, { viewId: tpl.viewId, title: tpl.title })
                          }
                          className="rounded-lg border border-slate-300 bg-white p-1 text-slate-500 hover:text-red-600"
                          title="Clear view"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {cap.aiInspection && (
                        <div className="rounded-lg border border-indigo-200 bg-white p-2 text-[10px] text-slate-700">
                          <div className="font-bold text-indigo-800">
                            {cap.aiInspection.detectedAsset}
                          </div>
                          <div>{cap.aiInspection.summaryObservation}</div>
                        </div>
                      )}
                    </>
                  ) : (
                    <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 bg-white text-slate-500 hover:border-emerald-500 hover:text-emerald-700">
                      <Camera className="h-5 w-5" />
                      <span className="text-[11px] font-semibold">Upload View</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleUploadPanoramic(tpl.viewId, tpl.title, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
