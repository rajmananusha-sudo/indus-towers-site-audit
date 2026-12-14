import React from 'react';
import { COUNTRIES } from '../data/checksheetData';
import { SiteMetadata } from '../types/audit';
import { SiteAuditMetrics } from '../utils/auditMetrics';

interface SiteMetadataCardProps {
  metadata: SiteMetadata;
  metrics: SiteAuditMetrics;
  onChange: (updated: SiteMetadata) => void;
}

export const SiteMetadataCard: React.FC<SiteMetadataCardProps> = ({
  metadata,
  metrics,
  onChange,
}) => {
  const updateField = <K extends keyof SiteMetadata>(key: K, value: SiteMetadata[K]) => {
    onChange({ ...metadata, [key]: value });
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 px-5 py-3 text-white">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-white/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
            Takeover Checksheet
          </span>
          <span className="text-sm font-semibold">
            {metadata.siteId || 'New Site'} — {metadata.siteName || 'Untitled Site'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="rounded-full bg-white/15 px-3 py-1">
            {metrics.checkedCount}/{metrics.totalItems} Checked
          </span>
          <span className="rounded-full bg-amber-400/20 px-3 py-1 text-amber-100">
            {metrics.defectCount + metrics.failCount} Defects
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1">{metrics.photoCount} Photos</span>
          <span className="rounded-full bg-emerald-950/40 px-3 py-1 font-bold">
            {metrics.readinessScore}% Readiness
          </span>
        </div>
      </div>

      <div className="h-1.5 w-full bg-slate-100">
        <div
          className="h-full bg-emerald-600 transition-all duration-300"
          style={{ width: `${metrics.completionPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Site ID *
          </label>
          <input
            type="text"
            value={metadata.siteId}
            onChange={(e) => updateField('siteId', e.target.value)}
            placeholder="e.g. UG-KLA-1088"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Site Name *
          </label>
          <input
            type="text"
            value={metadata.siteName}
            onChange={(e) => updateField('siteName', e.target.value)}
            placeholder="e.g. Kampala Central Tower"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Country *
          </label>
          <select
            value={metadata.country}
            onChange={(e) => updateField('country', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Audit Date *
          </label>
          <input
            type="date"
            value={metadata.auditDate}
            onChange={(e) => updateField('auditDate', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Auditor *
          </label>
          <input
            type="text"
            value={metadata.auditor}
            onChange={(e) => updateField('auditor', e.target.value)}
            placeholder="e.g. Eng. David Mugisha"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            OPCO / Tenant
          </label>
          <input
            type="text"
            value={metadata.opco}
            onChange={(e) => updateField('opco', e.target.value)}
            placeholder="e.g. Airtel Uganda"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Circle / Cluster
          </label>
          <input
            type="text"
            value={metadata.cluster}
            onChange={(e) => updateField('cluster', e.target.value)}
            placeholder="e.g. Central Kampala Cluster"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Handover Ref.
          </label>
          <input
            type="text"
            value={metadata.handoverRef}
            onChange={(e) => updateField('handoverRef', e.target.value)}
            placeholder="e.g. INDUS-AIRTEL-TO-2026-088"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
};
