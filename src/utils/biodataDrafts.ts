import type { MarathiBiodataData } from '../data/biodataTemplates';

export const BIODATA_DRAFTS_STORAGE_KEY = 'randivewadi_marathi_biodata_drafts_v2';
export const BIODATA_DRAFT_FILE_FORMAT = 'randivewadi-biodata-draft';
export const BIODATA_DRAFT_FILE_VERSION = 1;
export const MAX_LOCAL_DRAFTS = 25;
export const MAX_DRAFT_PHOTO_CHARS = 300_000;

export interface BiodataDraftRecord {
  id: string;
  name: string;
  phone: string;
  templateId: string;
  customPrimary: string | null;
  data: MarathiBiodataData;
  createdAt: number;
  updatedAt: number;
  photoOmittedDueToSize?: boolean;
}

export interface BiodataDraftFilePayload {
  format: typeof BIODATA_DRAFT_FILE_FORMAT;
  version: typeof BIODATA_DRAFT_FILE_VERSION;
  exportedAt: number;
  draft: Omit<BiodataDraftRecord, 'photoOmittedDueToSize'>;
}

export type SaveDraftsResult =
  | { ok: true; count: number }
  | { ok: false; error: 'quota' | 'unknown' };

const NAME_LABEL_HINTS = [
  'पूर्ण नाव',
  'मुलाचे नाव',
  'मुलीचे नाव',
  'वराचे नाव',
  'वधूचे नाव',
  'नाव',
  'full name',
  'name',
];

const PHONE_LABEL_HINTS = [
  'मोबाईल',
  'संपर्क',
  'दूरध्वनी',
  'whatsapp',
  'phone',
  'mobile',
  'contact',
];

function stripTitlePrefix(value: string): string {
  return value
    .replace(/^(चि\.|कु\.|सौ\.|श्री\.|श्रीमती|Mr\.?|Ms\.?|Mrs\.?)\s*/i, '')
    .trim();
}

export function extractDraftTitle(
  data: MarathiBiodataData,
  fallback = 'विवाह बायोडाटा ड्राफ्ट'
): string {
  const fields = data.personalFields || [];
  for (const hint of NAME_LABEL_HINTS) {
    const found = fields.find(
      (f) => f.enabled && f.value.trim() && f.label.toLowerCase().includes(hint)
    );
    if (found) {
      const cleaned = stripTitlePrefix(found.value).slice(0, 48);
      if (cleaned) return cleaned;
    }
  }
  const firstFilled = fields.find((f) => f.enabled && f.value.trim());
  if (firstFilled) {
    return firstFilled.value.trim().slice(0, 48);
  }
  return fallback;
}

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

export function normalizeDigits(value: string): string {
  return value.replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function extractDraftPhone(data: MarathiBiodataData): string {
  const contactFields = data.contactFields || [];
  for (const f of contactFields) {
    if (!f.value.trim()) continue;
    const isPhoneLabel = PHONE_LABEL_HINTS.some((h) => f.label.toLowerCase().includes(h));
    if (isPhoneLabel) {
      const digits = normalizeDigits(f.value).replace(/\D/g, '');
      if (digits.length >= 8) {
        return digits.length > 10 ? digits.slice(-10) : digits;
      }
    }
  }
  for (const f of contactFields) {
    const normalized = normalizeDigits(f.value);
    const match = normalized.match(/(?:\+?91[\s-]?)?([6-9]\d{9})/);
    if (match?.[1]) return match[1];
  }
  return '';
}

export function createDraftId(now = Date.now()): string {
  return `draft_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function prepareDraftDataForLocalStorage(
  data: MarathiBiodataData,
  maxPhotoChars = MAX_DRAFT_PHOTO_CHARS
): { data: MarathiBiodataData; photoOmitted: boolean } {
  if (!data.photoDataUrl || data.photoDataUrl.length <= maxPhotoChars) {
    return { data: { ...data }, photoOmitted: false };
  }
  return {
    data: { ...data, photoDataUrl: null },
    photoOmitted: true,
  };
}

export function buildDraftRecord(params: {
  id?: string | null;
  name?: string;
  templateId: string;
  customPrimary: string | null;
  data: MarathiBiodataData;
  existingCreatedAt?: number;
  now?: number;
  stripOversizedPhoto?: boolean;
}): BiodataDraftRecord {
  const now = params.now ?? Date.now();
  const title = (params.name?.trim() || extractDraftTitle(params.data)).slice(0, 60);
  const phone = extractDraftPhone(params.data);
  const prepared = params.stripOversizedPhoto
    ? prepareDraftDataForLocalStorage(params.data)
    : { data: { ...params.data }, photoOmitted: false };

  return {
    id: params.id?.trim() || createDraftId(now),
    name: title,
    phone,
    templateId: params.templateId,
    customPrimary: params.customPrimary,
    data: prepared.data,
    createdAt: params.existingCreatedAt ?? now,
    updatedAt: now,
    ...(prepared.photoOmitted ? { photoOmittedDueToSize: true } : {}),
  };
}

export function upsertDraft(
  drafts: BiodataDraftRecord[],
  record: BiodataDraftRecord,
  maxDrafts = MAX_LOCAL_DRAFTS
): BiodataDraftRecord[] {
  const filtered = drafts.filter((d) => d.id !== record.id);
  const next = [record, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
  return next.slice(0, Math.max(1, maxDrafts));
}

export function deleteDraftById(
  drafts: BiodataDraftRecord[],
  id: string
): BiodataDraftRecord[] {
  return drafts.filter((d) => d.id !== id);
}

export function filterDrafts(
  drafts: BiodataDraftRecord[],
  query: string
): BiodataDraftRecord[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return drafts;
  const digitsOnly = normalizeDigits(normalized).replace(/\D/g, '');
  return drafts.filter((d) => {
    if (d.name.toLowerCase().includes(normalized)) return true;
    if (digitsOnly && normalizeDigits(d.phone).includes(digitsOnly)) return true;
    const anyField =
      d.data.personalFields?.some((f) => f.value.toLowerCase().includes(normalized)) ||
      d.data.familyFields?.some((f) => f.value.toLowerCase().includes(normalized)) ||
      d.data.contactFields?.some((f) => f.value.toLowerCase().includes(normalized));
    return Boolean(anyField);
  });
}

export function isValidBiodataData(value: unknown): value is MarathiBiodataData {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    Array.isArray(obj.personalFields) &&
    Array.isArray(obj.familyFields) &&
    Array.isArray(obj.contactFields) &&
    typeof obj.docTitle === 'string' &&
    typeof obj.deityText === 'string'
  );
}

export function serializeDraftFile(record: BiodataDraftRecord): string {
  const payload: BiodataDraftFilePayload = {
    format: BIODATA_DRAFT_FILE_FORMAT,
    version: BIODATA_DRAFT_FILE_VERSION,
    exportedAt: Date.now(),
    draft: {
      id: record.id,
      name: record.name,
      phone: record.phone,
      templateId: record.templateId,
      customPrimary: record.customPrimary,
      data: record.data,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function parseDraftFile(raw: string): BiodataDraftRecord | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;

    if (
      obj.format === BIODATA_DRAFT_FILE_FORMAT &&
      obj.draft &&
      typeof obj.draft === 'object'
    ) {
      const d = obj.draft as Record<string, unknown>;
      if (!isValidBiodataData(d.data)) return null;
      const now = Date.now();
      return {
        id: typeof d.id === 'string' && d.id.trim() ? d.id.trim() : createDraftId(now),
        name:
          typeof d.name === 'string' && d.name.trim()
            ? d.name.trim().slice(0, 60)
            : extractDraftTitle(d.data),
        phone: typeof d.phone === 'string' ? d.phone : extractDraftPhone(d.data),
        templateId: typeof d.templateId === 'string' ? d.templateId : '',
        customPrimary: typeof d.customPrimary === 'string' ? d.customPrimary : null,
        data: d.data,
        createdAt: typeof d.createdAt === 'number' ? d.createdAt : now,
        updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : now,
      };
    }

    // Fallback: allow raw MarathiBiodataData JSON
    if (isValidBiodataData(obj)) {
      const now = Date.now();
      return buildDraftRecord({
        templateId: '',
        customPrimary: null,
        data: obj,
        now,
      });
    }
    return null;
  } catch {
    return null;
  }
}

export function loadSavedDrafts(): BiodataDraftRecord[] {
  try {
    const raw = localStorage.getItem(BIODATA_DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is BiodataDraftRecord => {
        if (!item || typeof item !== 'object') return false;
        const r = item as Record<string, unknown>;
        return (
          typeof r.id === 'string' &&
          typeof r.name === 'string' &&
          typeof r.updatedAt === 'number' &&
          isValidBiodataData(r.data)
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveDraftsToStorage(drafts: BiodataDraftRecord[]): SaveDraftsResult {
  try {
    localStorage.setItem(BIODATA_DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    return { ok: true, count: drafts.length };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    const isQuota =
      name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
    return { ok: false, error: isQuota ? 'quota' : 'unknown' };
  }
}

export function formatDraftTimestamp(timestamp: number, isMr: boolean, now = Date.now()): string {
  const diffMs = Math.max(0, now - timestamp);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return isMr ? 'आत्ताच' : 'Just now';
  if (mins < 60) return isMr ? `${mins} मि. पूर्वी` : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return isMr ? `${hours} ता. पूर्वी` : `${hours}h ago`;
  try {
    return new Date(timestamp).toLocaleDateString(isMr ? 'mr-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(timestamp).toISOString().slice(0, 10);
  }
}

export function makeDraftFileName(name: string): string {
  const clean = name
    .replace(/[^\u0900-\u097Fa-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40);
  return `${clean || 'Marathi_Biodata'}_draft.json`;
}
