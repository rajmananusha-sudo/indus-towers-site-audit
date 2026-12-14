import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  FolderOpen,
  Plus,
  Presentation,
  Search,
  Wrench,
} from 'lucide-react';
import { CHECK_ITEMS, CHECK_SECTIONS, CONTRACTOR_TRADES, COUNTRIES } from '../data/checksheetData';
import {
  CapaOverride,
  CapaStatus,
  DefectSeverity,
  FleetReviewStatus,
  SiteAudit,
} from '../types/audit';
import {
  computeSiteMetrics,
  deriveCapaForSites,
  getEquipmentBadgeValue,
} from '../utils/auditMetrics';

interface OperationsCapaHubProps {
  sites: SiteAudit[];
  onInspectSite: (siteInternalId: string) => void;
  onCreateBlankSite: () => void;
  onUpdateSiteById: (siteInternalId: string, updater: (prev: SiteAudit) => SiteAudit) => void;
  onOpenSitesModal: () => void;
  onBackToChecksheet: () => void;
  onExportMasterPptx: () => void;
  onExportMasterExcel: () => void;
  onExportCapaDispatch: () => void;
}

type HubSubTab =
  | 'fleet-desk'
  | 'capa-register'
  | 'comparator'
  | 'benchmark'
  | 'risk-matrix'
  | 'submissions';

const QUICK_CHIPS: Array<{ label: string; itemId: string }> = [
  { label: 'N-E Voltage', itemId: 'item-107' },
  { label: 'Battery Type', itemId: 'item-34' },
  { label: 'VRLA Capacity', itemId: 'item-37' },
  { label: 'DG Make', itemId: 'item-85' },
  { label: 'DG Condition', itemId: 'item-90' },
  { label: 'Solar Capacity', itemId: 'item-11' },
  { label: 'Solar Shadow', itemId: 'item-15' },
  { label: 'Tower Defects', itemId: 'item-125' },
  { label: 'Fire Extinguisher', itemId: 'item-149' },
  { label: 'Cooling Type', itemId: 'item-154' },
];

const FLEET_STATUSES: FleetReviewStatus[] = [
  'Draft',
  'Submitted (Review)',
  'Under Remediation',
  'Approved for Takeover',
];

const CAPA_STATUSES: CapaStatus[] = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
const SEVERITIES: DefectSeverity[] = ['Critical P1', 'Major P2', 'Minor P3'];

export const OperationsCapaHub: React.FC<OperationsCapaHubProps> = ({
  sites,
  onInspectSite,
  onCreateBlankSite,
  onUpdateSiteById,
  onOpenSitesModal,
  onBackToChecksheet,
  onExportMasterPptx,
  onExportMasterExcel,
  onExportCapaDispatch,
}) => {
  const [subTab, setSubTab] = useState<HubSubTab>('fleet-desk');

  // Sub-tab 1 filters
  const [countryFilter, setCountryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [complianceFilter, setComplianceFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Sub-tab 2 CAPA filters
  const [capaSeverity, setCapaSeverity] = useState('All');
  const [capaCategory, setCapaCategory] = useState('All');
  const [capaStatus, setCapaStatus] = useState('All');
  const [capaCountry, setCapaCountry] = useState('All');

  // Sub-tab 3 comparator
  const [compareItemId, setCompareItemId] = useState('item-107');

  // Sub-tab 4 benchmark
  const [siteAId, setSiteAId] = useState(sites[0]?.id ?? '');
  const [siteBId, setSiteBId] = useState(sites[1]?.id ?? sites[0]?.id ?? '');
  const [onlyDiscrepancies, setOnlyDiscrepancies] = useState(false);

  const siteMetricsList = useMemo(
    () => sites.map((site) => ({ site, metrics: computeSiteMetrics(site) })),
    [sites]
  );

  const allCapas = useMemo(() => deriveCapaForSites(sites), [sites]);

  const fleetKpis = useMemo(() => {
    const count = siteMetricsList.length || 1;
    const avgReadiness = Math.round(
      siteMetricsList.reduce((acc, s) => acc + s.metrics.readinessScore, 0) / count
    );
    const totalChecked = siteMetricsList.reduce((acc, s) => acc + s.metrics.checkedCount, 0);
    const totalPossible = siteMetricsList.reduce((acc, s) => acc + s.metrics.totalItems, 0);
    const fieldCompletion = totalPossible ? Math.round((totalChecked / totalPossible) * 100) : 0;

    const p1Count = allCapas.filter((c) => c.severity === 'Critical P1' && c.status !== 'Closed').length;
    const openTotal = allCapas.filter((c) => c.status !== 'Closed').length;
    const majorCount = allCapas.filter((c) => c.severity === 'Major P2' && c.status !== 'Closed').length;
    const minorCount = allCapas.filter((c) => c.severity === 'Minor P3' && c.status !== 'Closed').length;

    return {
      auditedSites: sites.length,
      avgReadiness,
      p1Count,
      openTotal,
      majorCount,
      minorCount,
      fieldCompletion,
      totalChecked,
      totalPossible,
    };
  }, [siteMetricsList, allCapas, sites.length]);

  const filteredFleet = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return siteMetricsList.filter(({ site, metrics }) => {
      if (countryFilter !== 'All' && site.metadata.country !== countryFilter) return false;
      if (statusFilter !== 'All' && site.fleetStatus !== statusFilter) return false;
      if (complianceFilter === '85+' && metrics.readinessScore < 85) return false;
      if (complianceFilter === '<85' && metrics.readinessScore >= 85) return false;
      if (q) {
        const hay = `${site.metadata.siteId} ${site.metadata.siteName} ${site.metadata.auditor} ${site.metadata.cluster} ${site.metadata.opco}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [siteMetricsList, countryFilter, statusFilter, complianceFilter, searchQuery]);

  const filteredCapas = useMemo(() => {
    return allCapas.filter((c) => {
      if (capaSeverity !== 'All' && c.severity !== capaSeverity) return false;
      if (capaCategory !== 'All' && c.item.sectionId !== capaCategory) return false;
      if (capaStatus !== 'All' && c.status !== capaStatus) return false;
      if (capaCountry !== 'All' && c.country !== capaCountry) return false;
      return true;
    });
  }, [allCapas, capaSeverity, capaCategory, capaStatus, capaCountry]);

  const updateCapaOverride = (siteInternalId: string, itemId: string, patch: CapaOverride) => {
    onUpdateSiteById(siteInternalId, (prev) => ({
      ...prev,
      capaOverrides: {
        ...prev.capaOverrides,
        [itemId]: {
          ...(prev.capaOverrides[itemId] ?? {}),
          ...patch,
        },
      },
    }));
  };

  const siteA = sites.find((s) => s.id === siteAId) ?? sites[0];
  const siteB = sites.find((s) => s.id === siteBId) ?? sites[1] ?? sites[0];

  return (
    <div className="space-y-5">
      {/* Banner & Quick Actions */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Live Fleet Intelligence · {sites.length} Field Checksheets
            </div>
            <h2 className="mt-2 text-xl font-bold">
              Central Operations &amp; Corrective Action (CAPA) Hub
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Cross-site engineering analytics, contractor work order dispatch, defect punch register,
              and multi-site checkpoint benchmarking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportMasterPptx}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Presentation className="h-3.5 w-3.5" />
              Master Fleet PPT
            </button>
            <button
              type="button"
              onClick={onExportMasterExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-600"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Master Excel (1 Row/Site)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('capa-register')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
            >
              <Wrench className="h-3.5 w-3.5" />
              CAPA Work Orders
            </button>
            <button
              type="button"
              onClick={onOpenSitesModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-600"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Import / Sites
            </button>
            <button
              type="button"
              onClick={onBackToChecksheet}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Checksheet
            </button>
          </div>
        </div>
      </div>

      {/* 5 Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Audited Sites</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{fleetKpis.auditedSites}</div>
          <div className="text-[11px] text-slate-500">Active portfolio</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-xs">
          <div className="text-xs font-semibold text-emerald-700">Fleet Readiness</div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">{fleetKpis.avgReadiness}%</div>
          <div className="text-[11px] text-emerald-700">Compliance average</div>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 shadow-xs">
          <div className="text-xs font-semibold text-red-700">Critical Defect Backlog</div>
          <div className="mt-1 text-2xl font-bold text-red-900">{fleetKpis.p1Count}</div>
          <div className="text-[11px] text-red-700">P1 High-Risk open</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs">
          <div className="text-xs font-semibold text-amber-700">Total Open Defects</div>
          <div className="mt-1 text-2xl font-bold text-amber-900">{fleetKpis.openTotal}</div>
          <div className="text-[11px] text-amber-700">
            {fleetKpis.majorCount} Major · {fleetKpis.minorCount} Minor
          </div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 shadow-xs col-span-2 lg:col-span-1">
          <div className="text-xs font-semibold text-sky-700">Field Completion</div>
          <div className="mt-1 text-2xl font-bold text-sky-900">{fleetKpis.fieldCompletion}%</div>
          <div className="text-[11px] text-sky-700">
            {fleetKpis.totalChecked} of {fleetKpis.totalPossible} filled
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="tabs-scroll flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['fleet-desk', '1. Executive Fleet Desk & Master Table'],
            ['capa-register', `2. CAPA & Defect Remediation Register (${allCapas.length})`],
            ['comparator', '3. Multi-Site Checkpoint Comparator'],
            ['benchmark', '4. Side-by-Side Site Benchmark'],
            ['risk-matrix', '5. Category Risk Matrix'],
            ['submissions', '6. Auditor Field Submissions'],
          ] as Array<[HubSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              subTab === id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sub-tab 1: Executive Fleet Desk */}
      {subTab === 'fleet-desk' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Site ID, Name, Auditor, Cluster..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All Countries</option>
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All Takeover Statuses</option>
              {FLEET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={complianceFilter}
              onChange={(e) => setComplianceFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All Compliance Ratings</option>
              <option value="85+">85%+ (Target Met)</option>
              <option value="<85">&lt; 85% (Below Target)</option>
            </select>
            <button
              type="button"
              onClick={onCreateBlankSite}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Site
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Site Identification</th>
                  <th className="px-3 py-2.5">Field Auditor &amp; Telemetry</th>
                  <th className="px-3 py-2.5">Takeover Status</th>
                  <th className="px-3 py-2.5">Readiness</th>
                  <th className="px-3 py-2.5">Key Equipment</th>
                  <th className="px-3 py-2.5">Defects</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFleet.map(({ site, metrics }, i) => (
                  <tr key={site.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 font-mono text-slate-500">{i + 1}</td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900">
                        {site.metadata.siteId || 'New Site'} — {site.metadata.siteName || 'Untitled'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {site.metadata.country} · {site.metadata.cluster || 'No cluster'}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-800">
                        {site.metadata.auditor || 'Unassigned'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {site.metadata.auditDate} · {metrics.checkedCount}/{metrics.totalItems} checked
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={site.fleetStatus}
                        onChange={(e) =>
                          onUpdateSiteById(site.id, (prev) => ({
                            ...prev,
                            fleetStatus: e.target.value as FleetReviewStatus,
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                      >
                        {FLEET_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          metrics.readinessScore >= 85
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {metrics.readinessScore}%
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[11px] text-slate-700">
                      <div>DG: {getEquipmentBadgeValue(site, 'item-85')}</div>
                      <div>Batt: {getEquipmentBadgeValue(site, 'item-34')}</div>
                      <div>Earth: {getEquipmentBadgeValue(site, 'item-107')}</div>
                    </td>
                    <td className="px-3 py-3 font-bold text-amber-700">
                      {metrics.defectCount + metrics.failCount}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectSite(site.id)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSiteById(site.id, (prev) => ({
                              ...prev,
                              fleetStatus: 'Approved for Takeover',
                              verdict: 'Approved for Takeover',
                            }))
                          }
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setSubTab('capa-register')}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                        >
                          CAPA
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: CAPA Register */}
      {subTab === 'capa-register' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={capaSeverity}
                onChange={(e) => setCapaSeverity(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="All">All Severities</option>
                {SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={capaCategory}
                onChange={(e) => setCapaCategory(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="All">All Categories</option>
                {CHECK_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortTitle}
                  </option>
                ))}
              </select>
              <select
                value={capaStatus}
                onChange={(e) => setCapaStatus(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="All">All Statuses</option>
                {CAPA_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={capaCountry}
                onChange={(e) => setCapaCountry(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="All">All Countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onExportCapaDispatch}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Dispatch Sheet
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2.5">Pri.</th>
                  <th className="px-3 py-2.5">Site ID &amp; Region</th>
                  <th className="px-3 py-2.5">Component &amp; Item</th>
                  <th className="px-3 py-2.5">Observation &amp; Finding</th>
                  <th className="px-3 py-2.5">Photo</th>
                  <th className="px-3 py-2.5">Assigned Contractor</th>
                  <th className="px-3 py-2.5">Target SLA</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCapas.map((c) => (
                  <tr key={c.key} className="align-top hover:bg-slate-50">
                    <td className="px-3 py-3">
                      <select
                        value={c.severity}
                        onChange={(e) =>
                          updateCapaOverride(c.siteInternalId, c.item.id, {
                            severity: e.target.value as DefectSeverity,
                          })
                        }
                        className={`rounded-md border px-2 py-1 text-[11px] font-bold ${
                          c.severity === 'Critical P1'
                            ? 'border-red-300 bg-red-50 text-red-800'
                            : c.severity === 'Major P2'
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-slate-300 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {SEVERITIES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-bold text-slate-900">{c.siteId}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.country} · {c.cluster}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">
                        [{c.item.sNo}] {c.item.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {c.sectionTitle} · Val: {c.recordedValue}
                      </div>
                    </td>
                    <td className="px-3 py-3 max-w-xs text-slate-700">{c.observation}</td>
                    <td className="px-3 py-3">
                      {c.photoDataUrl ? (
                        <img
                          src={c.photoDataUrl}
                          alt={c.item.title}
                          className="h-10 w-10 rounded border border-slate-200 object-cover"
                        />
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={c.assignedContractor}
                        onChange={(e) =>
                          updateCapaOverride(c.siteInternalId, c.item.id, {
                            assignedContractor: e.target.value,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        {CONTRACTOR_TRADES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="date"
                        value={c.targetSla}
                        onChange={(e) =>
                          updateCapaOverride(c.siteInternalId, c.item.id, {
                            targetSla: e.target.value,
                          })
                        }
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          updateCapaOverride(c.siteInternalId, c.item.id, {
                            status: e.target.value as CapaStatus,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                      >
                        {CAPA_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => onInspectSite(c.siteInternalId)}
                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredCapas.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-500">
                      No CAPA defect items match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 3: Multi-Site Checkpoint Comparator */}
      {subTab === 'comparator' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.itemId}
                type="button"
                onClick={() => setCompareItemId(chip.itemId)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  compareItemId === chip.itemId
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="max-w-lg">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Select Any Checksheet Checkpoint (146 items)
            </label>
            <select
              value={compareItemId}
              onChange={(e) => setCompareItemId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {CHECK_ITEMS.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.sNo}] {it.title}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <th className="px-3 py-2.5">Site ID</th>
                  <th className="px-3 py-2.5">Site Name</th>
                  <th className="px-3 py-2.5">Country</th>
                  <th className="px-3 py-2.5">Recorded Value</th>
                  <th className="px-3 py-2.5">Result</th>
                  <th className="px-3 py-2.5">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sites.map((s) => {
                  const r = s.responses[compareItemId];
                  return (
                    <tr key={s.id}>
                      <td className="px-3 py-3 font-bold text-slate-900">
                        {s.metadata.siteId || 'Untitled'}
                      </td>
                      <td className="px-3 py-3">{s.metadata.siteName || 'Untitled'}</td>
                      <td className="px-3 py-3">{s.metadata.country}</td>
                      <td className="px-3 py-3 font-medium">{r?.value || '—'}</td>
                      <td className="px-3 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold">
                          {r?.result ?? 'Pending'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{r?.observation || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 4: Side-by-Side Benchmark */}
      {subTab === 'benchmark' && siteA && siteB && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Baseline Site (A)
              </label>
              <select
                value={siteA.id}
                onChange={(e) => setSiteAId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.metadata.siteId || 'New'} — {s.metadata.siteName || 'Untitled'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Comparison Target Site (B)
              </label>
              <select
                value={siteB.id}
                onChange={(e) => setSiteBId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.metadata.siteId || 'New'} — {s.metadata.siteName || 'Untitled'}
                  </option>
                ))}
              </select>
            </div>
            <label className="mt-5 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={onlyDiscrepancies}
                onChange={(e) => setOnlyDiscrepancies(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700"
              />
              Only Show Discrepancies &amp; Defects
            </label>
          </div>

          <div className="max-h-[480px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-slate-50">
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="px-3 py-2.5">S.No</th>
                  <th className="px-3 py-2.5">Check Item</th>
                  <th className="px-3 py-2.5">{siteA.metadata.siteId || 'Site A'}</th>
                  <th className="px-3 py-2.5">{siteB.metadata.siteId || 'Site B'}</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CHECK_ITEMS.filter((it) => {
                  const rA = siteA.responses[it.id];
                  const rB = siteB.responses[it.id];
                  const mismatch =
                    (rA?.value ?? '') !== (rB?.value ?? '') ||
                    (rA?.result ?? 'Pending') !== (rB?.result ?? 'Pending');
                  const hasDefect =
                    rA?.result === 'Defect' ||
                    rA?.result === 'Fail' ||
                    rB?.result === 'Defect' ||
                    rB?.result === 'Fail';
                  return onlyDiscrepancies ? mismatch || hasDefect : true;
                }).map((it) => {
                  const rA = siteA.responses[it.id];
                  const rB = siteB.responses[it.id];
                  const mismatch =
                    (rA?.value ?? '') !== (rB?.value ?? '') ||
                    (rA?.result ?? 'Pending') !== (rB?.result ?? 'Pending');
                  return (
                    <tr key={it.id}>
                      <td className="px-3 py-2 font-mono text-slate-500">{it.sNo}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800">{it.title}</td>
                      <td className="px-3 py-2">
                        {rA?.value || '—'} ({rA?.result ?? 'Pending'})
                      </td>
                      <td className="px-3 py-2">
                        {rB?.value || '—'} ({rB?.result ?? 'Pending'})
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            mismatch
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {mismatch ? 'Variance' : 'Matching'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 5: Category Risk Matrix */}
      {subTab === 'risk-matrix' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHECK_SECTIONS.map((sec) => {
            const secItems = CHECK_ITEMS.filter((it) => it.sectionId === sec.id);
            let pass = 0;
            let defects = 0;
            let pending = 0;
            for (const s of sites) {
              for (const it of secItems) {
                const res = s.responses[it.id]?.result ?? 'Pending';
                if (res === 'Pass') pass++;
                else if (res === 'Defect' || res === 'Fail') defects++;
                else if (res === 'Pending') pending++;
              }
            }
            const denom = pass + defects;
            const rate = denom === 0 ? 100 : Math.round((pass / denom) * 100);
            return (
              <div
                key={sec.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-emerald-700">
                      {sec.code}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{sec.title}</h4>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      defects === 0
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {defects === 0 && <CheckCircle2 className="h-3 w-3" />}
                    {defects === 0 ? 'Clean' : `${defects} Defects`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{sec.description}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span>
                    Compliance: <strong>{rate}%</strong>
                  </span>
                  <span className="text-emerald-700 font-semibold">Pass {pass}</span>
                  <span className="text-amber-700 font-semibold">Def {defects}</span>
                  <span className="text-slate-500">Pend {pending}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 6: Auditor Field Submissions */}
      {subTab === 'submissions' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Auditor Field Submissions ({sites.length})
            </h3>
            <button
              type="button"
              onClick={onCreateBlankSite}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Blank Checksheet
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <th className="px-3 py-2.5">Site ID &amp; Name</th>
                  <th className="px-3 py-2.5">Country &amp; Cluster</th>
                  <th className="px-3 py-2.5">Field Auditor</th>
                  <th className="px-3 py-2.5">Audit Date</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Readiness</th>
                  <th className="px-3 py-2.5">Defects</th>
                  <th className="px-3 py-2.5">Photos</th>
                  <th className="px-3 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {siteMetricsList.map(({ site, metrics }) => (
                  <tr key={site.id}>
                    <td className="px-3 py-3 font-bold text-slate-900">
                      {site.metadata.siteId || 'New Site'} · {site.metadata.siteName || 'Untitled'}
                    </td>
                    <td className="px-3 py-3">
                      {site.metadata.country} · {site.metadata.cluster || '—'}
                    </td>
                    <td className="px-3 py-3">{site.metadata.auditor || '—'}</td>
                    <td className="px-3 py-3">{site.metadata.auditDate}</td>
                    <td className="px-3 py-3">{site.fleetStatus}</td>
                    <td className="px-3 py-3 font-bold">{metrics.readinessScore}%</td>
                    <td className="px-3 py-3 font-bold text-amber-700">
                      {metrics.defectCount + metrics.failCount}
                    </td>
                    <td className="px-3 py-3">{metrics.photoCount}</td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => onInspectSite(site.id)}
                        className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                      >
                        Open Checksheet
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
