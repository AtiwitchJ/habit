import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHabitFriction,
  computeExecutiveCapacity,
  evaluateChameleonSchedule,
  generateContextShieldLogs,
  type HabitFrictionProfile,
  type ContextProfile,
} from '../src/contextChameleon.ts';
import { evaluateStreak, type HabitRule, type LogRow } from '../src/streak.ts';

const ruleDaily: HabitRule = {
  startDate: '2026-11-20',
  target: 1,
  schedule: { type: 'daily' },
};

const sampleHabits: HabitFrictionProfile[] = [
  {
    id: 'habit-gym',
    title: 'Gym Workout & Heavy Squats',
    rule: { startDate: '2026-11-20', target: 60, schedule: { type: 'daily' } },
    friction: { executive: 3, physical: 5, inhibition: 2, spatial: 1 },
    spatialAnchor: 'gym',
    substitutions: [
      {
        targetMode: 'nomad_travel',
        substituteTitle: 'Hotel Floor Mobility & Pushups',
        substituteTarget: 15,
        substituteUnit: 'mins',
        reducedFriction: { executive: 2, physical: 2, inhibition: 2, spatial: 0 },
      },
    ],
    unsupportedModeAction: 'pause_and_shield',
  },
  {
    id: 'habit-piano',
    title: 'Play Grand Piano at Home',
    rule: ruleDaily,
    friction: { executive: 4, physical: 2, inhibition: 2, spatial: 1 },
    spatialAnchor: 'home',
    unsupportedModeAction: 'pause_and_shield',
  },
  {
    id: 'habit-read',
    title: 'Read Dense Non-Fiction',
    rule: { startDate: '2026-11-20', target: 30, schedule: { type: 'daily' } },
    friction: { executive: 5, physical: 1, inhibition: 3, spatial: 0 },
    spatialAnchor: 'ubiquitous',
    substitutions: [
      {
        targetMode: 'low_battery',
        substituteTitle: 'Read 1 Paragraph (Micro-MVA)',
        substituteTarget: 1,
        substituteUnit: 'pages',
        reducedFriction: { executive: 1, physical: 1, inhibition: 1, spatial: 0 },
      },
    ],
    unsupportedModeAction: 'scale_to_mva',
  },
  {
    id: 'habit-water',
    title: 'Drink 2L Water',
    rule: { startDate: '2026-11-20', target: 2000, schedule: { type: 'daily' } },
    friction: { executive: 1, physical: 1, inhibition: 1, spatial: 0 },
    spatialAnchor: 'ubiquitous',
    unsupportedModeAction: 'scale_to_mva',
  },
  {
    id: 'habit-restorative-tea',
    title: 'Drink Warm Herbal Electrolytes & Rest',
    rule: ruleDaily,
    friction: { executive: 1, physical: 1, inhibition: 1, spatial: 0 },
    spatialAnchor: 'ubiquitous',
    isRestorativeOnly: true,
    unsupportedModeAction: 'pause_and_shield',
  },
];

test('calculateHabitFriction produces bounded scalar score', () => {
  const lowFriction = calculateHabitFriction({ executive: 1, physical: 1, inhibition: 1, spatial: 0 });
  const highFriction = calculateHabitFriction({ executive: 5, physical: 5, inhibition: 5, spatial: 1 });

  assert.ok(lowFriction >= 1.0 && lowFriction <= 2.0);
  assert.equal(highFriction, 5.0);
});

test('computeExecutiveCapacity scales appropriately by mode', () => {
  const nominalContext: ContextProfile = { mode: 'nominal', modeReason: 'Normal', startedAtDate: '2026-11-26' };
  const sickContext: ContextProfile = { mode: 'sick_bay', modeReason: 'Flu', startedAtDate: '2026-11-26' };
  const lowBatteryContext: ContextProfile = { mode: 'low_battery', modeReason: 'Late overtime', startedAtDate: '2026-11-26' };
  const travelContext: ContextProfile = { mode: 'nomad_travel', modeReason: 'Tokyo trip', startedAtDate: '2026-11-26' };

  assert.equal(computeExecutiveCapacity(nominalContext, 100), 100);
  assert.equal(computeExecutiveCapacity(sickContext, 100), 20);
  assert.equal(computeExecutiveCapacity(lowBatteryContext, 100), 40);
  assert.equal(computeExecutiveCapacity(travelContext, 100), 55);
});

test('sick_bay mode shields high physical and executive habits, enables restorative habits', () => {
  const context: ContextProfile = {
    mode: 'sick_bay',
    modeReason: 'High fever and bedrest',
    startedAtDate: '2026-11-26',
  };

  const schedule = evaluateChameleonSchedule(sampleHabits, context, '2026-11-26');

  // Gym, Piano, and dense Reading should be paused_shielded
  const gym = schedule.habits.find((h) => h.habitId === 'habit-gym');
  const piano = schedule.habits.find((h) => h.habitId === 'habit-piano');
  const read = schedule.habits.find((h) => h.habitId === 'habit-read');
  const tea = schedule.habits.find((h) => h.habitId === 'habit-restorative-tea');

  assert.equal(gym?.status, 'paused_shielded');
  assert.equal(piano?.status, 'paused_shielded');
  assert.equal(read?.status, 'paused_shielded');
  assert.equal(tea?.status, 'active');
  assert.equal(schedule.shieldedHabitCount, 3);
  assert.equal(schedule.budget.effectiveCapacity, 20);
});

test('nomad_travel mode replaces gym with hotel mobility and shields home piano', () => {
  const context: ContextProfile = {
    mode: 'nomad_travel',
    modeReason: 'Business trip to London',
    startedAtDate: '2026-11-26',
    currentLocation: 'hotel',
  };

  const schedule = evaluateChameleonSchedule(sampleHabits, context, '2026-11-26');

  const gym = schedule.habits.find((h) => h.habitId === 'habit-gym');
  const piano = schedule.habits.find((h) => h.habitId === 'habit-piano');

  assert.equal(gym?.status, 'substituted');
  assert.equal(gym?.effectiveTitle, 'Hotel Floor Mobility & Pushups');
  assert.equal(gym?.effectiveTarget, 15);

  assert.equal(piano?.status, 'paused_shielded');
  assert.match(piano?.statusReason ?? '', /Travel Grace Shield/);
});

test('low_battery mode auto-scales heavy reading to micro-MVA', () => {
  const context: ContextProfile = {
    mode: 'low_battery',
    modeReason: 'Exhausted after 10 hours meetings',
    startedAtDate: '2026-11-26',
  };

  const schedule = evaluateChameleonSchedule(sampleHabits, context, '2026-11-26');
  const read = schedule.habits.find((h) => h.habitId === 'habit-read');

  assert.equal(read?.status, 'scaled_mva');
  assert.equal(read?.effectiveTitle, 'Read 1 Paragraph (Micro-MVA)');
  assert.equal(read?.effectiveTarget, 1);
});

test('generateContextShieldLogs generates freeze logs that preserve streaks in evaluateStreak', () => {
  const context: ContextProfile = {
    mode: 'sick_bay',
    modeReason: 'Flu',
    startedAtDate: '2026-11-22',
  };

  const schedule = evaluateChameleonSchedule(sampleHabits, context, '2026-11-22');
  const existingLogs: LogRow[] = [
    { logicalDate: '2026-11-20', kind: 'complete', value: 60 },
    { logicalDate: '2026-11-21', kind: 'complete', value: 60 },
  ];

  // Gym habit is shielded
  const freezeLogs = generateContextShieldLogs(schedule, existingLogs);
  assert.equal(freezeLogs.length > 0, true);
  assert.equal(freezeLogs[0].kind, 'freeze');
  assert.equal(freezeLogs[0].logicalDate, '2026-11-22');

  const combinedLogs = [...existingLogs, ...freezeLogs];
  const gymRule: HabitRule = { startDate: '2026-11-20', target: 60, schedule: { type: 'daily' } };

  // Evaluate streak on Nov 22: the streak should still be 2 (preserved by freeze, not broken!)
  const streak = evaluateStreak(gymRule, combinedLogs, '2026-11-22');
  assert.equal(streak.current, 2);
  assert.equal(streak.longest, 2);
});
