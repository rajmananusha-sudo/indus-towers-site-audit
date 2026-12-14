export type CheckResult = 'Pending' | 'Pass' | 'Defect' | 'Fail' | 'N/A';

export type DefectSeverity = 'Critical P1' | 'Major P2' | 'Minor P3';

export type CapaStatus = 'Open' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed';

export type TakeoverVerdict =
  | 'Pending Completion'
  | 'Approved for Takeover'
  | 'Conditional Acceptance'
  | 'Rejected / Re-Audit';

export type FleetReviewStatus =
  | 'Draft'
  | 'Submitted (Review)'
  | 'Under Remediation'
  | 'Approved for Takeover';

export type SignOffDecision =
  | 'Pending'
  | 'Accepted'
  | 'Conditional Acceptance'
  | 'Rejected';

export type InputFieldType = 'select' | 'text' | 'number' | 'date';

export interface CheckItemDefinition {
  id: string;
  sNo: string;
  sectionId: string;
  title: string;
  fieldType: InputFieldType;
  options?: string[];
  unitLabel: string;
  mandate: 'Mandate' | 'Non-mandate';
  fillWhen: string;
  photoReq: boolean;
  placeholder?: string;
}

export interface CheckSectionDefinition {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
}

export interface AiItemInspection {
  detectedEquipment: string;
  extractedReadings: string;
  suggestedValue: string;
  suggestedResult: Exclude<CheckResult, 'Pending'>;
  severity: 'None' | DefectSeverity;
  observation: string;
  recommendedCapa: string;
  recommendedContractor: string;
  confidence: number;
  analyzedAt: string;
  modelUsed: string;
}

export interface CheckItemResponse {
  value: string;
  observation: string;
  result: CheckResult;
  photoDataUrl?: string;
  photoName?: string;
  aiInspection?: AiItemInspection;
}

export type PhotoCategory = 'General' | 'Defect';

export interface SitePhoto {
  id: string;
  category: PhotoCategory;
  caption: string;
  dataUrl: string;
  fileName: string;
  capturedAt: string;
  gpsCoords?: string;
  linkedItemId?: string;
  aiInspection?: AiPhotoTriage;
}

export interface AiPhotoTriage {
  detectedAsset: string;
  matchedCategory: string;
  extractedText: string;
  defectsFound: boolean;
  severity: 'None' | DefectSeverity;
  summaryObservation: string;
  recommendedActions: string[];
  confidence: number;
  analyzedAt: string;
  modelUsed: string;
}

export interface PanoramicViewCapture {
  viewId: string;
  title: string;
  dataUrl?: string;
  fileName?: string;
  capturedAt?: string;
  gpsCoords?: string;
  aiInspection?: AiPhotoTriage;
}

export interface StakeholderSignOff {
  role: string;
  name: string;
  organisation: string;
  date: string;
  decision: SignOffDecision;
  remarks: string;
  signatureDataUrl?: string;
}

export interface CapaOverride {
  severity?: DefectSeverity;
  assignedContractor?: string;
  targetSla?: string;
  status?: CapaStatus;
  notes?: string;
}

export interface SiteMetadata {
  siteId: string;
  siteName: string;
  country: string;
  auditDate: string;
  auditor: string;
  auditorEmail?: string;
  opco: string;
  cluster: string;
  handoverRef: string;
}

export interface SiteAudit {
  id: string;
  metadata: SiteMetadata;
  responses: Record<string, CheckItemResponse>;
  photos: SitePhoto[];
  panoramics: Record<string, PanoramicViewCapture>;
  verdict: TakeoverVerdict;
  fleetStatus: FleetReviewStatus;
  summaryNarrative: string;
  urgentPunchList: string;
  signOffs: StakeholderSignOff[];
  capaOverrides: Record<string, CapaOverride>;
  updatedAt: string;
}

export interface GeminiConfig {
  apiKey: string;
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite' | 'gemini-3.1-flash-lite';
  storageMode: 'session' | 'local';
}
