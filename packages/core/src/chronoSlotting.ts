/**
 * packages/core/src/chronoSlotting.ts
 * Pure TypeScript domain logic for Chrono-Spatial Implementation Intentions & Algorithmic Time-Boxing.
 *
 * Reverse-Engineered & Advanced from:
 * - Structured (Visual Day Planner): Vertical timeline, haptic ticking, visual time-block cards
 * - Reclaim.ai: Algorithmic defensive scheduling, flexible floating habits vs fixed commitments
 * - Sunsama / Akiflow: Daily time-boxing, capacity planning & workload guardrails
 * - Dr. Peter Gollwitzer's Implementation Intentions ("When & Where" cue conditioning)
 * - Dr. Satchin Panda's Circadian Rhythm & Chronobiology Energy Matching
 */

import type { LogicalDate } from './logical-date.ts';

export type TimeWindow =
  | 'early_morning'  // 05:00 - 08:00 (Cortisol awakening, solitude, reflection)
  | 'morning'        // 08:00 - 12:00 (Peak cognitive alertness, deep work, heavy focus)
  | 'midday'         // 12:00 - 14:00 (Nourishment, social reset, post-prandial transition)
  | 'afternoon'      // 14:00 - 18:00 (Reaction time, physical motor coordination, collaborative work)
  | 'evening'        // 18:00 - 21:00 (Decompression, family, restorative movement, reading)
  | 'night';         // 21:00 - 23:30 (Melatonin surge, sleep hygiene, digital sunset)

export type SpatialContext =
  | 'home'
  | 'work_office'
  | 'gym_fitness'
  | 'outdoors'
  | 'transit'
  | 'digital_anywhere';

export type EnergyTier =
  | 'deep_focus'          // Demands high prefrontal cortex bandwidth (e.g. coding, writing, studying)
  | 'moderate_physical'   // Cardiovascular or strength strain (e.g. running, weight lifting)
  | 'light_cognitive'     // Routine low-friction tasks (e.g. journaling, reviewing flashcards)
  | 'restorative_winddown'; // Parasympathetic down-regulation (e.g. meditation, breathwork, stretching)

export type SlotFlexibility =
  | 'fixed_lock'     // Hard appointment (cannot be moved; e.g. 07:00 flight, 09:00 standup, doctor visit)
  | 'elastic_float'  // Preferred target window, but algorithm can shift or compress within free slots
  | 'ambient_gap';   // Micro-habit (5-15 min) that dynamically fills any idle calendar buffer

export interface ImplementationIntention {
  id: string;
  habitId: string;
  habitTitle: string;
  preferredWindow: TimeWindow;
  preferredTime?: string;      // "HH:MM" 24h format (e.g. "07:30")
  durationMinutes: number;    // Standard target duration (e.g. 30)
  bufferMinutes: number;      // Friction padding (e.g. 5-15 min)
  flexibility: SlotFlexibility;
  spatialContext: SpatialContext;
  energyRequirement: EnergyTier;
  elasticMiniDuration?: number; // Mini target if time is compressed (Sprint 34 integration, e.g. 10m)
  contingencyFallback?: string; // If-Then contingency plan (Sprint 40 integration)
}

export interface CalendarCommitment {
  id: string;
  title: string;
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  isExternal: boolean;
  spatialContext?: SpatialContext;
}

export interface TimelineSlot {
  id: string;
  habitId?: string;
  commitmentId?: string;
  title: string;
  type: 'habit' | 'commitment' | 'buffer' | 'deload_rest';
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  durationMinutes: number;
  spatialContext: SpatialContext;
  energyRequirement?: EnergyTier;
  flexibility: SlotFlexibility;
  status: 'scheduled' | 'in_progress' | 'completed' | 'displaced' | 'compressed';
  isCompressed: boolean;
  punctualityScore?: number; // 0 - 100
  awardedPrana: number;
  originalScheduledStart?: string;
}

export interface DayTimelineSchedule {
  logicalDate: LogicalDate;
  wakeTime: string;      // "HH:MM" (default "06:30")
  sleepTime: string;     // "HH:MM" (default "23:00")
  slots: TimelineSlot[];
  wakingMinutes: number;
  scheduledMinutes: number;
  freeMinutes: number;
  overcommitRatio: number; // scheduledMinutes / wakingMinutes (0.0 to 1.0+)
  isOvercommitted: boolean; // overcommitRatio > 0.85
  unplacedHabitIds: string[];
}

/**
 * Converts "HH:MM" string to minutes from midnight (0 - 1439).
 */
export function timeToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return 0;
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  if (isNaN(hours) || isNaN(minutes)) return 0;
  return Math.min(1439, Math.max(0, hours * 60 + minutes));
}

/**
 * Converts minutes from midnight to "HH:MM" string.
 */
export function minutesToTime(minutes: number): string {
  const clamped = Math.min(1439, Math.max(0, Math.floor(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Canonical window definitions based on circadian science.
 */
export function getTimeWindowRange(window: TimeWindow): { start: string; end: string; startMin: number; endMin: number } {
  switch (window) {
    case 'early_morning':
      return { start: '05:00', end: '08:00', startMin: 300, endMin: 480 };
    case 'morning':
      return { start: '08:00', end: '12:00', startMin: 480, endMin: 720 };
    case 'midday':
      return { start: '12:00', end: '14:00', startMin: 720, endMin: 840 };
    case 'afternoon':
      return { start: '14:00', end: '18:00', startMin: 840, endMin: 1080 };
    case 'evening':
      return { start: '18:00', end: '21:00', startMin: 1080, endMin: 1260 };
    case 'night':
      return { start: '21:00', end: '23:30', startMin: 1260, endMin: 1410 };
  }
}

/**
 * Calculates punctuality score and focus prana bonus based on adherence to scheduled start time.
 */
export function calculateChronoPunctuality(
  scheduledStart: string,
  actualStart: string
): { punctualityScore: number; pranaBonus: number; isWithinWindow: boolean; deltaMinutes: number } {
  const schedMin = timeToMinutes(scheduledStart);
  const actMin = timeToMinutes(actualStart);
  const delta = Math.abs(actMin - schedMin);

  let punctualityScore: number;
  let pranaBonus: number;
  let isWithinWindow: boolean;

  if (delta <= 5) {
    // Bullseye punctuality (within 5 minutes)
    punctualityScore = 100;
    pranaBonus = 15;
    isWithinWindow = true;
  } else if (delta <= 15) {
    // Respectable window adherence
    punctualityScore = Math.round(100 - (delta - 5) * 2.5); // 75 - 97.5
    pranaBonus = 10;
    isWithinWindow = true;
  } else if (delta <= 30) {
    // Minor slippage but committed
    punctualityScore = Math.max(50, 75 - (delta - 15) * 1.6);
    pranaBonus = 5;
    isWithinWindow = true;
  } else {
    // Substantial delay, minimal grace score
    punctualityScore = Math.max(10, 50 - (delta - 30) * 0.5);
    pranaBonus = 1;
    isWithinWindow = false;
  }

  return { punctualityScore, pranaBonus, isWithinWindow, deltaMinutes: actMin - schedMin };
}

/**
 * Detects if any overlapping or colliding time blocks exist in a list of slots.
 */
export function detectTimelineCollisions(slots: TimelineSlot[]): {
  hasCollisions: boolean;
  collidingPairs: [string, string][];
} {
  const activeSlots = slots.filter((s) => s.type !== 'buffer');
  const collidingPairs: [string, string][] = [];

  for (let i = 0; i < activeSlots.length; i++) {
    const aStart = timeToMinutes(activeSlots[i].startTime);
    const aEnd = timeToMinutes(activeSlots[i].endTime);

    for (let j = i + 1; j < activeSlots.length; j++) {
      const bStart = timeToMinutes(activeSlots[j].startTime);
      const bEnd = timeToMinutes(activeSlots[j].endTime);

      if (Math.max(aStart, bStart) < Math.min(aEnd, bEnd)) {
        collidingPairs.push([activeSlots[i].id, activeSlots[j].id]);
      }
    }
  }

  return {
    hasCollisions: collidingPairs.length > 0,
    collidingPairs,
  };
}

/**
 * Core Algorithm: Resolves and builds an optimal Day Timeline Schedule.
 * 1. Anchors all external commitments & fixed locked habits.
 * 2. Sorts elastic float habits by preferred window and energy constraints.
 * 3. Identifies free gap intervals and dynamically slots habits with buffer padding.
 * 4. Compresses habits to their Elastic Mini target if free window is restricted.
 * 5. Computes overall capacity and overcommitment guardrail indices.
 */
export function resolveDayTimelineSchedule(params: {
  logicalDate: LogicalDate;
  wakeTime?: string;
  sleepTime?: string;
  intentions: ImplementationIntention[];
  commitments: CalendarCommitment[];
  defaultBufferMinutes?: number;
}): DayTimelineSchedule {
  const wakeTime = params.wakeTime || '06:30';
  const sleepTime = params.sleepTime || '23:00';
  const defaultBuffer = Math.max(0, params.defaultBufferMinutes ?? 10);

  const wakeMin = timeToMinutes(wakeTime);
  const sleepMin = timeToMinutes(sleepTime);
  const wakingMinutes = Math.max(60, sleepMin - wakeMin);

  const slots: TimelineSlot[] = [];
  const unplacedHabitIds: string[] = [];

  // Step 1: Place commitments as fixed blocks
  for (const c of params.commitments) {
    const cStart = timeToMinutes(c.startTime);
    const cEnd = timeToMinutes(c.endTime);
    if (cEnd <= cStart) continue;

    slots.push({
      id: `comm_${c.id}`,
      commitmentId: c.id,
      title: c.title,
      type: 'commitment',
      startTime: minutesToTime(cStart),
      endTime: minutesToTime(cEnd),
      durationMinutes: cEnd - cStart,
      spatialContext: c.spatialContext || 'work_office',
      flexibility: 'fixed_lock',
      status: 'scheduled',
      isCompressed: false,
      awardedPrana: 0,
    });
  }

  // Step 2: Separate fixed locked habits vs elastic / ambient habits
  const fixedHabits = params.intentions.filter((i) => i.flexibility === 'fixed_lock');
  const elasticHabits = params.intentions.filter((i) => i.flexibility === 'elastic_float');
  const ambientHabits = params.intentions.filter((i) => i.flexibility === 'ambient_gap');

  // Place fixed habits
  for (const h of fixedHabits) {
    const startStr = h.preferredTime || getTimeWindowRange(h.preferredWindow).start;
    const hStart = timeToMinutes(startStr);
    const hEnd = hStart + h.durationMinutes;

    slots.push({
      id: `slot_${h.id}`,
      habitId: h.habitId,
      title: h.habitTitle,
      type: 'habit',
      startTime: minutesToTime(hStart),
      endTime: minutesToTime(hEnd),
      durationMinutes: h.durationMinutes,
      spatialContext: h.spatialContext,
      energyRequirement: h.energyRequirement,
      flexibility: 'fixed_lock',
      status: 'scheduled',
      isCompressed: false,
      awardedPrana: 0,
      originalScheduledStart: minutesToTime(hStart),
    });
  }

  // Helper to get all occupied intervals (sorted by start time)
  function getOccupiedIntervals(): { start: number; end: number }[] {
    return slots
      .filter((s) => s.type !== 'buffer')
      .map((s) => ({
        start: timeToMinutes(s.startTime),
        end: timeToMinutes(s.endTime),
      }))
      .sort((a, b) => a.start - b.start);
  }

  // Helper to find free gaps in [wakeMin, sleepMin]
  function getFreeGaps(): { start: number; end: number; duration: number }[] {
    const occupied = getOccupiedIntervals();
    const gaps: { start: number; end: number; duration: number }[] = [];
    let current = wakeMin;

    for (const occ of occupied) {
      if (occ.start > current) {
        gaps.push({ start: current, end: occ.start, duration: occ.start - current });
      }
      current = Math.max(current, occ.end);
    }

    if (current < sleepMin) {
      gaps.push({ start: current, end: sleepMin, duration: sleepMin - current });
    }

    return gaps;
  }

  // Helper to check if [s, e] is completely free
  function isIntervalFree(s: number, e: number): boolean {
    const occupied = getOccupiedIntervals();
    for (const occ of occupied) {
      if (Math.max(s, occ.start) < Math.min(e, occ.end)) {
        return false;
      }
    }
    return true;
  }

  // Step 3: Slot Elastic Float Habits
  for (const h of elasticHabits) {
    const window = getTimeWindowRange(h.preferredWindow);
    const targetDuration = h.durationMinutes;
    const miniDuration = h.elasticMiniDuration || Math.max(5, Math.floor(targetDuration / 2));
    const prefStartMin = h.preferredTime ? timeToMinutes(h.preferredTime) : window.startMin;

    let placed = false;

    // Strategy 3A: Try exact preferred time if available
    if (prefStartMin >= wakeMin && prefStartMin + targetDuration <= sleepMin) {
      if (isIntervalFree(prefStartMin, prefStartMin + targetDuration)) {
        slots.push({
          id: `slot_${h.id}`,
          habitId: h.habitId,
          title: h.habitTitle,
          type: 'habit',
          startTime: minutesToTime(prefStartMin),
          endTime: minutesToTime(prefStartMin + targetDuration),
          durationMinutes: targetDuration,
          spatialContext: h.spatialContext,
          energyRequirement: h.energyRequirement,
          flexibility: 'elastic_float',
          status: 'scheduled',
          isCompressed: false,
          awardedPrana: 0,
          originalScheduledStart: minutesToTime(prefStartMin),
        });
        placed = true;
      }
    }

    // Strategy 3B: Search within preferred circadian window
    if (!placed) {
      const freeGaps = getFreeGaps();
      // First try to find a gap inside the window with full duration
      for (const gap of freeGaps) {
        const effectiveStart = Math.max(gap.start, window.startMin);
        const effectiveEnd = Math.min(gap.end, window.endMin);

        if (effectiveEnd - effectiveStart >= targetDuration) {
          slots.push({
            id: `slot_${h.id}`,
            habitId: h.habitId,
            title: h.habitTitle,
            type: 'habit',
            startTime: minutesToTime(effectiveStart),
            endTime: minutesToTime(effectiveStart + targetDuration),
            durationMinutes: targetDuration,
            spatialContext: h.spatialContext,
            energyRequirement: h.energyRequirement,
            flexibility: 'elastic_float',
            status: 'scheduled',
            isCompressed: false,
            awardedPrana: 0,
            originalScheduledStart: minutesToTime(prefStartMin),
          });
          placed = true;
          break;
        }
      }
    }

    // Strategy 3C: Try nearest free gap outside preferred window (full duration)
    if (!placed) {
      const freeGaps = getFreeGaps().filter((g) => g.duration >= targetDuration);
      if (freeGaps.length > 0) {
        // Sort by proximity to preferred window center
        const windowCenter = (window.startMin + window.endMin) / 2;
        freeGaps.sort((a, b) => Math.abs(a.start - windowCenter) - Math.abs(b.start - windowCenter));

        const chosenGap = freeGaps[0];
        slots.push({
          id: `slot_${h.id}`,
          habitId: h.habitId,
          title: h.habitTitle,
          type: 'habit',
          startTime: minutesToTime(chosenGap.start),
          endTime: minutesToTime(chosenGap.start + targetDuration),
          durationMinutes: targetDuration,
          spatialContext: h.spatialContext,
          energyRequirement: h.energyRequirement,
          flexibility: 'elastic_float',
          status: 'displaced',
          isCompressed: false,
          awardedPrana: 0,
          originalScheduledStart: minutesToTime(prefStartMin),
        });
        placed = true;
      }
    }

    // Strategy 3D: Elastic Compression to Mini Target (Sprint 34 Elastic Habit Integration)
    if (!placed) {
      const freeGaps = getFreeGaps().filter((g) => g.duration >= miniDuration);
      if (freeGaps.length > 0) {
        const chosenGap = freeGaps[0];
        slots.push({
          id: `slot_${h.id}`,
          habitId: h.habitId,
          title: `${h.habitTitle} [Mini Dose]`,
          type: 'habit',
          startTime: minutesToTime(chosenGap.start),
          endTime: minutesToTime(chosenGap.start + miniDuration),
          durationMinutes: miniDuration,
          spatialContext: h.spatialContext,
          energyRequirement: h.energyRequirement,
          flexibility: 'elastic_float',
          status: 'compressed',
          isCompressed: true,
          awardedPrana: 0,
          originalScheduledStart: minutesToTime(prefStartMin),
        });
        placed = true;
      }
    }

    if (!placed) {
      unplacedHabitIds.push(h.habitId);
    }
  }

  // Step 4: Ambient Gap Fillers (Fit micro-habits into small residual spaces)
  for (const h of ambientHabits) {
    const reqMin = h.durationMinutes;
    const freeGaps = getFreeGaps().filter((g) => g.duration >= reqMin);

    if (freeGaps.length > 0) {
      const chosenGap = freeGaps[0];
      slots.push({
        id: `slot_${h.id}`,
        habitId: h.habitId,
        title: h.habitTitle,
        type: 'habit',
        startTime: minutesToTime(chosenGap.start),
        endTime: minutesToTime(chosenGap.start + reqMin),
        durationMinutes: reqMin,
        spatialContext: h.spatialContext,
        energyRequirement: h.energyRequirement,
        flexibility: 'ambient_gap',
        status: 'scheduled',
        isCompressed: false,
        awardedPrana: 0,
      });
    } else {
      unplacedHabitIds.push(h.habitId);
    }
  }

  // Sort slots chronologically
  slots.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  // Compute workload statistics
  const scheduledMinutes = slots.reduce((sum, s) => sum + s.durationMinutes, 0);
  const freeMinutes = Math.max(0, wakingMinutes - scheduledMinutes);
  const overcommitRatio = Math.round((scheduledMinutes / wakingMinutes) * 100) / 100;
  const isOvercommitted = overcommitRatio > 0.85;

  return {
    logicalDate: params.logicalDate,
    wakeTime,
    sleepTime,
    slots,
    wakingMinutes,
    scheduledMinutes,
    freeMinutes,
    overcommitRatio,
    isOvercommitted,
    unplacedHabitIds,
  };
}

/**
 * Bumps a scheduled slot by deltaMinutes (e.g. +15m) and shifts subsequent elastic slots if needed.
 */
export function bumpTimelineSlot(
  schedule: DayTimelineSchedule,
  slotId: string,
  deltaMinutes: number
): DayTimelineSchedule {
  const targetIndex = schedule.slots.findIndex((s) => s.id === slotId);
  if (targetIndex === -1) return schedule;

  const target = schedule.slots[targetIndex];
  if (target.flexibility === 'fixed_lock') return schedule; // Fixed locks cannot be bumped

  const currentStart = timeToMinutes(target.startTime);
  const newStart = Math.max(timeToMinutes(schedule.wakeTime), currentStart + deltaMinutes);
  const newEnd = newStart + target.durationMinutes;

  if (newEnd > timeToMinutes(schedule.sleepTime)) return schedule; // Cannot push past bedtime

  const updatedSlots = [...schedule.slots];
  updatedSlots[targetIndex] = {
    ...target,
    startTime: minutesToTime(newStart),
    endTime: minutesToTime(newEnd),
    status: 'displaced',
  };

  // Re-sort
  updatedSlots.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const scheduledMinutes = updatedSlots.reduce((sum, s) => sum + s.durationMinutes, 0);
  const freeMinutes = Math.max(0, schedule.wakingMinutes - scheduledMinutes);

  return {
    ...schedule,
    slots: updatedSlots,
    scheduledMinutes,
    freeMinutes,
  };
}

/**
 * Compresses an elastic slot to its mini target duration (Sprint 34 Elastic Habit).
 */
export function compressSlotToMini(
  schedule: DayTimelineSchedule,
  slotId: string
): DayTimelineSchedule {
  const targetIndex = schedule.slots.findIndex((s) => s.id === slotId);
  if (targetIndex === -1) return schedule;

  const target = schedule.slots[targetIndex];
  if (target.isCompressed || target.type !== 'habit') return schedule;

  const miniDuration = Math.max(5, Math.floor(target.durationMinutes / 2));
  const startMin = timeToMinutes(target.startTime);
  const newEndMin = startMin + miniDuration;

  const updatedSlots = [...schedule.slots];
  updatedSlots[targetIndex] = {
    ...target,
    title: target.title.includes('[Mini Dose]') ? target.title : `${target.title} [Mini Dose]`,
    durationMinutes: miniDuration,
    endTime: minutesToTime(newEndMin),
    isCompressed: true,
    status: 'compressed',
  };

  const scheduledMinutes = updatedSlots.reduce((sum, s) => sum + s.durationMinutes, 0);
  const freeMinutes = Math.max(0, schedule.wakingMinutes - scheduledMinutes);

  return {
    ...schedule,
    slots: updatedSlots,
    scheduledMinutes,
    freeMinutes,
    overcommitRatio: Math.round((scheduledMinutes / schedule.wakingMinutes) * 100) / 100,
    isOvercommitted: (scheduledMinutes / schedule.wakingMinutes) > 0.85,
  };
}

/**
 * Completes a timeline slot, computes punctuality score, and awards focus prana.
 */
export function completeTimelineSlot(
  schedule: DayTimelineSchedule,
  slotId: string,
  actualTimeStr: string
): {
  updatedSchedule: DayTimelineSchedule;
  punctualityPrana: number;
  completedSlot: TimelineSlot;
} {
  const targetIndex = schedule.slots.findIndex((s) => s.id === slotId);
  if (targetIndex === -1) {
    throw new Error(`Slot with ID ${slotId} not found in schedule.`);
  }

  const slot = schedule.slots[targetIndex];
  const punctuality = calculateChronoPunctuality(slot.startTime, actualTimeStr);

  const completedSlot: TimelineSlot = {
    ...slot,
    status: 'completed',
    punctualityScore: punctuality.punctualityScore,
    awardedPrana: punctuality.pranaBonus,
  };

  const updatedSlots = [...schedule.slots];
  updatedSlots[targetIndex] = completedSlot;

  return {
    updatedSchedule: {
      ...schedule,
      slots: updatedSlots,
    },
    punctualityPrana: punctuality.pranaBonus,
    completedSlot,
  };
}

/**
 * Curated scientific Implementation Intention templates for common high-impact habits.
 */
export function getPrebuiltImplementationTemplates(): ImplementationIntention[] {
  return [
    {
      id: 'template_deep_work_focus',
      habitId: 'habit_deep_work',
      habitTitle: 'Morning Deep Work Sprint',
      preferredWindow: 'morning',
      preferredTime: '08:30',
      durationMinutes: 90,
      bufferMinutes: 15,
      flexibility: 'elastic_float',
      spatialContext: 'work_office',
      energyRequirement: 'deep_focus',
      elasticMiniDuration: 30,
      contingencyFallback: 'If morning meetings disrupt focus, execute a 30m Pomodoro block at 14:00.',
    },
    {
      id: 'template_strength_workout',
      habitId: 'habit_strength_training',
      habitTitle: 'Hypertrophy & Strength Training',
      preferredWindow: 'afternoon',
      preferredTime: '17:00',
      durationMinutes: 45,
      bufferMinutes: 15,
      flexibility: 'elastic_float',
      spatialContext: 'gym_fitness',
      energyRequirement: 'moderate_physical',
      elasticMiniDuration: 15,
      contingencyFallback: 'If commute delays gym visit, do 15 minutes of bodyweight pushups/squats at home.',
    },
    {
      id: 'template_mindful_stillness',
      habitId: 'habit_meditation',
      habitTitle: 'Vipassana Morning Stillness',
      preferredWindow: 'early_morning',
      preferredTime: '06:45',
      durationMinutes: 20,
      bufferMinutes: 5,
      flexibility: 'fixed_lock',
      spatialContext: 'home',
      energyRequirement: 'restorative_winddown',
      elasticMiniDuration: 5,
      contingencyFallback: 'If baby wakes early, do 5 conscious breathing cycles in the kitchen.',
    },
    {
      id: 'template_digital_sunset',
      habitId: 'habit_reading_winddown',
      habitTitle: 'Digital Sunset & Fiction Reading',
      preferredWindow: 'night',
      preferredTime: '21:30',
      durationMinutes: 30,
      bufferMinutes: 10,
      flexibility: 'elastic_float',
      spatialContext: 'home',
      energyRequirement: 'restorative_winddown',
      elasticMiniDuration: 10,
      contingencyFallback: 'If late work call occurs, read 2 pages in bed under amber light.',
    },
    {
      id: 'template_ambient_hydration',
      habitId: 'habit_electrolytes',
      habitTitle: 'Midday Electrolyte Hydration',
      preferredWindow: 'midday',
      durationMinutes: 5,
      bufferMinutes: 0,
      flexibility: 'ambient_gap',
      spatialContext: 'digital_anywhere',
      energyRequirement: 'light_cognitive',
      elasticMiniDuration: 2,
    },
  ];
}
