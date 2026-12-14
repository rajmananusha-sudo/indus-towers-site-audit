import * as XLSX from 'xlsx';
import PptxGenJS from 'pptxgenjs';
import { CHECK_ITEMS, CHECK_SECTIONS } from '../data/checksheetData';
import { SiteAudit } from '../types/audit';
import { computeSiteMetrics, deriveCapaForSites, getEquipmentBadgeValue } from './auditMetrics';

function safeFileSlug(val: string, fallback: string): string {
  const cleaned = (val || fallback).replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

export function exportSiteExcel(site: SiteAudit): void {
  const metrics = computeSiteMetrics(site);
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['Indus Towers Africa — Passive Site Audit & Takeover Report'],
    [],
    ['Site ID', site.metadata.siteId || 'Untitled', 'Country', site.metadata.country],
    ['Site Name', site.metadata.siteName || 'Untitled', 'Cluster / Circle', site.metadata.cluster || '—'],
    ['Audit Date', site.metadata.auditDate, 'Auditor', site.metadata.auditor || '—'],
    ['OPCO / Tenant', site.metadata.opco || '—', 'Handover Ref.', site.metadata.handoverRef || '—'],
    ['Takeover Verdict', site.verdict, 'Readiness Score', `${metrics.readinessScore}%`],
    [
      'Checked Items',
      `${metrics.checkedCount} / ${metrics.totalItems}`,
      'Pass / Defects / Fail',
      `${metrics.passCount} / ${metrics.defectCount} / ${metrics.failCount}`,
    ],
    [],
    ['Site Summary Narrative', site.summaryNarrative || '—'],
    ['Urgent Punch List', site.urgentPunchList || '—'],
  ];

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 24 }, { wch: 40 }, { wch: 22 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Site Summary');

  const sectionLookup = new Map(CHECK_SECTIONS.map((s) => [s.id, s.shortTitle]));
  const checkRows = [
    ['S.No', 'Section', 'Check Item', 'Recorded Value', 'Unit/Type', 'Mandate', 'Result', 'Observation', 'AI Findings'],
    ...CHECK_ITEMS.map((item) => {
      const resp = site.responses[item.id];
      return [
        item.sNo,
        sectionLookup.get(item.sectionId) ?? item.sectionId,
        item.title,
        resp?.value ?? '',
        item.unitLabel,
        item.mandate,
        resp?.result ?? 'Pending',
        resp?.observation ?? '',
        resp?.aiInspection
          ? `${resp.aiInspection.detectedEquipment} (${resp.aiInspection.severity}, ${resp.aiInspection.confidence}%)`
          : '',
      ];
    }),
  ];
  const checkSheet = XLSX.utils.aoa_to_sheet(checkRows);
  checkSheet['!cols'] = [
    { wch: 8 },
    { wch: 20 },
    { wch: 40 },
    { wch: 28 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 42 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, checkSheet, '146-Item Checksheet');

  const signOffRows = [
    ['Role', 'Authorized Person', 'Organisation', 'Date', 'Decision', 'Remarks'],
    ...site.signOffs.map((s) => [s.role, s.name, s.organisation, s.date, s.decision, s.remarks]),
  ];
  const signSheet = XLSX.utils.aoa_to_sheet(signOffRows);
  signSheet['!cols'] = [{ wch: 20 }, { wch: 24 }, { wch: 30 }, { wch: 14 }, { wch: 22 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, signSheet, 'Sign-Off Matrix');

  const slug = safeFileSlug(site.metadata.siteId, 'New_Site');
  XLSX.writeFile(wb, `Indus_Audit_${slug}.xlsx`);
}

export function exportMasterFleetExcel(sites: SiteAudit[]): void {
  const wb = XLSX.utils.book_new();
  const rows = [
    [
      'Site ID',
      'Site Name',
      'Country',
      'Cluster',
      'OPCO',
      'Audit Date',
      'Auditor',
      'Handover Ref',
      'Takeover Verdict',
      'Fleet Status',
      'Readiness %',
      'Checked',
      'Pass',
      'Defects',
      'Fail',
      'Photos',
      'DG Make',
      'Battery Type',
      'N-E Voltage',
      'Tower Type',
    ],
    ...sites.map((site) => {
      const m = computeSiteMetrics(site);
      return [
        site.metadata.siteId || 'Untitled',
        site.metadata.siteName || 'Untitled',
        site.metadata.country,
        site.metadata.cluster,
        site.metadata.opco,
        site.metadata.auditDate,
        site.metadata.auditor,
        site.metadata.handoverRef,
        site.verdict,
        site.fleetStatus,
        m.readinessScore,
        `${m.checkedCount}/${m.totalItems}`,
        m.passCount,
        m.defectCount,
        m.failCount,
        m.photoCount,
        getEquipmentBadgeValue(site, 'item-85'),
        getEquipmentBadgeValue(site, 'item-34'),
        getEquipmentBadgeValue(site, 'item-107'),
        getEquipmentBadgeValue(site, 'item-115'),
      ];
    }),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = Array(20).fill({ wch: 18 });
  XLSX.utils.book_append_sheet(wb, sheet, 'Master Fleet (1 Row per Site)');

  const capas = deriveCapaForSites(sites);
  const capaRows = [
    [
      'Priority',
      'Site ID',
      'Site Name',
      'Country',
      'Section',
      'S.No',
      'Check Item',
      'Recorded Value',
      'Observation',
      'Assigned Contractor',
      'Target SLA',
      'Status',
    ],
    ...capas.map((c) => [
      c.severity,
      c.siteId,
      c.siteName,
      c.country,
      c.sectionTitle,
      c.item.sNo,
      c.item.title,
      c.recordedValue,
      c.observation,
      c.assignedContractor,
      c.targetSla,
      c.status,
    ]),
  ];
  const capaSheet = XLSX.utils.aoa_to_sheet(capaRows);
  capaSheet['!cols'] = Array(12).fill({ wch: 22 });
  XLSX.utils.book_append_sheet(wb, capaSheet, 'CAPA Register');

  XLSX.writeFile(wb, `Indus_Africa_Master_Fleet_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportCapaDispatchExcel(sites: SiteAudit[]): void {
  const wb = XLSX.utils.book_new();
  const capas = deriveCapaForSites(sites);
  const rows = [
    [
      'Priority',
      'Site ID',
      'Site Name',
      'Country',
      'Cluster',
      'Section',
      'S.No',
      'Check Item',
      'Finding / Observation',
      'Assigned Contractor',
      'Target SLA',
      'Remediation Status',
    ],
    ...capas.map((c) => [
      c.severity,
      c.siteId,
      c.siteName,
      c.country,
      c.cluster,
      c.sectionTitle,
      c.item.sNo,
      c.item.title,
      c.observation,
      c.assignedContractor,
      c.targetSla,
      c.status,
    ]),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = Array(12).fill({ wch: 22 });
  XLSX.utils.book_append_sheet(wb, sheet, 'CAPA Dispatch');
  XLSX.writeFile(wb, `Indus_CAPA_Work_Orders_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportSitePptx(site: SiteAudit): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  const metrics = computeSiteMetrics(site);

  // Slide 1: Cover & Executive Summary
  const slide1 = pptx.addSlide();
  slide1.background = { color: '0F172A' };
  slide1.addText('INDUS TOWERS AFRICA', {
    x: 0.6,
    y: 0.5,
    w: 8,
    h: 0.4,
    fontSize: 13,
    bold: true,
    color: '34D399',
  });
  slide1.addText(
    `${site.metadata.siteId || 'NEW SITE'} — ${site.metadata.siteName || 'Passive Site Takeover Audit'}`,
    { x: 0.6, y: 1.0, w: 12, h: 0.8, fontSize: 28, bold: true, color: 'FFFFFF' }
  );
  slide1.addText(
    `Country: ${site.metadata.country}  |  Cluster: ${site.metadata.cluster || '—'}  |  OPCO: ${site.metadata.opco || '—'}`,
    { x: 0.6, y: 1.85, w: 12, h: 0.4, fontSize: 14, color: 'CBD5E1' }
  );
  slide1.addText(
    `Auditor: ${site.metadata.auditor || '—'}  |  Audit Date: ${site.metadata.auditDate}  |  Ref: ${site.metadata.handoverRef || '—'}`,
    { x: 0.6, y: 2.3, w: 12, h: 0.4, fontSize: 13, color: '94A3B8' }
  );

  const kpis = [
    { label: 'Readiness Score', val: `${metrics.readinessScore}%`, color: '10B981' },
    { label: 'Checkpoints Done', val: `${metrics.checkedCount}/${metrics.totalItems}`, color: '38BDF8' },
    { label: 'Open Defects', val: `${metrics.defectCount + metrics.failCount}`, color: 'F59E0B' },
    { label: 'Takeover Verdict', val: site.verdict, color: 'A78BFA' },
  ];
  kpis.forEach((k, i) => {
    const x = 0.6 + i * 3.05;
    slide1.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 3.1,
      w: 2.85,
      h: 1.45,
      fill: { color: '1E293B' },
      line: { color: k.color, width: 1.5 },
    });
    slide1.addText(k.label, { x: x + 0.15, y: 3.25, w: 2.55, h: 0.35, fontSize: 11, color: '94A3B8' });
    slide1.addText(k.val, {
      x: x + 0.15,
      y: 3.7,
      w: 2.55,
      h: 0.65,
      fontSize: 18,
      bold: true,
      color: k.color,
    });
  });

  slide1.addText('Executive Summary:', {
    x: 0.6,
    y: 4.85,
    w: 12,
    h: 0.35,
    fontSize: 13,
    bold: true,
    color: '34D399',
  });
  slide1.addText(site.summaryNarrative || 'No summary narrative recorded.', {
    x: 0.6,
    y: 5.2,
    w: 12,
    h: 1.5,
    fontSize: 12,
    color: 'E2E8F0',
    valign: 'top',
  });

  // Slide 2: Section Compliance Breakdown
  const slide2 = pptx.addSlide();
  slide2.addText(`Section Compliance Summary — ${site.metadata.siteId || 'Site'}`, {
    x: 0.5,
    y: 0.35,
    w: 12,
    h: 0.5,
    fontSize: 20,
    bold: true,
    color: '0F172A',
  });

  const tableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Section', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Total', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Pass', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Defects/Fail', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Pending', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
    ],
  ];

  for (const sec of CHECK_SECTIONS) {
    const items = CHECK_ITEMS.filter((it) => it.sectionId === sec.id);
    let pass = 0;
    let def = 0;
    let pend = 0;
    for (const it of items) {
      const r = site.responses[it.id]?.result ?? 'Pending';
      if (r === 'Pass') pass++;
      else if (r === 'Defect' || r === 'Fail') def++;
      else if (r === 'Pending') pend++;
    }
    tableRows.push([
      { text: sec.shortTitle },
      { text: String(items.length) },
      { text: String(pass) },
      { text: String(def), options: { color: def > 0 ? 'B91C1C' : '0F172A', bold: def > 0 } },
      { text: String(pend) },
    ]);
  }
  slide2.addTable(tableRows, {
    x: 0.5,
    y: 1.0,
    w: 12.2,
    fontSize: 11,
    border: { pt: 0.5, color: 'CBD5E1' },
    colW: [5.0, 1.8, 1.8, 1.8, 1.8],
  });

  // Slide 3: Open Defects & CAPA Punch List
  const capas = deriveCapaForSites([site]);
  const slide3 = pptx.addSlide();
  slide3.addText(`Open Defects & Punch List (${capas.length})`, {
    x: 0.5,
    y: 0.35,
    w: 12,
    h: 0.5,
    fontSize: 20,
    bold: true,
    color: '0F172A',
  });
  if (capas.length === 0) {
    slide3.addText('No open defects or failures recorded on this site.', {
      x: 0.5,
      y: 1.5,
      w: 12,
      h: 0.6,
      fontSize: 16,
      color: '059669',
    });
  } else {
    const capaTable: PptxGenJS.TableRow[] = [
      [
        { text: 'Priority', options: { bold: true, fill: { color: '991B1B' }, color: 'FFFFFF' } },
        { text: 'Item', options: { bold: true, fill: { color: '991B1B' }, color: 'FFFFFF' } },
        { text: 'Observation', options: { bold: true, fill: { color: '991B1B' }, color: 'FFFFFF' } },
        { text: 'Contractor', options: { bold: true, fill: { color: '991B1B' }, color: 'FFFFFF' } },
        { text: 'SLA', options: { bold: true, fill: { color: '991B1B' }, color: 'FFFFFF' } },
      ],
      ...capas.slice(0, 12).map((c) => [
        { text: c.severity },
        { text: `[${c.item.sNo}] ${c.item.title}` },
        { text: c.observation },
        { text: c.assignedContractor },
        { text: c.targetSla },
      ]),
    ];
    slide3.addTable(capaTable, {
      x: 0.5,
      y: 1.0,
      w: 12.2,
      fontSize: 10,
      border: { pt: 0.5, color: 'CBD5E1' },
      colW: [1.3, 3.0, 4.3, 2.2, 1.4],
    });
  }

  const slug = safeFileSlug(site.metadata.siteId, 'New_Site');
  await pptx.writeFile({ fileName: `Indus_Audit_${slug}.pptx` });
}

export async function exportMasterFleetPptx(sites: SiteAudit[]): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';

  const slide1 = pptx.addSlide();
  slide1.background = { color: '0F172A' };
  slide1.addText('INDUS TOWERS AFRICA — FLEET TAKEOVER REPORT', {
    x: 0.6,
    y: 0.6,
    w: 12,
    h: 0.5,
    fontSize: 22,
    bold: true,
    color: '34D399',
  });
  slide1.addText(`Total Audited Sites: ${sites.length}  |  Generated: ${new Date().toISOString().slice(0, 10)}`, {
    x: 0.6,
    y: 1.2,
    w: 12,
    h: 0.4,
    fontSize: 14,
    color: 'CBD5E1',
  });

  const rows: PptxGenJS.TableRow[] = [
    [
      { text: 'Site ID', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Site Name', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Country', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Readiness', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Defects', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
      { text: 'Verdict', options: { bold: true, fill: { color: '065F46' }, color: 'FFFFFF' } },
    ],
    ...sites.slice(0, 14).map((s) => {
      const m = computeSiteMetrics(s);
      return [
        { text: s.metadata.siteId || 'Untitled' },
        { text: s.metadata.siteName || 'Untitled' },
        { text: s.metadata.country },
        { text: `${m.readinessScore}%` },
        { text: String(m.defectCount + m.failCount) },
        { text: s.verdict },
      ];
    }),
  ];
  slide1.addTable(rows, {
    x: 0.6,
    y: 1.9,
    w: 12.1,
    fontSize: 11,
    border: { pt: 0.5, color: '334155' },
    fill: { color: '1E293B' },
    color: 'F8FAFC',
    colW: [1.7, 3.2, 1.5, 1.4, 1.3, 3.0],
  });

  await pptx.writeFile({
    fileName: `Indus_Africa_Master_Fleet_${new Date().toISOString().slice(0, 10)}.pptx`,
  });
}

export function exportSitesJson(sites: SiteAudit[], fileName?: string): void {
  const blob = new Blob([JSON.stringify(sites, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName ?? `Indus_Audit_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
