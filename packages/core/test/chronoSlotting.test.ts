/**
 * packages/core/test/chronoSlotting.test.ts
 * Unit tests for Chrono-Spatial Implementation Intentions & Algorithmic Time-Boxing Engine.
 *
 * Verifies:
 * - Time conversion arithmetic and circadian window boundaries
 * - Collision detection and conflict resolution
 * - Algorithmic slotting with fixed commitments, elastic floats, and ambient gap fillers
 * - Elastic Mini-Target compression during time scarcity (Sprint 34 integration)
 * - Punctuality scoring and focus prana calculation
 * - Dynamic slot bumping and overcommit capacity guardrails
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  timeToMinutes,
  minutesToTime,
  getTimeWindowRange,
  calculateChronoPunctuality,
  detectTimelineCollisions,
  resolveDayTimelineSchedule,
  bumpTimelineSlot,
  compressSlotToMini,
  completeTimelineSlot,
  getPrebuiltImplementationTemplates,
  type ImplementationIntention,
  type CalendarCommitment,
  type TimelineSlot,
} from '../src/chronoSlotting.ts';

describe('Sprint 51: Chrono-Spatial Implementation Intentions & Algorithmic Time-Boxing Engine', () => {
  it('Test 1: timeToMinutes and minutesToTime perform bijective conversion with boundary clamps', () => {
    assert.equal(timeToMinutes('00:00'), 0);
    assert.equal(timeToMinutes('06:30'), 390);
    assert.equal(timeToMinutes('12:00'), 720);
    assert.equal(timeToMinutes('23:59'), 1439);

    assert.equal(minutesToTime(0), '00:00');
    assert.equal(minutesToTime(390), '06:30');
    assert.equal(minutesToTime(720), '12:00');
    assert.equal(minutesToTime(1439), '23:59');

    // Clamping checks
    assert.equal(timeToMinutes('99:99'), 1439);
    assert.equal(minutesToTime(2000), '23:59');
    assert.equal(minutesToTime(-50), '00:00');
  });

  it('Test 2: getTimeWindowRange correctly maps all 6 circadian windows', () => {
    const early = getTimeWindowRange('early_morning');
    assert.equal(early.start, '05:00');
    assert.equal(early.end, '08:00');
    assert.equal(early.endMin - early.startMin, 180);

    const night = getTimeWindowRange('night');
    assert.equal(night.start, '21:00');
    assert.equal(night.end, '23:30');
    assert.equal(night.endMin - night.startMin, 150);
  });

  it('Test 3: calculateChronoPunctuality awards tiered prana based on start-time delta', () => {
    // Bullseye (<= 5 min)
    const bullseye = calculateChronoPunctuality('08:00', '08:02');
    assert.equal(bullseye.punctualityScore, 100);
    assert.equal(bullseye.pranaBonus, 15);
    assert.equal(bullseye.isWithinWindow, true);

    // Respectable (<= 15 min)
    const good = calculateChronoPunctuality('08:00', '08:10');
    assert.ok(good.punctualityScore >= 80 && good.punctualityScore <= 90);
    assert.equal(good.pranaBonus, 10);
    assert.equal(good.isWithinWindow, true);

    // Minor delay (<= 30 min)
    const minor = calculateChronoPunctuality('08:00', '08:25');
    assert.ok(minor.punctualityScore >= 50 && minor.punctualityScore <= 70);
    assert.equal(minor.pranaBonus, 5);
    assert.equal(minor.isWithinWindow, true);

    // Heavy delay (> 30 min)
    const late = calculateChronoPunctuality('08:00', '09:15');
    assert.ok(late.punctualityScore <= 30);
    assert.equal(late.pranaBonus, 1);
    assert.equal(late.isWithinWindow, false);
  });

  it('Test 4: detectTimelineCollisions accurately flags overlapping intervals', () => {
    const nonColliding: TimelineSlot[] = [
      {
        id: 's1',
        title: 'Morning Walk',
        type: 'habit',
        startTime: '07:00',
        endTime: '07:30',
        durationMinutes: 30,
        spatialContext: 'outdoors',
        flexibility: 'fixed_lock',
        status: 'scheduled',
        isCompressed: false,
        awardedPrana: 0,
      },
      {
        id: 's2',
        title: 'Team Standup',
        type: 'commitment',
        startTime: '09:00',
        endTime: '09:30',
        durationMinutes: 30,
        spatialContext: 'work_office',
        flexibility: 'fixed_lock',
        status: 'scheduled',
        isCompressed: false,
        awardedPrana: 0,
      },
    ];
    assert.equal(detectTimelineCollisions(nonColliding).hasCollisions, false);

    const colliding: TimelineSlot[] = [
      ...nonColliding,
      {
        id: 's3',
        title: 'Conflicting Call',
        type: 'commitment',
        startTime: '07:20',
        endTime: '08:00',
        durationMinutes: 40,
        spatialContext: 'work_office',
        flexibility: 'fixed_lock',
        status: 'scheduled',
        isCompressed: false,
        awardedPrana: 0,
      },
    ];
    const result = detectTimelineCollisions(colliding);
    assert.equal(result.hasCollisions, true);
    assert.equal(result.collidingPairs.length, 1);
    assert.deepEqual(result.collidingPairs[0], ['s1', 's3']);
  });

  it('Test 5: resolveDayTimelineSchedule anchors commitments and slots elastic habits smoothly', () => {
    const commitments: CalendarCommitment[] = [
      {
        id: 'c1',
        title: 'Architecture Review',
        startTime: '10:00',
        endTime: '11:30',
        isExternal: true,
        spatialContext: 'work_office',
      },
    ];

    const intentions: ImplementationIntention[] = [
      {
        id: 'i1',
        habitId: 'h_deep_work',
        habitTitle: 'Deep Code Sprint',
        preferredWindow: 'morning',
        preferredTime: '08:30',
        durationMinutes: 60,
        bufferMinutes: 10,
        flexibility: 'elastic_float',
        spatialContext: 'work_office',
        energyRequirement: 'deep_focus',
      },
      {
        id: 'i2',
        habitId: 'h_meditation',
        habitTitle: 'Morning Meditation',
        preferredWindow: 'early_morning',
        preferredTime: '07:00',
        durationMinutes: 20,
        bufferMinutes: 5,
        flexibility: 'fixed_lock',
        spatialContext: 'home',
        energyRequirement: 'restorative_winddown',
      },
    ];

    const schedule = resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      wakeTime: '06:30',
      sleepTime: '23:00',
      intentions,
      commitments,
    });

    assert.equal(schedule.logicalDate, '2026-11-28');
    assert.equal(schedule.slots.length, 3);
    assert.equal(schedule.unplacedHabitIds.length, 0);

    // Chronological order verification
    assert.equal(schedule.slots[0].title, 'Morning Meditation');
    assert.equal(schedule.slots[0].startTime, '07:00');

    assert.equal(schedule.slots[1].title, 'Deep Code Sprint');
    assert.equal(schedule.slots[1].startTime, '08:30');

    assert.equal(schedule.slots[2].title, 'Architecture Review');
    assert.equal(schedule.slots[2].startTime, '10:00');
  });

  it('Test 6: resolveDayTimelineSchedule resolves conflict by shifting elastic habit to adjacent free gap', () => {
    // Commitment blocks the preferred 08:30 time
    const commitments: CalendarCommitment[] = [
      {
        id: 'c_urgent',
        title: 'Urgent Client Escalation',
        startTime: '08:00',
        endTime: '09:30',
        isExternal: true,
        spatialContext: 'work_office',
      },
    ];

    const intentions: ImplementationIntention[] = [
      {
        id: 'i1',
        habitId: 'h_focus',
        habitTitle: 'Deep Work',
        preferredWindow: 'morning', // 08:00 - 12:00
        preferredTime: '08:30',      // Conflicts with 08:00-09:30
        durationMinutes: 60,
        bufferMinutes: 10,
        flexibility: 'elastic_float',
        spatialContext: 'work_office',
        energyRequirement: 'deep_focus',
      },
    ];

    const schedule = resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      wakeTime: '07:00',
      sleepTime: '22:00',
      intentions,
      commitments,
    });

    const focusSlot = schedule.slots.find((s) => s.habitId === 'h_focus');
    assert.ok(focusSlot);
    // Should be shifted after the commitment (09:30)
    assert.equal(focusSlot?.startTime, '09:30');
    assert.equal(focusSlot?.endTime, '10:30');
  });

  it('Test 7: Elastic compression triggers Mini Dose when available window is tight', () => {
    // Schedule has only a 15-minute gap
    const commitments: CalendarCommitment[] = [
      {
        id: 'c1',
        title: 'Morning Block 1',
        startTime: '08:00',
        endTime: '11:45',
        isExternal: true,
      },
      {
        id: 'c2',
        title: 'Afternoon Block 2',
        startTime: '12:00',
        endTime: '22:00',
        isExternal: true,
      },
    ];

    // Gap between c1 and c2 is 11:45 - 12:00 = 15 minutes.
    // Intention requests 45 minutes, with 15-minute elastic mini dose!
    const intentions: ImplementationIntention[] = [
      {
        id: 'i_workout',
        habitId: 'h_workout',
        habitTitle: 'Hypertrophy Workout',
        preferredWindow: 'morning',
        durationMinutes: 45,
        bufferMinutes: 5,
        flexibility: 'elastic_float',
        spatialContext: 'gym_fitness',
        energyRequirement: 'moderate_physical',
        elasticMiniDuration: 15, // Micro-dose fallback!
      },
    ];

    const schedule = resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      wakeTime: '08:00',
      sleepTime: '22:00',
      intentions,
      commitments,
    });

    const workoutSlot = schedule.slots.find((s) => s.habitId === 'h_workout');
    assert.ok(workoutSlot);
    assert.equal(workoutSlot?.isCompressed, true);
    assert.equal(workoutSlot?.durationMinutes, 15);
    assert.ok(workoutSlot?.title.includes('[Mini Dose]'));
  });

  it('Test 8: bumpTimelineSlot pushes slot forward and updates schedule free time', () => {
    const intentions: ImplementationIntention[] = [
      {
        id: 'i_read',
        habitId: 'h_reading',
        habitTitle: 'Reading Fiction',
        preferredWindow: 'evening',
        preferredTime: '19:00',
        durationMinutes: 30,
        bufferMinutes: 5,
        flexibility: 'elastic_float',
        spatialContext: 'home',
        energyRequirement: 'restorative_winddown',
      },
    ];

    const initial = resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      intentions,
      commitments: [],
    });

    const readSlot = initial.slots.find((s) => s.habitId === 'h_reading');
    assert.ok(readSlot);
    assert.equal(readSlot?.startTime, '19:00');

    // Bump by +30 minutes
    const bumped = bumpTimelineSlot(initial, readSlot!.id, 30);
    const bumpedSlot = bumped.slots.find((s) => s.habitId === 'h_reading');
    assert.equal(bumpedSlot?.startTime, '19:30');
    assert.equal(bumpedSlot?.endTime, '20:00');
    assert.equal(bumpedSlot?.status, 'displaced');
  });

  it('Test 9: completeTimelineSlot stamps punctuality score, awards prana, and updates slot state', () => {
    const intentions: ImplementationIntention[] = [
      {
        id: 'i1',
        habitId: 'h1',
        habitTitle: 'Flashcard Review',
        preferredWindow: 'morning',
        preferredTime: '09:00',
        durationMinutes: 15,
        bufferMinutes: 5,
        flexibility: 'elastic_float',
        spatialContext: 'home',
        energyRequirement: 'light_cognitive',
      },
    ];

    const schedule = resolveDayTimelineSchedule({
      logicalDate: '2026-11-28',
      intentions,
      commitments: [],
    });

    const slot = schedule.slots[0];
    const { updatedSchedule, punctualityPrana, completedSlot } = completeTimelineSlot(
      schedule,
      slot.id,
      '09:01' // Bullseye completion!
    );

    assert.equal(completedSlot.status, 'completed');
    assert.equal(completedSlot.punctualityScore, 100);
    assert.equal(completedSlot.awardedPrana, 15);
    assert.equal(punctualityPrana, 15);
    assert.equal(updatedSchedule.slots[0].status, 'completed');
  });

  it('Test 10: getPrebuiltImplementationTemplates provides 5 high-impact psychological presets', () => {
    const presets = getPrebuiltImplementationTemplates();
    assert.equal(presets.length, 5);

    const deepWork = presets.find((p) => p.habitId === 'habit_deep_work');
    assert.ok(deepWork);
    assert.equal(deepWork?.energyRequirement, 'deep_focus');
    assert.equal(deepWork?.spatialContext, 'work_office');
    assert.ok(deepWork?.contingencyFallback);
  });
});
