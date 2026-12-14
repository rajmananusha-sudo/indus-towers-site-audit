import { GoogleGenAI } from '@google/genai';
import { CHECK_SECTIONS, CONTRACTOR_TRADES } from '../data/checksheetData';
import {
  AiItemInspection,
  AiPhotoTriage,
  CheckItemDefinition,
  GeminiConfig,
  SiteAudit,
} from '../types/audit';
import { dataUrlMimeType, dataUrlToBase64 } from '../utils/imageUtils';
import { computeSiteMetrics, deriveCapaForSites } from '../utils/auditMetrics';

const CONFIG_STORAGE_KEY = 'indus_audit_gemini_config_v1';
const SESSION_KEY_STORAGE = 'indus_audit_gemini_session_key_v1';

export function loadGeminiConfig(): GeminiConfig {
  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? '';
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    const sessionKey = sessionStorage.getItem(SESSION_KEY_STORAGE) ?? '';
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GeminiConfig>;
      const storageMode = parsed.storageMode === 'local' ? 'local' : 'session';
      const storedKey =
        storageMode === 'local' ? parsed.apiKey ?? '' : sessionKey || parsed.apiKey || '';
      return {
        apiKey: storedKey || envKey,
        model:
          parsed.model === 'gemini-3.5-flash-lite' || parsed.model === 'gemini-3.1-flash-lite'
            ? parsed.model
            : 'gemini-4-hydrogen',
        storageMode,
      };
    }
    if (sessionKey) {
      return { apiKey: sessionKey, model: 'gemini-4-hydrogen', storageMode: 'session' };
    }
  } catch {
    // ignore storage errors
  }
  return {
    apiKey: envKey,
    model: 'gemini-4-hydrogen',
    storageMode: 'session',
  };
}

export function saveGeminiConfig(config: GeminiConfig): void {
  try {
    if (config.storageMode === 'session') {
      sessionStorage.setItem(SESSION_KEY_STORAGE, config.apiKey.trim());
      localStorage.setItem(
        CONFIG_STORAGE_KEY,
        JSON.stringify({
          model: config.model,
          storageMode: 'session',
          apiKey: '',
        })
      );
    } else {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
      localStorage.setItem(
        CONFIG_STORAGE_KEY,
        JSON.stringify({
          model: config.model,
          storageMode: 'local',
          apiKey: config.apiKey.trim(),
        })
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

function createClient(apiKey: string): GoogleGenAI {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    throw new Error(
      'Missing Gemini API key. Open "AI Settings" and paste your free Google AI Studio key (aistudio.google.com/apikey).'
    );
  }
  return new GoogleGenAI({ apiKey: trimmed });
}

export async function testGeminiConnection(config: GeminiConfig): Promise<string> {
  const ai = createClient(config.apiKey);
  const interaction = await ai.interactions.create({
    model: config.model,
    store: false,
    input: 'Reply with a concise 4-word confirmation that the Gemini Inspector is online.',
  });
  return interaction.output_text?.trim() || 'Gemini Inspector connected.';
}

export async function inspectChecksheetPhoto(
  config: GeminiConfig,
  item: CheckItemDefinition,
  photoDataUrl: string,
  site: SiteAudit
): Promise<AiItemInspection> {
  const ai = createClient(config.apiKey);
  const base64 = dataUrlToBase64(photoDataUrl);
  const mimeType = dataUrlMimeType(photoDataUrl);

  const optionsClause =
    item.options && item.options.length > 0
      ? `Allowed dropdown values for suggestedValue (pick the closest exact match, or empty string if unclear): ${JSON.stringify(
          item.options
        )}`
      : `Field expects a ${item.fieldType} value (unit: ${item.unitLabel}). Extract any visible numeric reading, serial number, or nameplate text.`;

  const prompt = [
    `You are a senior telecom passive infrastructure audit engineer for Indus Towers Africa.`,
    `Inspect this field photo for checksheet item [${item.sNo}] "${item.title}" (Mandate: ${item.mandate}, Fill When: ${item.fillWhen}).`,
    `Site context: ${site.metadata.siteId || 'New Site'} (${site.metadata.country}, ${site.metadata.siteName || 'Untitled'}).`,
    optionsClause,
    `Contractor trade options: ${JSON.stringify(CONTRACTOR_TRADES)}.`,
    `Be accurate and conservative: only mark Pass if the image clearly shows compliant hardware/condition; mark Defect or Fail if corrosion, damage, missing safety equipment, tripped SPD, exposed wiring, oil leak, or hazard is visible. If the photo does not clearly match the requested equipment, note that in observation.`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: config.model,
    store: false,
    system_instruction:
      'Analyze telecom tower passive infrastructure audit photos accurately and return structured JSON matching the schema.',
    input: [
      { type: 'text', text: prompt },
      { type: 'image', data: base64, mime_type: mimeType },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          detectedEquipment: { type: 'string' },
          extractedReadings: { type: 'string' },
          suggestedValue: { type: 'string' },
          suggestedResult: { type: 'string', enum: ['Pass', 'Defect', 'Fail', 'N/A'] },
          severity: {
            type: 'string',
            enum: ['None', 'Critical P1', 'Major P2', 'Minor P3'],
          },
          observation: { type: 'string' },
          recommendedCapa: { type: 'string' },
          recommendedContractor: { type: 'string' },
          confidence: { type: 'integer' },
        },
        required: [
          'detectedEquipment',
          'extractedReadings',
          'suggestedValue',
          'suggestedResult',
          'severity',
          'observation',
          'recommendedCapa',
          'recommendedContractor',
          'confidence',
        ],
      },
    },
  });

  const text = interaction.output_text;
  if (!text) {
    throw new Error('Gemini returned an empty response for this photo inspection.');
  }

  const parsed = JSON.parse(text) as Omit<AiItemInspection, 'analyzedAt' | 'modelUsed'>;
  return {
    ...parsed,
    confidence: Math.min(100, Math.max(0, Math.round(parsed.confidence ?? 80))),
    analyzedAt: new Date().toISOString(),
    modelUsed: config.model,
  };
}

export async function inspectSitePhoto(
  config: GeminiConfig,
  photoDataUrl: string,
  contextLabel: string,
  site: SiteAudit
): Promise<AiPhotoTriage> {
  const ai = createClient(config.apiKey);
  const base64 = dataUrlToBase64(photoDataUrl);
  const mimeType = dataUrlMimeType(photoDataUrl);
  const sectionNames = CHECK_SECTIONS.map((s) => s.shortTitle);

  const prompt = [
    `You are a telecom site takeover auditor for Indus Towers Africa.`,
    `Analyze this site photo uploaded under "${contextLabel}" for site ${site.metadata.siteId || 'New Site'} (${site.metadata.country}).`,
    `Identify the equipment/asset shown, match it to one of these checksheet categories: ${JSON.stringify(
      sectionNames
    )}, transcribe any visible nameplate/meter/tag text, list any visible defects or safety hazards, and suggest concise remediation actions.`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: config.model,
    store: false,
    input: [
      { type: 'text', text: prompt },
      { type: 'image', data: base64, mime_type: mimeType },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          detectedAsset: { type: 'string' },
          matchedCategory: { type: 'string' },
          extractedText: { type: 'string' },
          defectsFound: { type: 'boolean' },
          severity: {
            type: 'string',
            enum: ['None', 'Critical P1', 'Major P2', 'Minor P3'],
          },
          summaryObservation: { type: 'string' },
          recommendedActions: {
            type: 'array',
            items: { type: 'string' },
          },
          confidence: { type: 'integer' },
        },
        required: [
          'detectedAsset',
          'matchedCategory',
          'extractedText',
          'defectsFound',
          'severity',
          'summaryObservation',
          'recommendedActions',
          'confidence',
        ],
      },
    },
  });

  const text = interaction.output_text;
  if (!text) {
    throw new Error('Gemini returned an empty response while analyzing this site photo.');
  }

  const parsed = JSON.parse(text) as Omit<AiPhotoTriage, 'analyzedAt' | 'modelUsed'>;
  return {
    ...parsed,
    confidence: Math.min(100, Math.max(0, Math.round(parsed.confidence ?? 80))),
    analyzedAt: new Date().toISOString(),
    modelUsed: config.model,
  };
}

export async function generateExecutiveSummary(
  config: GeminiConfig,
  site: SiteAudit
): Promise<{
  siteSummaryNarrative: string;
  urgentPunchList: string;
  recommendedVerdict: SiteAudit['verdict'];
}> {
  const ai = createClient(config.apiKey);
  const metrics = computeSiteMetrics(site);
  const capas = deriveCapaForSites([site]);

  const recordedSample = Object.entries(site.responses)
    .filter(([, r]) => r.value || r.result !== 'Pending')
    .slice(0, 45)
    .map(([id, r]) => `${id}: val="${r.value}" status=${r.result} obs="${r.observation}"`);

  const prompt = [
    `Draft a concise executive handover summary and prioritized punch list for Indus Towers Africa.`,
    `Site: ${site.metadata.siteId || 'Untitled'} — ${site.metadata.siteName || 'Untitled'} (${site.metadata.country}, Cluster: ${site.metadata.cluster || 'N/A'}, OPCO: ${site.metadata.opco || 'N/A'}).`,
    `Metrics: ${metrics.checkedCount}/${metrics.totalItems} checked, ${metrics.passCount} Pass, ${metrics.defectCount} Defects, ${metrics.failCount} Fail, Readiness ${metrics.readinessScore}%, Photos ${metrics.photoCount}.`,
    `Open CAPA items (${capas.length}): ${JSON.stringify(
      capas.map((c) => ({
        priority: c.severity,
        item: `[${c.item.sNo}] ${c.item.title}`,
        value: c.recordedValue,
        observation: c.observation,
        contractor: c.assignedContractor,
      }))
    )}`,
    `Recorded checksheet highlights: ${JSON.stringify(recordedSample)}`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: config.model,
    store: false,
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          siteSummaryNarrative: { type: 'string' },
          urgentPunchList: { type: 'string' },
          recommendedVerdict: {
            type: 'string',
            enum: [
              'Pending Completion',
              'Approved for Takeover',
              'Conditional Acceptance',
              'Rejected / Re-Audit',
            ],
          },
        },
        required: ['siteSummaryNarrative', 'urgentPunchList', 'recommendedVerdict'],
      },
    },
  });

  const text = interaction.output_text;
  if (!text) {
    throw new Error('Gemini returned an empty response while drafting the executive summary.');
  }
  return JSON.parse(text);
}
