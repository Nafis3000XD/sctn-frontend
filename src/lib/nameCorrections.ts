export type CorrectionStep = 'PASSWORD' | 'PASSKEY' | 'FORM' | 'EXPIRED';
export type CorrectionRisk = 'LOW' | 'MEDIUM' | 'HIGH';
export type CorrectionDecision = 'APPROVED' | 'REJECTED' | 'NEEDS_INFORMATION';

export interface NameAttempt {
  id: string;
  risk: CorrectionRisk;
  step: CorrectionStep;
  passkeyAvailable: boolean;
  deviceVerified: boolean;
  currentName?: string;
}

export interface NameVerification {
  id: string;
  riskReasons: string[];
  passwordAt: string | null;
  deviceVerifiedAt: string | null;
}

export interface NameRequest {
  id: string;
  currentName: string;
  proposedName: string;
  reason: string;
  submittedAt: string;
  appliedAt: string | null;
  status: 'PENDING' | CorrectionDecision;
  events: { action: string; reason: string; createdAt: string; actorId?: string }[];
  attempt?: NameVerification & { risk: CorrectionRisk; flag: { createdAt: string } | null };
}

export interface NameQueue {
  requests: NameRequest[];
  incompleteFlags: { createdAt: string; expired: boolean; attempt: NameVerification & { expiresAt: string } }[];
}

export const reasonLabels: Record<string, string> = {
  RECENT_ACCOUNT_RECOVERY: 'Recent account recovery',
  UNFAMILIAR_DEVICE: 'Unfamiliar device',
  DEVICE_HISTORY_UNAVAILABLE: 'Device history unavailable',
  REPEATED_LOGIN_FAILURES: 'Repeated recent login failures',
  STALE_AUTHENTICATION: 'Older sign-in',
  NETWORK_CHANGED: 'Network changed'
};

export function correctionError(error: unknown, fallback: string) {
  return (error as { response?: { data?: { message?: string; attempt?: NameAttempt }; status?: number } })?.response ??
    { data: { message: fallback } };
}

export function isNameCorrectionIntent(message: string) {
  const normalized = message.normalize('NFC').toLowerCase();
  return (/নাম/.test(normalized) && /বানান|ভুল|সংশোধন|ঠিক/.test(normalized)) ||
    (/\bname\b/.test(normalized) && /\b(spelling|misspell\w*|typo|correc\w*|wrong|fix)\b/.test(normalized));
}

