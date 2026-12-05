import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  completeOnboarding,
  DEFAULT_ONBOARDING_ID,
  isOnboardingComplete,
  isValidOnboardingState,
  MAX_VOW_SIGNATURE_BYTES,
  saveDiagnostic,
  saveVowSignature,
  selectPack,
  setFirstHabit,
  setFirstReminder,
  startOnboarding,
  validateOnboardingPatch,
} from '../src/onboarding.ts';
import { createMemoryRepo } from '../src/repo.ts';
import type { DiagnosticAnswers } from '../src/journey.ts';

const T0 = new Date('2026-12-05T10:00:00.000Z');
const T1 = new Date('2026-12-05T10:01:00.000Z');
const T2 = new Date('2026-12-05T10:02:00.000Z');

const SAMPLE_ANSWERS: DiagnosticAnswers = {
  primaryGoal: 'energy',
  chronotype: 'wolf_evening',
  energyDipTime: 'mid_morning',
  pastFailureReason: 'low_energy',
  dailyCommitmentMinutes: 5,
  identityStatement: 'ฉันเป็นคนที่ดูแลพลังงานและตื่นมาอย่างสดชื่น',
};

test('onboarding pure state transitions progress from welcome through done', () => {
  const s0 = startOnboarding('user-1', T0);
  assert.equal(s0.id, DEFAULT_ONBOARDING_ID);
  assert.equal(s0.userId, 'user-1');
  assert.equal(s0.step, 'welcome');
  assert.equal(isOnboardingComplete(s0), false);
  assert.equal(isOnboardingComplete(null), false);

  const { state: s1, profile } = saveDiagnostic(s0, SAMPLE_ANSWERS, T1);
  assert.equal(s1.step, 'diagnostic');
  assert.equal(s1.archetype, 'burnout_rebuilding');
  assert.equal(profile.archetype, 'burnout_rebuilding');
  assert.equal(s1.primaryGoal, 'energy');
  assert.equal(s1.chronotype, 'wolf_evening');
  assert.equal(s1.journeyId, 'journey_circadian_reset');

  const s2 = selectPack(s1, 'pack-morning-routine', T1);
  assert.equal(s2.step, 'pack');
  assert.equal(s2.selectedPackId, 'pack-morning-routine');

  const s3 = setFirstHabit(s2, 'habit-water-1', T1);
  assert.equal(s3.step, 'firstHabit');
  assert.equal(s3.firstHabitId, 'habit-water-1');

  const s4 = setFirstReminder(s3, '07:30', T1);
  assert.equal(s4.step, 'reminder');
  assert.equal(s4.firstReminderTime, '07:30');

  const s5 = saveVowSignature(s4, 'data:image/png;base64,iVBORw0KGgo=', T1);
  assert.equal(s5.step, 'vow');
  assert.equal(s5.vowSignatureDataUri, 'data:image/png;base64,iVBORw0KGgo=');
  assert.equal(isOnboardingComplete(s5), false);

  const s6 = completeOnboarding(s5, T2);
  assert.equal(s6.step, 'done');
  assert.equal(s6.completedAt, T2.toISOString());
  assert.equal(isOnboardingComplete(s6), true);
  assert.equal(isValidOnboardingState(s6), true);
});

test('onboarding validation rejects malformed step, archetype, reminderTime, ids, and oversized signature', () => {
  assert.throws(() => validateOnboardingPatch({ step: 'invalid' as never }), RangeError);
  assert.throws(() => validateOnboardingPatch({ archetype: 'wizard' as never }), RangeError);
  assert.throws(() => validateOnboardingPatch({ primaryGoal: 'wealth' as never }), RangeError);
  assert.throws(() => validateOnboardingPatch({ chronotype: 'owl' as never }), RangeError);
  assert.throws(() => validateOnboardingPatch({ firstReminderTime: '25:99' }), RangeError);
  assert.throws(() => validateOnboardingPatch({ journeyId: '   ' }), RangeError);
  assert.throws(() => validateOnboardingPatch({ firstHabitId: '' }), RangeError);
  assert.throws(
    () => validateOnboardingPatch({ vowSignatureDataUri: 'x'.repeat(MAX_VOW_SIGNATURE_BYTES + 1) }),
    RangeError,
  );

  const valid = startOnboarding('u1', T0);
  assert.equal(isValidOnboardingState(valid), true);
  assert.equal(isValidOnboardingState({ ...valid, step: 'bogus' }), false);
  assert.equal(isValidOnboardingState({ ...valid, archetype: 'bogus' }), false);
  assert.equal(isValidOnboardingState({ ...valid, firstReminderTime: '99:00' }), false);
});

test('HabitRepo persists onboarding state singleton and supports tombstone reset + re-save', async () => {
  let clock = T0;
  const repo = createMemoryRepo({ now: () => clock });

  assert.equal(await repo.getOnboardingState(), null);

  const saved = await repo.saveOnboardingState({
    userId: 'user-1',
    step: 'diagnostic',
    archetype: 'cautious_starter',
    primaryGoal: 'calm',
    chronotype: 'bear_steady',
    journeyId: 'journey_morning_momentum',
  });
  assert.equal(saved.id, DEFAULT_ONBOARDING_ID);
  assert.equal(saved.step, 'diagnostic');
  assert.equal(saved.startedAt, T0.toISOString());

  clock = T1;
  const completed = await repo.saveOnboardingState({
    step: 'done',
    firstHabitId: 'h1',
    firstReminderTime: '08:00',
    completedAt: T1.toISOString(),
  });
  assert.equal(completed.archetype, 'cautious_starter');
  assert.equal(completed.firstHabitId, 'h1');
  assert.equal(completed.step, 'done');
  assert.equal(isOnboardingComplete(await repo.getOnboardingState()), true);

  // Soft-delete tombstone reset
  clock = T2;
  await repo.resetOnboardingState();
  assert.equal(await repo.getOnboardingState(), null);
  const tomb = repo.snapshot().find((item) => item.entity === 'onboarding');
  assert.ok(tomb);
  assert.equal(tomb.record.deletedAt, T2.toISOString());
});
