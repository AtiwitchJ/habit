// Pure Onboarding Ritual & Psychographic Intake Journey state engine.
// Zero UI, zero I/O, zero browser globals — safe under `node --experimental-strip-types`.

import {
  classifyPsychographicProfile,
  type Chronotype,
  type DiagnosticAnswers,
  type PrimaryGoal,
  type PsychographicArchetype,
  type PsychographicProfile,
} from './journey.ts';

export const DEFAULT_ONBOARDING_ID = 'default';
export const MAX_VOW_SIGNATURE_BYTES = 100_000;

export const ONBOARDING_STEPS = [
  'welcome',
  'diagnostic',
  'pack',
  'firstHabit',
  'reminder',
  'vow',
  'done',
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

const VALID_STEPS = new Set<string>(ONBOARDING_STEPS);
const VALID_ARCHETYPES = new Set<string>([
  'exhausted_perfectionist',
  'scattered_seeker',
  'cautious_starter',
  'burnout_rebuilding',
  'discipline_optimizer',
]);
const VALID_GOALS = new Set<string>(['energy', 'focus', 'calm', 'consistency', 'fitness']);
const VALID_CHRONOTYPES = new Set<string>([
  'lion_morning',
  'bear_steady',
  'wolf_evening',
  'dolphin_variable',
]);
const REMINDER_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface OnboardingState {
  id: string; // deterministic singleton ('default'): cross-device sync converges on one onboarding state
  userId?: string;
  step: OnboardingStep;
  archetype?: PsychographicArchetype;
  primaryGoal?: PrimaryGoal;
  chronotype?: Chronotype;
  journeyId?: string;
  selectedPackId?: string;
  firstHabitId?: string;
  firstReminderTime?: string; // 'HH:mm'
  vowSignatureDataUri?: string;
  startedAt: string; // ISO-8601
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null; // tombstone
}

export type OnboardingStatePatch = Partial<
  Omit<OnboardingState, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
>;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateOnboardingPatch(patch: OnboardingStatePatch): void {
  if (patch.step !== undefined && (typeof patch.step !== 'string' || !VALID_STEPS.has(patch.step))) {
    throw new RangeError(`Unsupported onboarding step: ${String(patch.step)}`);
  }
  if (patch.archetype !== undefined && (typeof patch.archetype !== 'string' || !VALID_ARCHETYPES.has(patch.archetype))) {
    throw new RangeError(`Unsupported onboarding archetype: ${String(patch.archetype)}`);
  }
  if (patch.primaryGoal !== undefined && (typeof patch.primaryGoal !== 'string' || !VALID_GOALS.has(patch.primaryGoal))) {
    throw new RangeError(`Unsupported onboarding primaryGoal: ${String(patch.primaryGoal)}`);
  }
  if (patch.chronotype !== undefined && (typeof patch.chronotype !== 'string' || !VALID_CHRONOTYPES.has(patch.chronotype))) {
    throw new RangeError(`Unsupported onboarding chronotype: ${String(patch.chronotype)}`);
  }
  if (patch.userId !== undefined && !isNonEmptyString(patch.userId)) {
    throw new RangeError('onboarding userId must be a non-empty string');
  }
  if (patch.journeyId !== undefined && !isNonEmptyString(patch.journeyId)) {
    throw new RangeError('onboarding journeyId must be a non-empty string');
  }
  if (patch.selectedPackId !== undefined && !isNonEmptyString(patch.selectedPackId)) {
    throw new RangeError('onboarding selectedPackId must be a non-empty string');
  }
  if (patch.firstHabitId !== undefined && !isNonEmptyString(patch.firstHabitId)) {
    throw new RangeError('onboarding firstHabitId must be a non-empty string');
  }
  if (
    patch.firstReminderTime !== undefined &&
    (typeof patch.firstReminderTime !== 'string' || !REMINDER_TIME_RE.test(patch.firstReminderTime))
  ) {
    throw new RangeError('onboarding firstReminderTime must be HH:mm');
  }
  if (
    patch.vowSignatureDataUri !== undefined &&
    (typeof patch.vowSignatureDataUri !== 'string' ||
      patch.vowSignatureDataUri.trim().length === 0 ||
      patch.vowSignatureDataUri.length > MAX_VOW_SIGNATURE_BYTES)
  ) {
    throw new RangeError(`onboarding vowSignatureDataUri must be a non-empty string <= ${MAX_VOW_SIGNATURE_BYTES} bytes`);
  }
  if (patch.startedAt !== undefined && !isNonEmptyString(patch.startedAt)) {
    throw new RangeError('onboarding startedAt must be an ISO-8601 string');
  }
  if (patch.completedAt !== undefined && patch.completedAt !== null && typeof patch.completedAt !== 'string') {
    throw new RangeError('onboarding completedAt must be an ISO-8601 string or null');
  }
}

export function isValidOnboardingState(value: unknown): value is OnboardingState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!isNonEmptyString(record.id)) return false;
  if (typeof record.step !== 'string' || !VALID_STEPS.has(record.step)) return false;
  if (!isNonEmptyString(record.startedAt) || !isNonEmptyString(record.createdAt) || !isNonEmptyString(record.updatedAt)) {
    return false;
  }
  if (record.deletedAt !== undefined && record.deletedAt !== null && typeof record.deletedAt !== 'string') {
    return false;
  }
  try {
    validateOnboardingPatch(record as OnboardingStatePatch);
    return true;
  } catch {
    return false;
  }
}

export function startOnboarding(userId?: string, now: Date = new Date()): OnboardingState {
  if (userId !== undefined && !isNonEmptyString(userId)) {
    throw new RangeError('onboarding userId must be a non-empty string');
  }
  const at = now.toISOString();
  return {
    id: DEFAULT_ONBOARDING_ID,
    ...(userId ? { userId } : {}),
    step: 'welcome',
    startedAt: at,
    completedAt: null,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  };
}

export function saveDiagnostic(
  state: OnboardingState,
  answers: DiagnosticAnswers,
  now: Date = new Date(),
): { state: OnboardingState; profile: PsychographicProfile } {
  const profile = classifyPsychographicProfile(answers);
  const next: OnboardingState = {
    ...state,
    step: 'diagnostic',
    archetype: profile.archetype,
    primaryGoal: answers.primaryGoal,
    chronotype: answers.chronotype,
    journeyId: profile.recommendedJourneyId,
    updatedAt: now.toISOString(),
  };
  validateOnboardingPatch(next);
  return { state: next, profile };
}

export function selectPack(
  state: OnboardingState,
  packId: string,
  now: Date = new Date(),
): OnboardingState {
  validateOnboardingPatch({ selectedPackId: packId });
  return {
    ...state,
    step: 'pack',
    selectedPackId: packId,
    updatedAt: now.toISOString(),
  };
}

export function setFirstHabit(
  state: OnboardingState,
  firstHabitId: string,
  now: Date = new Date(),
): OnboardingState {
  validateOnboardingPatch({ firstHabitId });
  return {
    ...state,
    step: 'firstHabit',
    firstHabitId,
    updatedAt: now.toISOString(),
  };
}

export function setFirstReminder(
  state: OnboardingState,
  time: string,
  now: Date = new Date(),
): OnboardingState {
  validateOnboardingPatch({ firstReminderTime: time });
  return {
    ...state,
    step: 'reminder',
    firstReminderTime: time,
    updatedAt: now.toISOString(),
  };
}

export function saveVowSignature(
  state: OnboardingState,
  vowSignatureDataUri: string,
  now: Date = new Date(),
): OnboardingState {
  validateOnboardingPatch({ vowSignatureDataUri });
  return {
    ...state,
    step: 'vow',
    vowSignatureDataUri,
    updatedAt: now.toISOString(),
  };
}

export function completeOnboarding(
  state: OnboardingState,
  now: Date = new Date(),
): OnboardingState {
  const at = now.toISOString();
  return {
    ...state,
    step: 'done',
    completedAt: at,
    updatedAt: at,
  };
}

export function isOnboardingComplete(state: OnboardingState | null | undefined): boolean {
  return Boolean(state && !state.deletedAt && (state.step === 'done' || state.completedAt));
}
