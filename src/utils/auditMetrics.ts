import { CHECK_ITEMS, CHECK_SECTIONS, CONTRACTOR_TRADES } from '../data/checksheetData';
import { CapaStatus, CheckItemDefinition, DefectSeverity, SiteAudit } from '../types/audit';

export interface SiteAuditMetrics {
  totalItems: number;
  checkedCount: number;
  passCount: number;
  defectCount: number;
  failCount: number;
  naCount: number;
  pendingCount: number;
  photoCount: number;
  panoramicCount: number;
  completionPct: number;
  readinessScore: number;
}

export interface DerivedCapaItem {
  key: string;
  siteInternalId: string;
  siteId: string;
  siteName: string;
  country: string;
  cluster: string;
  item: CheckItemDefinition;
  sectionTitle: string;
  recordedValue: string;
  observation: string;
  result: 'Defect' | 'Fail';
  photoDataUrl?: string;
  severity: DefectSeverity;
  assignedContractor: string;
  targetSla: string;
  status: CapaStatus;
}

export function computeSiteMetrics(site: SiteAudit): SiteAuditMetrics {
  const totalItems = CHECK_ITEMS.length;
  let checkedCount = 0;
  let passCount = 0;
  let defectCount = 0;
  let failCount = 0;
  let naCount = 0;
  let rowPhotos = 0;

  for (const item of CHECK_ITEMS) {
    const resp = site.responses[item.id];
    if (resp?.photoDataUrl) rowPhotos += 1;
    const result = resp?.result ?? 'Pending';
    if (result !== 'Pending') {
      checkedCount += 1;
    }
    if (result === 'Pass') passCount += 1;
    else if (result === 'Defect') defectCount += 1;
    else if (result === 'Fail') failCount += 1;
    else if (result === 'N/A') naCount += 1;
  }

  const pendingCount = totalItems - checkedCount;
  const panoramicCount = Object.values(site.panoramics).filter((p) => Boolean(p.dataUrl)).length;
  const photoCount = site.photos.length + panoramicCount + rowPhotos;
  const completionPct = Math.round((checkedCount / totalItems) * 100);

  const scoredDenominator = passCount + defectCount + failCount;
  const readinessScore =
    scoredDenominator === 0
      ? 0
      : Math.max(0, Math.round(((passCount - failCount * 0.5) / scoredDenominator) * 100));

  return {
    totalItems,
    checkedCount,
    passCount,
    defectCount,
    failCount,
    naCount,
    pendingCount,
    photoCount,
    panoramicCount,
    completionPct,
    readinessScore,
  };
}

export function defaultContractorForSection(sectionId: string): string {
  switch (sectionId) {
    case 'dg-set':
      return 'DG Generator Vendor';
    case 'solar':
    case 'battery':
      return 'Solar & Battery Crew';
    case 'eb':
    case 'earthing':
    case 'smps':
    case 'power-panel':
    case 'cables':
      return 'Electrical & Earthing';
    case 'tower':
      return 'Tower Riggers';
    case 'boundary':
      return 'Civil Works Contractor';
    case 'general':
      return 'HVAC Specialist';
    default:
      return CONTRACTOR_TRADES[0];
  }
}

export function defaultSeverityForItem(item: CheckItemDefinition, result: 'Defect' | 'Fail'): DefectSeverity {
  if (result === 'Fail') return 'Critical P1';
  if (['earthing', 'tower', 'boundary', 'dg-set', 'eb'].includes(item.sectionId)) {
    return 'Critical P1';
  }
  return 'Major P2';
}

export function deriveCapaForSites(sites: SiteAudit[]): DerivedCapaItem[] {
  const sectionMap = new Map(CHECK_SECTIONS.map((s) => [s.id, s.shortTitle]));
  const list: DerivedCapaItem[] = [];

  for (const site of sites) {
    for (const item of CHECK_ITEMS) {
      const resp = site.responses[item.id];
      if (!resp || (resp.result !== 'Defect' && resp.result !== 'Fail')) continue;

      const override = site.capaOverrides[item.id] ?? {};
      const severity = override.severity ?? defaultSeverityForItem(item, resp.result);
      const assignedContractor =
        override.assignedContractor ??
        resp.aiInspection?.recommendedContractor ??
        defaultContractorForSection(item.sectionId);

      const baseDate = new Date(site.metadata.auditDate || Date.now());
      baseDate.setDate(baseDate.getDate() + (severity === 'Critical P1' ? 5 : 10));
      const targetSla = override.targetSla ?? baseDate.toISOString().slice(0, 10);

      list.push({
        key: `${site.id}::${item.id}`,
        siteInternalId: site.id,
        siteId: site.metadata.siteId || 'UNASSIGNED',
        siteName: site.metadata.siteName || 'Untitled Site',
        country: site.metadata.country || 'Other',
        cluster: site.metadata.cluster || '—',
        item,
        sectionTitle: sectionMap.get(item.sectionId) ?? item.sectionId,
        recordedValue: resp.value || '—',
        observation: resp.observation || resp.aiInspection?.observation || 'Defect flagged during site audit',
        result: resp.result,
        photoDataUrl: resp.photoDataUrl,
        severity,
        assignedContractor,
        targetSla,
        status: override.status ?? 'Open',
      });
    }
  }

  const order: Record<DefectSeverity, number> = {
    'Critical P1': 0,
    'Major P2': 1,
    'Minor P3': 2,
  };
  return list.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function getEquipmentBadgeValue(site: SiteAudit, itemId: string, fallback = '—'): string {
  const val = site.responses[itemId]?.value?.trim();
  return val || fallback;
}
