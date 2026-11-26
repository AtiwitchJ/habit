import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compressRoutineSteps,
  createRoutineSession,
  computePacingMetrics,
  advanceRoutineStep,
  pauseRoutineSession,
  resumeRoutineSession,
  extendCurrentStep,
  absorbOverrunIntoSubsequentSteps,
  calculateRoutineCompletionRewards,
  generateRoutineCheckins,
  type RoutineDefinition,
  type RoutineStep,
} from '../src/routineFlow.ts';

const mockSteps: RoutineStep[] = [
  {
    habitId: 'h_water',
    name: 'Hydrate & Morning Water',
    targetDurationSeconds: 120, // 2m
    minDurationSeconds: 60, // 1m
    autoAdvance: true,
    transitionBufferSeconds: 15,
  },
  {
    habitId: 'h_stretch',
    name: 'Mobility Stretch',
    targetDurationSeconds: 300, // 5m
    minDurationSeconds: 120, // 2m
    autoAdvance: true,
    transitionBufferSeconds: 15,
  },
  {
    habitId: 'h_meditate',
    name: 'Mindfulness Breathwork',
    targetDurationSeconds: 600, // 10m
    minDurationSeconds: 300, // 5m
    autoAdvance: true,
    transitionBufferSeconds: 15,
  },
];

const mockRoutine: RoutineDefinition = {
  id: 'r_morning_zen',
  name: 'Morning Momentum Zen Ritual',
  description: 'Wake-up hydration, gentle stretching, and focused breathwork',
  category: 'morning',
  diurnalZone: 'morning_peak',
  steps: mockSteps,
  totalPlannedDurationSeconds: 1020, // 17m
  icon: '🌅',
};

test('compressRoutineSteps compresses proportionally while respecting Minimum Viable Dose (MVD)', () => {
  // Target: 600s (10 min) vs 1020s original
  // Minimum total = 60 + 120 + 300 = 480s
  const compressed = compressRoutineSteps(mockSteps, 600);
  assert.equal(compressed.length, 3);

  const totalCompressed = compressed.reduce((sum, s) => sum + s.targetDurationSeconds, 0);
  assert.ok(totalCompressed <= 605 && totalCompressed >= 595, `Total compressed was ${totalCompressed}`);

  // Each step must not be lower than its minDurationSeconds
  for (const step of compressed) {
    assert.ok(
      step.targetDurationSeconds >= step.minDurationSeconds,
      `Step ${step.name} (${step.targetDurationSeconds}s) was lower than min (${step.minDurationSeconds}s)`
    );
  }
});

test('compressRoutineSteps clamps to minimum duration when target is extremely low', () => {
  const compressed = compressRoutineSteps(mockSteps, 100); // 100s is below 480s min
  assert.equal(compressed[0].targetDurationSeconds, 60);
  assert.equal(compressed[1].targetDurationSeconds, 120);
  assert.equal(compressed[2].targetDurationSeconds, 300);
});

test('compressRoutineSteps leaves steps unchanged if target is greater than or equal to current total', () => {
  const unchanged = compressRoutineSteps(mockSteps, 2000);
  assert.equal(unchanged[0].targetDurationSeconds, 120);
  assert.equal(unchanged[1].targetDurationSeconds, 300);
  assert.equal(unchanged[2].targetDurationSeconds, 600);
});

test('createRoutineSession initializes running session correctly with clock-derived epoch', () => {
  const startTime = 1700000000000;
  const session = createRoutineSession(mockRoutine, startTime);

  assert.equal(session.routineId, 'r_morning_zen');
  assert.equal(session.status, 'running');
  assert.equal(session.currentStepIndex, 0);
  assert.equal(session.startedAt, startTime);
  assert.equal(session.currentStepStartedAt, startTime);
  assert.equal(session.steps.length, 3);
  assert.equal(session.history.length, 0);
  assert.equal(session.compressed, false);
});

test('createRoutineSession supports 1-tap express compressed mode', () => {
  const startTime = 1700000000000;
  const session = createRoutineSession(mockRoutine, startTime, 600);

  assert.equal(session.compressed, true);
  assert.ok(session.steps[2].targetDurationSeconds < 600);
});

test('computePacingMetrics calculates remaining, overtime, and pacing status correctly', () => {
  const startTime = 1700000000000;
  const session = createRoutineSession(mockRoutine, startTime);

  // 1. 30 seconds into Step 1 (Target: 120s)
  const pacing1 = computePacingMetrics(session, startTime + 30000);
  assert.equal(pacing1.elapsedSeconds, 30);
  assert.equal(pacing1.currentStepRemainingSeconds, 90);
  assert.equal(pacing1.currentStepOvertimeSeconds, 0);
  assert.equal(pacing1.isCurrentStepOvertime, false);
  assert.equal(pacing1.pacingStatus, 'on_track');
  assert.ok(pacing1.completionPercentage > 0 && pacing1.completionPercentage < 100);

  // 2. 150 seconds into Step 1 (Target: 120s -> 30s Overtime)
  const pacing2 = computePacingMetrics(session, startTime + 150000);
  assert.equal(pacing2.elapsedSeconds, 150);
  assert.equal(pacing2.currentStepRemainingSeconds, 0);
  assert.equal(pacing2.currentStepOvertimeSeconds, 30);
  assert.equal(pacing2.isCurrentStepOvertime, true);
  assert.ok(pacing2.pacingDeltaSeconds >= 25);
});

test('advanceRoutineStep records completed step and moves to next step', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  // Complete Step 1 after 100s
  const step1Finish = startTime + 100000;
  session = advanceRoutineStep(session, step1Finish, 'complete');

  assert.equal(session.currentStepIndex, 1);
  assert.equal(session.status, 'running');
  assert.equal(session.history.length, 1);
  assert.equal(session.history[0].habitId, 'h_water');
  assert.equal(session.history[0].status, 'completed');
  assert.equal(session.history[0].actualDurationSeconds, 100);
  assert.equal(session.history[0].overtimeSeconds, 0);

  // Skip Step 2 after 20s
  const step2Finish = step1Finish + 20000;
  session = advanceRoutineStep(session, step2Finish, 'skip');

  assert.equal(session.currentStepIndex, 2);
  assert.equal(session.history.length, 2);
  assert.equal(session.history[1].habitId, 'h_stretch');
  assert.equal(session.history[1].status, 'skipped');

  // Complete Step 3 after 610s (Overtime by 10s)
  const step3Finish = step2Finish + 610000;
  session = advanceRoutineStep(session, step3Finish, 'complete');

  assert.equal(session.status, 'completed');
  assert.equal(session.history.length, 3);
  assert.equal(session.history[2].habitId, 'h_meditate');
  assert.equal(session.history[2].actualDurationSeconds, 610);
  assert.equal(session.history[2].overtimeSeconds, 10);
});

test('pauseRoutineSession and resumeRoutineSession preserves clock time and prevents drift', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  // Run for 40s then pause
  const pauseTime = startTime + 40000;
  session = pauseRoutineSession(session, pauseTime);
  assert.equal(session.status, 'paused');
  assert.equal(session.pausedAt, pauseTime);

  // Metrics while paused for 100 seconds
  const checkWhilePaused = computePacingMetrics(session, pauseTime + 100000);
  assert.equal(checkWhilePaused.elapsedSeconds, 40); // frozen at 40s!

  // Resume after 60 seconds pause (pause duration = 60,000ms)
  const resumeTime = pauseTime + 60000;
  session = resumeRoutineSession(session, resumeTime);
  assert.equal(session.status, 'running');
  assert.equal(session.totalPausedDurationMs, 60000);

  // 20 seconds after resume (total active = 40s + 20s = 60s)
  const afterResumeMetrics = computePacingMetrics(session, resumeTime + 20000);
  assert.equal(afterResumeMetrics.elapsedSeconds, 60);
});

test('extendCurrentStep increases current step target duration', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  assert.equal(session.steps[0].targetDurationSeconds, 120);
  session = extendCurrentStep(session, 60); // add 1 minute
  assert.equal(session.steps[0].targetDurationSeconds, 180);
  assert.equal(session.steps[1].targetDurationSeconds, 300); // other steps unchanged
});

test('absorbOverrunIntoSubsequentSteps compresses future steps to recover schedule', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  // Simulate 3.5 minutes (210s) spent on Step 1 (planned: 120s -> 90s overrun > 60s)
  const nowOvertime = startTime + 210000;
  const pacingBefore = computePacingMetrics(session, nowOvertime);
  assert.equal(pacingBefore.pacingStatus, 'absorbing_overrun');
  assert.equal(pacingBefore.pacingDeltaSeconds, 90);

  session = absorbOverrunIntoSubsequentSteps(session, nowOvertime);
  assert.equal(session.compressed, true);

  const futureTotal = session.steps[1].targetDurationSeconds + session.steps[2].targetDurationSeconds;
  const originalFutureTotal = mockSteps[1].targetDurationSeconds + mockSteps[2].targetDurationSeconds;
  assert.ok(futureTotal < originalFutureTotal, 'Future steps must be compressed to absorb overrun');
});

test('calculateRoutineCompletionRewards grants Flow Streak multipliers and Anima Prana', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  // Complete all 3 steps
  session = advanceRoutineStep(session, startTime + 100000, 'complete');
  session = advanceRoutineStep(session, startTime + 300000, 'complete');
  session = advanceRoutineStep(session, startTime + 800000, 'complete');

  const rewards = calculateRoutineCompletionRewards(session, 5); // 5-day routine streak

  assert.equal(rewards.totalSteps, 3);
  assert.equal(rewards.completedSteps, 3);
  assert.equal(rewards.skippedSteps, 0);
  assert.equal(rewards.completionRate, 1.0);
  assert.equal(rewards.baseXP, 45); // 3 * 15
  assert.ok(rewards.flowStreakMultiplier >= 1.4, '100% completion + 5 streak should grant >= 1.4x');
  assert.ok(rewards.totalAwardedXP > 45);
  assert.equal(rewards.animaPranaBonus, 25); // 10 + 3*5
  assert.ok(rewards.flowBonusTitle.includes('Zen Momentum Flow'));
});

test('generateRoutineCheckins yields valid payloads for completed habits only', () => {
  const startTime = 1700000000000;
  let session = createRoutineSession(mockRoutine, startTime);

  // Complete Step 1, Skip Step 2, Complete Step 3
  session = advanceRoutineStep(session, startTime + 100000, 'complete');
  session = advanceRoutineStep(session, startTime + 200000, 'skip');
  session = advanceRoutineStep(session, startTime + 700000, 'complete');

  const checkins = generateRoutineCheckins(session, '2026-11-27');
  assert.equal(checkins.length, 2);
  assert.equal(checkins[0].habitId, 'h_water');
  assert.equal(checkins[0].date, '2026-11-27');
  assert.equal(checkins[0].value, 1);
  assert.equal(checkins[1].habitId, 'h_meditate');
});
