// packages/core/test/ambientWidget.test.ts
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePendingHabitBadge,
  generateWidgetPayload,
  applyOptimisticWidgetCheckIn,
  validateWidgetPayloadSize,
  formatLiveActivityRemainingTime,
  createLiveActivityTimerState,
  getPrebuiltWidgetConfigs,
  type WidgetHabitItem,
  type AmbientWidgetPayload,
  type WidgetCheckInAction,
} from '../src/ambientWidget.ts';
import type { HabitRecord, LogRecord } from '../src/repo.ts';
import type { LogicalDate } from '../src/logical-date.ts';

describe('Sprint 47: Zero-Friction Ambient System Integration & Quick-Logging Engine', () => {
  const today: LogicalDate = '2026-11-27' as LogicalDate;

  const sampleHabits: HabitRecord[] = [
    {
      id: 'h_water',
      name: 'Drink Water',
      kind: 'quantitative',
      target: 2000,
      step: 250,
      unit: 'ml',
      icon: '💧',
      color: 'blue',
      startDate: '2026-11-01' as LogicalDate,
      order: 1,
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'h_meditate',
      name: 'Mindful Meditation',
      kind: 'boolean',
      target: 1,
      step: 1,
      unit: 'times',
      icon: '🧘',
      color: 'purple',
      startDate: '2026-11-01' as LogicalDate,
      order: 2,
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'h_read',
      name: 'Read Philosophy',
      kind: 'quantitative',
      target: 20,
      step: 5,
      unit: 'pages',
      icon: '📖',
      color: 'yellow',
      startDate: '2026-11-01' as LogicalDate,
      order: 3,
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'h_future',
      name: 'Future Marathon Prep',
      kind: 'boolean',
      target: 1,
      step: 1,
      startDate: '2026-12-01' as LogicalDate, // In the future
      order: 4,
      createdAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'h_archived',
      name: 'Old Archived Habit',
      kind: 'boolean',
      target: 1,
      step: 1,
      startDate: '2026-11-01' as LogicalDate,
      archivedAt: '2026-11-20T00:00:00Z',
      order: 5,
      createdAt: '2026-11-01T00:00:00Z',
    },
  ];

  const sampleLogs: LogRecord[] = [
    {
      id: 'l_water_1',
      habitId: 'h_water',
      logicalDate: today,
      kind: 'complete',
      value: 1000,
      occurredAt: '2026-11-27T08:00:00Z',
      isRetroactive: false,
      createdAt: '2026-11-27T08:00:00Z',
    },
    {
      id: 'l_meditate_1',
      habitId: 'h_meditate',
      logicalDate: today,
      kind: 'complete',
      value: 1,
      occurredAt: '2026-11-27T07:30:00Z',
      isRetroactive: false,
      createdAt: '2026-11-27T07:30:00Z',
    },
  ];

  const streaksMap: Record<string, number> = {
    h_water: 14,
    h_meditate: 21,
    h_read: 7,
  };

  it('Test 1: calculatePendingHabitBadge accurately filters active habits and computes pending count', () => {
    // h_meditate is complete (1/1)
    // h_water is incomplete (1000/2000)
    // h_read has no logs (0/20)
    // h_future is skipped (startDate > today)
    // h_archived is skipped (archivedAt)
    // Total active = 3, completed = 1, pending = 2
    const badge = calculatePendingHabitBadge(sampleHabits, sampleLogs, today);
    assert.equal(badge, 2, 'Pending badge count should be 2 (water & read)');

    // When all are completed
    const fullLogs: LogRecord[] = [
      ...sampleLogs,
      {
        id: 'l_water_2',
        habitId: 'h_water',
        logicalDate: today,
        kind: 'complete',
        value: 1000,
        occurredAt: '2026-11-27T12:00:00Z',
        isRetroactive: false,
        createdAt: '2026-11-27T12:00:00Z',
      },
      {
        id: 'l_read_1',
        habitId: 'h_read',
        logicalDate: today,
        kind: 'complete',
        value: 20,
        occurredAt: '2026-11-27T13:00:00Z',
        isRetroactive: false,
        createdAt: '2026-11-27T13:00:00Z',
      },
    ];
    const zeroBadge = calculatePendingHabitBadge(sampleHabits, fullLogs, today);
    assert.equal(zeroBadge, 0, 'Badge count should be 0 when all active habits are done');
  });

  it('Test 2: generateWidgetPayload builds a valid compact snapshot under 4KB', () => {
    const payload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);

    assert.equal(payload.version, 1);
    assert.equal(payload.logicalDate, today);
    assert.equal(payload.totalHabits, 3);
    assert.equal(payload.completedHabits, 1);
    assert.equal(payload.pendingHabits, 2);
    assert.equal(payload.progressPercent, 33); // 1 / 3 = 33%
    assert.equal(payload.badgeCount, 2);
    assert.equal(payload.habits.length, 3);

    // Verify ordering
    assert.equal(payload.habits[0].id, 'h_water');
    assert.equal(payload.habits[1].id, 'h_meditate');
    assert.equal(payload.habits[2].id, 'h_read');

    // Verify properties
    assert.equal(payload.habits[0].currentValue, 1000);
    assert.equal(payload.habits[0].isCompleted, false);
    assert.equal(payload.habits[0].stepAmount, 250);
    assert.equal(payload.habits[1].isCompleted, true);
    assert.equal(payload.habits[1].streakCount, 21);

    // Verify size under 4KB
    const validation = validateWidgetPayloadSize(payload);
    assert.equal(validation.isValid, true);
    assert.ok(validation.sizeBytes < 4096, `Payload size ${validation.sizeBytes} must be < 4096 bytes`);
  });

  it('Test 3: applyOptimisticWidgetCheckIn updates state instantaneously and generates valid LogRecord', () => {
    const initialPayload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);
    assert.equal(initialPayload.habits[2].isCompleted, false);
    assert.equal(initialPayload.habits[2].currentValue, 0);

    const action: WidgetCheckInAction = {
      habitId: 'h_read',
      logicalDate: today,
      amount: 20, // completes the habit (target = 20)
      note: 'Quick check-in from Lock Screen Widget',
      origin: 'widget_lockscreen',
    };

    const { updatedPayload, createdLog } = applyOptimisticWidgetCheckIn(initialPayload, action);

    // Check updated habit
    const readHabit = updatedPayload.habits.find((h) => h.id === 'h_read')!;
    assert.equal(readHabit.currentValue, 20);
    assert.equal(readHabit.isCompleted, true);
    assert.equal(readHabit.streakCount, 8); // Incremented from 7 to 8 upon completion!

    // Check payload summary metrics
    assert.equal(updatedPayload.completedHabits, 2);
    assert.equal(updatedPayload.pendingHabits, 1);
    assert.equal(updatedPayload.progressPercent, 67); // 2 / 3 = 67%
    assert.equal(updatedPayload.badgeCount, 1);

    // Check generated LogRecord
    assert.ok(createdLog.id.length > 10);
    assert.equal(createdLog.habitId, 'h_read');
    assert.equal(createdLog.value, 20);
    assert.equal(createdLog.logicalDate, today);
    assert.equal(createdLog.note, 'Quick check-in from Lock Screen Widget');
    assert.equal(createdLog.isRetroactive, false);
  });

  it('Test 4: applyOptimisticWidgetCheckIn throws Error when habit does not exist', () => {
    const payload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);
    const invalidAction: WidgetCheckInAction = {
      habitId: 'non_existent_habit',
      logicalDate: today,
    };

    assert.throws(
      () => applyOptimisticWidgetCheckIn(payload, invalidAction),
      /Habit not found in widget payload: non_existent_habit/
    );
  });

  it('Test 5: partial step check-in does not trigger completion or streak bump prematurely', () => {
    const initialPayload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);
    // h_water currently has 1000/2000
    const partialAction: WidgetCheckInAction = {
      habitId: 'h_water',
      logicalDate: today,
      amount: 250, // step is 250 -> 1250 / 2000
      origin: 'dynamic_island',
    };

    const { updatedPayload } = applyOptimisticWidgetCheckIn(initialPayload, partialAction);
    const waterHabit = updatedPayload.habits.find((h) => h.id === 'h_water')!;

    assert.equal(waterHabit.currentValue, 1250);
    assert.equal(waterHabit.isCompleted, false);
    assert.equal(waterHabit.streakCount, 14, 'Streak must not increment before target is met');
    assert.equal(updatedPayload.completedHabits, 1);
  });

  it('Test 6: validateWidgetPayloadSize warns when payload exceeds custom budget', () => {
    const payload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);
    // Test with an artificially tiny budget
    const tinyValidation = validateWidgetPayloadSize(payload, 100);
    assert.equal(tinyValidation.isValid, false);
    assert.ok(tinyValidation.warning?.includes('exceeds budget'));

    // Test with standard 4KB budget
    const normalValidation = validateWidgetPayloadSize(payload, 4096);
    assert.equal(normalValidation.isValid, true);
    assert.equal(normalValidation.warning, undefined);
  });

  it('Test 7: Live Activity timer state formatting and embedding', () => {
    const timerState = createLiveActivityTimerState(
      { id: 'h_meditate', name: 'Mindful Meditation', icon: '🧘' },
      15 // 15 minutes
    );

    assert.equal(timerState.habitId, 'h_meditate');
    assert.equal(timerState.targetSeconds, 900);
    assert.equal(timerState.isRunning, true);
    assert.ok(timerState.startedAt);
    assert.ok(timerState.estimatedEndAt);

    // Test time formatting helper
    assert.equal(formatLiveActivityRemainingTime(900), '15:00');
    assert.equal(formatLiveActivityRemainingTime(65), '01:05');
    assert.equal(formatLiveActivityRemainingTime(0), '00:00');
    assert.equal(formatLiveActivityRemainingTime(3665), '01:01:05');

    // Embed in payload
    const payloadWithTimer = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today, timerState);
    assert.ok(payloadWithTimer.activeTimer);
    assert.equal(payloadWithTimer.activeTimer?.habitName, 'Mindful Meditation');
    assert.equal(payloadWithTimer.activeTimer?.targetSeconds, 900);
  });

  it('Test 8: Empty active habits list handles division by zero safely', () => {
    const emptyPayload = generateWidgetPayload([], [], {}, today);
    assert.equal(emptyPayload.totalHabits, 0);
    assert.equal(emptyPayload.completedHabits, 0);
    assert.equal(emptyPayload.pendingHabits, 0);
    assert.equal(emptyPayload.progressPercent, 100, 'Empty list should default to 100% progress');
    assert.equal(emptyPayload.badgeCount, 0);
  });

  it('Test 9: Multi-step check-in accumulates correctly across multiple calls', () => {
    let payload = generateWidgetPayload(sampleHabits, sampleLogs, streaksMap, today);
    // water currently at 1000/2000
    // add 250 -> 1250
    payload = applyOptimisticWidgetCheckIn(payload, { habitId: 'h_water', logicalDate: today, amount: 250 }).updatedPayload;
    // add 250 -> 1500
    payload = applyOptimisticWidgetCheckIn(payload, { habitId: 'h_water', logicalDate: today, amount: 250 }).updatedPayload;
    // add 500 -> 2000 (completes!)
    const finalResult = applyOptimisticWidgetCheckIn(payload, { habitId: 'h_water', logicalDate: today, amount: 500 });

    const water = finalResult.updatedPayload.habits.find((h) => h.id === 'h_water')!;
    assert.equal(water.currentValue, 2000);
    assert.equal(water.isCompleted, true);
    assert.equal(water.streakCount, 15); // Bumped from 14 to 15!
    assert.equal(finalResult.updatedPayload.completedHabits, 2);
  });

  it('Test 10: getPrebuiltWidgetConfigs returns the 5 core form factors with interactive flags', () => {
    const configs = getPrebuiltWidgetConfigs();
    assert.equal(configs.length, 5);
    const families = configs.map((c) => c.family);
    assert.ok(families.includes('accessoryCircular'));
    assert.ok(families.includes('accessoryRectangular'));
    assert.ok(families.includes('dynamicIsland'));
    assert.ok(families.includes('systemMedium'));
    assert.ok(families.includes('desktopHud'));

    configs.forEach((c) => {
      assert.ok(c.title.length > 0);
      assert.ok(c.maxHabitsDisplay >= 1);
      assert.equal(c.interactiveSupported, true);
    });
  });
});
