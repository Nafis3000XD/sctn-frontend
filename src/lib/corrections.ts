import { isAxiosError } from 'axios';
import api from './axios';

export type CorrectionStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
export interface CorrectionSummary {
  id: string;
  field: string;
  label: string;
  citizenReference: string;
  originalValue: string | null;
  proposedValue: string;
  reason: string;
  status: CorrectionStatus;
  createdAt: string;
  updatedAt: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedBy?: string | null;
  verification?: 'AUTHENTICATED_SESSION' | 'SIMULATED_DEMO';
  ipChanged?: boolean | null;
  hasEvidence: boolean;
}

export interface CorrectionField {
  field: string;
  label: string;
  kind: 'date' | 'name' | 'address' | 'text' | 'identifier';
  currentValue: string | null;
  available: boolean;
  sensitive: boolean;
}

export interface CorrectionFields {
  citizenReference: string;
  demoAvailable: boolean;
  fields: CorrectionField[];
}

export interface CorrectionPage {
  items: CorrectionSummary[];
  hasMore: boolean;
}

export const statusLabels: Record<CorrectionStatus, string> = {
  PENDING_REVIEW: 'Pending review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export const correctionPath = (admin: boolean) => `/${admin ? 'admin' : 'citizen'}/correction-requests`;
export const dateTime = (date: string) => new Date(date).toLocaleString();

export function correctionError(error: unknown, fallback: string) {
  return isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || fallback : fallback;
}

export async function downloadEvidence(id: string, admin: boolean) {
  const { data } = await api.get<Blob>(`${correctionPath(admin)}/${encodeURIComponent(id)}/evidence`, { responseType: 'blob' });
  const extension = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[data.type] ?? 'bin';
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `supporting-document.${extension}`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fieldPatterns: Array<[string, RegExp]> = [
  ['fathersName', /\bfather|\bdad\b|\bpaternal\b|বাবা|পিতার/u],
  ['mothersName', /\bmother|\bmom\b|\bmaternal\b|মায়ের|মাতার/u],
  ['dob', /\b(date of birth|birth date|birthday|dob)\b|জন্মতারিখ/u],
  ['address', /\baddress\b|ঠিকানা/u],
  ['passport', /\bpassport\b|পাসপোর্ট/u],
  ['drivingLicense', /\b(driv\w* licen[cs]e|licen[cs]e number)\b|ড্রাইভিং লাইসেন্স/u],
  ['degree', /\b(degree|qualification|certificate)\b|ডিগ্রি/u],
  ['university', /\b(education|university|institution|college)\b|বিশ্ববিদ্যালয়/u],
];

type Intent = { type: 'correction' | 'tracking' | 'guidelines' | 'support' | 'clarify' | 'private' | 'unsupported'; field?: string; id?: string; status?: CorrectionStatus };

export function recognizeIntent(message: string): Intent {
  const text = message.toLowerCase().replace(/[’‘]/g, "'");
  const id = text.match(/\bsctn-cr-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/)?.[0].replace(/^sctn-cr/, 'SCTN-CR');
  if (id) return { type: 'tracking', id };
  if (/\b(password|passcode|otp|one.time (?:code|password)|pin code)\b|[0-9০-৯]{6,}|\S+@\S+\.\S+|পাসওয়ার্ড|ওটিপি/u.test(text)) {
    return { type: 'private' };
  }
  if (/\b(?:view correction guidelines|correction (?:guidelines|requirements)|what (?:documents?|evidence).*(?:correction|request))\b/u.test(text)) {
    return { type: 'guidelines' };
  }
  if (/\b(?:contact support|talk to (?:a human|support)|help desk)\b|সহায়তা চাই/u.test(text)) return { type: 'support' };

  const matched = fieldPatterns.filter(([, pattern]) => pattern.test(text));
  const field = matched.length === 1 ? matched[0][0] : matched.length === 0 && /\bname\b|নাম/u.test(text) ? 'fullName' : undefined;
  const aboutMyRecord = /\b(my|on (?:the|my) profile|citizen record)\b|আমার/u.test(text);
  if ((/\b(track|status|approved|rejected|pending)\b/.test(text) &&
      (aboutMyRecord || /\b(correction|requests?)\b/.test(text))) || /\bmy requests\b|অনুরোধের (?:অবস্থা|খবর)/u.test(text)) {
    const status = /\bwhy\b.*\brejected\b/.test(text) ? 'REJECTED' : undefined;
    return { type: 'tracking', field, status };
  }
  const revision = /\b(correct\w*|chang\w*|fix|wrong|incorrect|update)\b|সংশোধন|বানান ভুল/u.test(text);
  const unsupported = /\b(nid|national (?:id|identity) (?:card|number)|phone|e-?mail|tax|medical)\b/u.test(text);
  if (aboutMyRecord && revision && unsupported) return { type: 'unsupported' };
  if (/\brequest (?:information |a )?correction\b/u.test(text) ||
      (revision && ((matched.length > 0 || field) && aboutMyRecord || /\b(?:sctn|citizen record|my profile|correction request)\b/u.test(text)))) {
    return { type: 'correction', field };
  }
  return { type: 'clarify' };
}

export function describeStatus(request: CorrectionSummary) {
  switch (request.status) {
    case 'APPROVED': return `${request.label} was approved. The updated information is available in your profile.`;
    case 'REJECTED': return `${request.label} was rejected. Reason: ${request.reviewNote ?? 'None recorded.'}`;
    case 'PENDING_REVIEW': return `${request.label} is awaiting administrative review.`;
  }
}
