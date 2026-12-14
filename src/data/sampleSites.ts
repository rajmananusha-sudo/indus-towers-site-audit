import { DEFAULT_SIGN_OFF_ROLES, PANORAMIC_VIEW_TEMPLATES } from './checksheetData';
import {
  CheckItemResponse,
  PanoramicViewCapture,
  SiteAudit,
  SiteMetadata,
} from '../types/audit';

export function createEmptyPanoramics(): Record<string, PanoramicViewCapture> {
  const map: Record<string, PanoramicViewCapture> = {};
  for (const tpl of PANORAMIC_VIEW_TEMPLATES) {
    map[tpl.viewId] = {
      viewId: tpl.viewId,
      title: tpl.title,
    };
  }
  return map;
}

export function createBlankSite(partialMeta?: Partial<SiteMetadata>): SiteAudit {
  const today = new Date().toISOString().slice(0, 10);
  const id = `site-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    metadata: {
      siteId: partialMeta?.siteId ?? '',
      siteName: partialMeta?.siteName ?? '',
      country: partialMeta?.country ?? 'Uganda',
      auditDate: partialMeta?.auditDate ?? today,
      auditor: partialMeta?.auditor ?? '',
      auditorEmail: partialMeta?.auditorEmail ?? '',
      opco: partialMeta?.opco ?? '',
      cluster: partialMeta?.cluster ?? '',
      handoverRef: partialMeta?.handoverRef ?? '',
    },
    responses: {},
    photos: [],
    panoramics: createEmptyPanoramics(),
    verdict: 'Pending Completion',
    fleetStatus: 'Draft',
    summaryNarrative: '',
    urgentPunchList: '',
    signOffs: DEFAULT_SIGN_OFF_ROLES.map((r) => ({ ...r })),
    capaOverrides: {},
    updatedAt: new Date().toISOString(),
  };
}

function buildResponses(
  entries: Array<[string, Partial<CheckItemResponse>]>
): Record<string, CheckItemResponse> {
  const out: Record<string, CheckItemResponse> = {};
  for (const [itemId, resp] of entries) {
    out[itemId] = {
      value: resp.value ?? '',
      observation: resp.observation ?? '',
      result: resp.result ?? 'Pending',
      photoDataUrl: resp.photoDataUrl,
      photoName: resp.photoName,
    };
  }
  return out;
}

export function createSampleSites(): SiteAudit[] {
  const uganda: SiteAudit = {
    id: 'sample-ug-kla-1088',
    metadata: {
      siteId: 'UG-KLA-1088',
      siteName: 'Kampala Central Tower',
      country: 'Uganda',
      auditDate: '2026-10-14',
      auditor: 'Eng. David Mugisha',
      auditorEmail: 'd.mugisha@indus.africa',
      opco: 'Airtel Uganda',
      cluster: 'Central Uganda / Kampala Cluster',
      handoverRef: 'INDUS-AIRTEL-TO-2026-088',
    },
    responses: buildResponses([
      ['item-1', { value: 'Ground Based Tower (GBT)', result: 'Pass', observation: '40m 4-leg GBT verified' }],
      ['item-2', { value: 'Uganda', result: 'Pass' }],
      ['item-3', { value: 'UG-KLA-1088', result: 'Pass' }],
      ['item-3a', { value: 'Kampala Central Tower', result: 'Pass' }],
      ['item-4', { value: '24/7 Motorized Road Access', result: 'Pass', observation: 'Tarmac feeder up to main gate' }],
      ['item-5', { value: 'Yes', result: 'Pass' }],
      ['item-6', { value: 'Elevated above road', result: 'Pass', observation: 'No waterlogging risk' }],
      ['item-7', { value: '2', result: 'Pass' }],
      ['item-8', { value: 'Airtel Uganda, MTN Uganda', result: 'Pass' }],
      ['item-9', { value: 'No', result: 'Pass' }],
      ['item-10', { value: 'Yes', result: 'Pass' }],
      ['item-11', { value: '4.8', result: 'Pass' }],
      ['item-12', { value: 'Jinko Solar 400W Mono', result: 'Pass' }],
      ['item-13', { value: '12', result: 'Pass' }],
      ['item-14', { value: '0.4', result: 'Pass' }],
      ['item-15', { value: 'No Shadow (Clear exposure)', result: 'Pass' }],
      ['item-16', { value: 'UMEME 3-Phase Grid + Dedicated Plinth Meter', result: 'Pass' }],
      ['item-17', { value: 'EB Available & Working', result: 'Pass', observation: 'Voltage steady 412V L-L' }],
      ['item-18', { value: 'Direct Discom / Utility Connection', result: 'Pass' }],
      ['item-19', { value: '3 Phase (Three Phase)', result: 'Pass' }],
      ['item-20', { value: 'Inside site boundary / on plinth', result: 'Pass' }],
      ['item-21', { value: 'LT (Low Tension)', result: 'Pass' }],
      ['item-22', { value: '25', result: 'Pass' }],
      ['item-26', { value: '18.4 kW MD', result: 'Pass' }],
      ['item-27', { value: 'No', result: 'Pass' }],
      ['item-28', { value: 'MCCB Available & Functioning', result: 'Pass' }],
      ['item-29', { value: '100A', result: 'Pass' }],
      ['item-31', { value: 'Good (Green flag indication)', result: 'Pass' }],
      ['item-33', { value: 'Yes', result: 'Pass' }],
      ['item-34', { value: 'VRLA', result: 'Pass' }],
      ['item-35', { value: '2', result: 'Pass' }],
      ['item-36', { value: 'Amaron / Amara Raja', result: 'Pass' }],
      ['item-37', { value: '600 Ah', result: 'Pass' }],
      ['item-38', { value: 'Lead-Acid AGM', result: 'Pass' }],
      ['item-39', { value: 'Yes - In service', result: 'Pass' }],
      ['item-41', { value: 'Good (Clean, normal float)', result: 'Pass', observation: 'Float voltage 54.1V DC' }],
      ['item-42', { value: 'Good with lock', result: 'Pass' }],
      ['item-52', { value: '1', result: 'Pass' }],
      ['item-54', { value: 'Yes', result: 'Pass' }],
      ['item-55', { value: 'Delta', result: 'Pass' }],
      ['item-57', { value: '300A', result: 'Pass' }],
      ['item-58', { value: '6', result: 'Pass' }],
      ['item-59', { value: '6', result: 'Pass' }],
      ['item-60', { value: '50A', result: 'Pass' }],
      ['item-61', { value: '94', result: 'Pass' }],
      ['item-62', { value: 'Good (All indicators green)', result: 'Pass' }],
      ['item-65', { value: 'Yes', result: 'Pass' }],
      ['item-66', { value: 'IPMS (Integrated Power Mgmt)', result: 'Pass' }],
      ['item-67', { value: 'Schneider', result: 'Pass' }],
      ['item-68', { value: '30', result: 'Pass' }],
      ['item-72', { value: 'Good (Clean, proper glanding)', result: 'Pass' }],
      ['item-82', { value: 'Yes', result: 'Pass' }],
      ['item-84', { value: '1', result: 'Pass' }],
      ['item-85', { value: 'Kirloskar', result: 'Pass' }],
      ['item-86', { value: 'Diesel', result: 'Pass' }],
      ['item-87', { value: '25 kVA', result: 'Pass' }],
      ['item-89', { value: 'Yes', result: 'Pass' }],
      [
        'item-90',
        {
          value: 'Needs servicing / filters overdue',
          result: 'Defect',
          observation: 'Fuel filter replacement due in 50 operating hours; minor soot near exhaust clamp.',
        },
      ],
      ['item-95', { value: 'Brick / Masonry Wall', result: 'Pass' }],
      ['item-100', { value: 'Good & intact (Height >= 2m)', result: 'Pass' }],
      [
        'item-101',
        {
          value: 'Rusty / hard to open',
          result: 'Defect',
          observation: 'Main gate padlock corroded and lower hinge requires lubrication/re-welding.',
        },
      ],
      ['item-102', { value: 'Sound & stable', result: 'Pass' }],
      ['item-105', { value: '6', result: 'Pass' }],
      ['item-106', { value: 'All earth pits visible with test chamber', result: 'Pass' }],
      ['item-107', { value: '< 2.0 V (Excellent / Safe)', result: 'Pass', observation: 'Measured N-E = 0.8V' }],
      ['item-108', { value: 'Yes - Lightning Arrestor installed & finial intact', result: 'Pass' }],
      ['item-109', { value: 'Yes (Full ring connectivity)', result: 'Pass' }],
      ['item-110', { value: 'Yes (Gate, fence, ladder, cable tray bonded)', result: 'Pass' }],
      ['item-111', { value: '25x5 mm GI Strip', result: 'Pass' }],
      ['item-112', { value: 'Both EGB & IGB connected with copper busbar', result: 'Pass' }],
      ['item-115', { value: '4-Leg Ground Based Tower (GBT)', result: 'Pass' }],
      ['item-116', { value: 'Good (Level, clean, grouting intact)', result: 'Pass' }],
      ['item-117', { value: 'Tight, greased / bituminised, lock nuts present', result: 'Pass' }],
      ['item-118', { value: 'Sound civil pedestal (No cracks)', result: 'Pass' }],
      ['item-121', { value: 'Good with fall arrestor safety wire', result: 'Pass' }],
      ['item-122', { value: '40m', result: 'Pass' }],
      ['item-123', { value: 'Hot-dip galvanised intact (No rust)', result: 'Pass' }],
      ['item-124', { value: 'No defects observed', result: 'Pass' }],
      ['item-125', { value: 'Free from defects (Pass for takeover)', result: 'Pass' }],
      ['item-149', { value: 'Charged (Needle in Green Zone) & Valid Tag', result: 'Pass' }],
      ['item-151', { value: 'Outdoor concrete plinth', result: 'Pass' }],
      ['item-152', { value: 'Sound & level (No cracks)', result: 'Pass' }],
      ['item-154', { value: 'None (Outdoor IP55 Cabinets)', result: 'Pass' }],
      ['item-159', { value: 'Yes - Communicating with Indus NOC', result: 'Pass' }],
      ['item-161', { value: 'On-Air Active (Live Traffic)', result: 'Pass' }],
    ]),
    photos: [],
    panoramics: createEmptyPanoramics(),
    verdict: 'Approved for Takeover',
    fleetStatus: 'Approved for Takeover',
    summaryNarrative:
      'Kampala Central Tower is structurally sound with healthy 3-phase UMEME grid power, 4.8 kW Solar PV array, 600Ah VRLA bank, and <2V earthing. Minor punch-list items logged for DG filter servicing and main gate padlock/hinge.',
    urgentPunchList:
      '1. Schedule 25 kVA Kirloskar DG preventive maintenance (fuel & oil filter kit).\n2. Replace corroded main gate padlock and grease hinge.',
    signOffs: [
      {
        role: 'Airtel handover',
        name: 'Emmanuel Otim',
        organisation: 'Airtel Africa (Uganda Operations)',
        date: '2026-10-14',
        decision: 'Accepted',
        remarks: 'Site handed over in operational condition.',
      },
      {
        role: 'Indus auditor',
        name: 'David Mugisha',
        organisation: 'Indus Towers Africa Ltd',
        date: '2026-10-14',
        decision: 'Accepted',
        remarks: 'Approved with 2 minor P1/P2 maintenance punch items.',
      },
      {
        role: 'Indus circle QA',
        name: 'Sarah Nakato',
        organisation: 'Indus Towers QA Cluster Office',
        date: '2026-10-14',
        decision: 'Accepted',
        remarks: 'Earthing and structural compliance verified.',
      },
      {
        role: 'Landlord / access',
        name: 'John K. Baguma',
        organisation: 'Property Owner / Site Access Authority',
        date: '2026-10-14',
        decision: 'Accepted',
        remarks: '24/7 access protocol acknowledged.',
      },
    ],
    capaOverrides: {
      'item-90': {
        severity: 'Critical P1',
        assignedContractor: 'DG Generator Vendor',
        targetSla: '2026-10-19',
        status: 'Assigned',
      },
      'item-101': {
        severity: 'Major P2',
        assignedContractor: 'Civil Works Contractor',
        targetSla: '2026-10-21',
        status: 'Open',
      },
    },
    updatedAt: '2026-10-14T10:30:00.000Z',
  };

  const nigeria: SiteAudit = {
    id: 'sample-ng-los-2401',
    metadata: {
      siteId: 'NG-LOS-2401',
      siteName: 'Victoria Island Rooftop Hub',
      country: 'Nigeria',
      auditDate: '2026-10-12',
      auditor: 'Eng. Babatunde Adeleke',
      auditorEmail: 'b.adeleke@indus.africa',
      opco: 'Airtel Nigeria',
      cluster: 'Lagos Island Cluster',
      handoverRef: 'INDUS-AIRTEL-NG-2026-401',
    },
    responses: buildResponses([
      ['item-1', { value: 'Rooftop Tower (RTT)', result: 'Pass' }],
      ['item-2', { value: 'Nigeria', result: 'Pass' }],
      ['item-3', { value: 'NG-LOS-2401', result: 'Pass' }],
      ['item-3a', { value: 'Victoria Island Rooftop Hub', result: 'Pass' }],
      ['item-4', { value: 'Restricted Time Road Access', result: 'Pass', observation: 'Building security clearance 06:00-22:00' }],
      ['item-10', { value: 'No', result: 'N/A' }],
      ['item-17', { value: 'EB Available & Working', result: 'Pass' }],
      ['item-31', { value: 'Faulty / Tripped (Red flag)', result: 'Defect', observation: 'AC SPD module showing red indicator flag; replacement required.' }],
      ['item-33', { value: 'Yes', result: 'Pass' }],
      ['item-34', { value: 'Li-Ion', result: 'Pass' }],
      ['item-43', { value: '4', result: 'Pass' }],
      ['item-44', { value: 'Huawei', result: 'Pass' }],
      ['item-45', { value: '100 Ah', result: 'Pass' }],
      ['item-49', { value: 'Normal (Run LED green)', result: 'Pass' }],
      ['item-54', { value: 'Yes', result: 'Pass' }],
      ['item-55', { value: 'Huawei', result: 'Pass' }],
      ['item-62', { value: 'Good (All indicators green)', result: 'Pass' }],
      ['item-82', { value: 'Yes', result: 'Pass' }],
      ['item-85', { value: 'Perkins', result: 'Pass' }],
      ['item-87', { value: '30 kVA', result: 'Pass' }],
      ['item-90', { value: 'Running Good (Normal exhaust & oil)', result: 'Pass' }],
      ['item-95', { value: 'Safety Handrail (Rooftop)', result: 'Pass' }],
      [
        'item-97',
        {
          value: 'Damaged parapet / cracked edge',
          result: 'Defect',
          observation: 'West rooftop parapet handrail anchor loose; safety hazard near RTT leg B.',
        },
      ],
      ['item-105', { value: '4', result: 'Pass' }],
      ['item-107', { value: '2.0 V - 5.0 V (Acceptable)', result: 'Pass', observation: 'N-E measured at 3.2V' }],
      ['item-115', { value: 'Rooftop Tower (RTT)', result: 'Pass' }],
      ['item-123', { value: 'Minor surface rust / white rust', result: 'Pass' }],
      ['item-125', { value: 'Minor defects (Punch-list items)', result: 'Pass' }],
      ['item-149', { value: 'Charged (Needle in Green Zone) & Valid Tag', result: 'Pass' }],
      ['item-161', { value: 'On-Air Active (Live Traffic)', result: 'Pass' }],
    ]),
    photos: [],
    panoramics: createEmptyPanoramics(),
    verdict: 'Conditional Acceptance',
    fleetStatus: 'Under Remediation',
    summaryNarrative:
      'Victoria Island Rooftop Hub operates cleanly on Perkins 30 kVA DG + Huawei Li-Ion backup, but conditional acceptance applies until the tripped SPD and loose west rooftop handrail anchor are rectified.',
    urgentPunchList:
      '1. Re-anchor west rooftop safety handrail (Critical P1 safety item).\n2. Replace tripped Type-2 AC Surge Protection Device.',
    signOffs: DEFAULT_SIGN_OFF_ROLES.map((r) =>
      r.role === 'Indus auditor'
        ? {
            ...r,
            name: 'Babatunde Adeleke',
            organisation: 'Indus Towers Nigeria',
            date: '2026-10-12',
            decision: 'Conditional Acceptance',
            remarks: 'Pending rooftop handrail & SPD replacement.',
          }
        : { ...r }
    ),
    capaOverrides: {
      'item-97': {
        severity: 'Critical P1',
        assignedContractor: 'Civil Works Contractor',
        targetSla: '2026-10-16',
        status: 'In Progress',
      },
      'item-31': {
        severity: 'Critical P1',
        assignedContractor: 'Electrical & Earthing',
        targetSla: '2026-10-17',
        status: 'Assigned',
      },
    },
    updatedAt: '2026-10-12T15:10:00.000Z',
  };

  const zambia: SiteAudit = {
    id: 'sample-zm-lus-0892',
    metadata: {
      siteId: 'ZM-LUS-0892',
      siteName: 'Lusaka Heavy Industrial Monopole',
      country: 'Zambia',
      auditDate: '2026-10-11',
      auditor: 'Eng. Chileshe Mulenga',
      auditorEmail: 'c.mulenga@indus.africa',
      opco: 'Airtel Zambia',
      cluster: 'Lusaka Industrial Zone',
      handoverRef: 'INDUS-AIRTEL-ZM-2026-092',
    },
    responses: buildResponses([
      ['item-1', { value: 'Monopole', result: 'Pass' }],
      ['item-2', { value: 'Zambia', result: 'Pass' }],
      ['item-3', { value: 'ZM-LUS-0892', result: 'Pass' }],
      ['item-3a', { value: 'Lusaka Heavy Industrial Monopole', result: 'Pass' }],
      ['item-4', { value: '24/7 Motorized Road Access', result: 'Pass' }],
      ['item-5', { value: 'Yes', result: 'Pass' }],
      ['item-10', { value: 'Yes', result: 'Pass' }],
      ['item-11', { value: '6.4', result: 'Pass' }],
      ['item-15', { value: 'No Shadow (Clear exposure)', result: 'Pass' }],
      ['item-17', { value: 'EB Available & Working', result: 'Pass' }],
      ['item-31', { value: 'Good (Green flag indication)', result: 'Pass' }],
      ['item-33', { value: 'Yes', result: 'Pass' }],
      ['item-34', { value: 'Li-Ion', result: 'Pass' }],
      ['item-44', { value: 'ZTE', result: 'Pass' }],
      ['item-49', { value: 'Normal (Run LED green)', result: 'Pass' }],
      ['item-54', { value: 'Yes', result: 'Pass' }],
      ['item-55', { value: 'Eltek Valere', result: 'Pass' }],
      ['item-62', { value: 'Good (All indicators green)', result: 'Pass' }],
      ['item-82', { value: 'Yes', result: 'Pass' }],
      ['item-85', { value: 'Cummins', result: 'Pass' }],
      ['item-87', { value: '20 kVA', result: 'Pass' }],
      ['item-90', { value: 'Running Good (Normal exhaust & oil)', result: 'Pass' }],
      ['item-101', { value: 'Good with Indus padlock', result: 'Pass' }],
      ['item-105', { value: '6', result: 'Pass' }],
      ['item-107', { value: '< 2.0 V (Excellent / Safe)', result: 'Pass' }],
      ['item-115', { value: 'Monopole', result: 'Pass' }],
      ['item-123', { value: 'Hot-dip galvanised intact (No rust)', result: 'Pass' }],
      ['item-125', { value: 'Free from defects (Pass for takeover)', result: 'Pass' }],
      ['item-149', { value: 'Charged (Needle in Green Zone) & Valid Tag', result: 'Pass' }],
      ['item-161', { value: 'On-Air Active (Live Traffic)', result: 'Pass' }],
    ]),
    photos: [],
    panoramics: createEmptyPanoramics(),
    verdict: 'Approved for Takeover',
    fleetStatus: 'Approved for Takeover',
    summaryNarrative:
      'Lusaka Heavy Industrial Monopole passes all structural, power, earthing, and safety checks with zero open defects.',
    urgentPunchList: 'None. Ready for immediate commercial takeover.',
    signOffs: DEFAULT_SIGN_OFF_ROLES.map((r) => ({
      ...r,
      name: r.role === 'Indus auditor' ? 'Chileshe Mulenga' : 'Verified Signatory',
      organisation: 'Indus / Airtel Zambia',
      date: '2026-10-11',
      decision: 'Accepted',
    })),
    capaOverrides: {},
    updatedAt: '2026-10-11T12:00:00.000Z',
  };

  return [uganda, nigeria, zambia];
}
