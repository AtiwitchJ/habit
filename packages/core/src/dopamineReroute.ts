// packages/core/src/dopamineReroute.ts
// Sprint 46: Dopamine Re-routing, Screen-Time Friction Gates & Habit-Gated App Interception Engine
// Reverse-engineered from One Sec (5.7s Resonant Breathing), Opal (Screen Time Shields & Tiers),
// ScreenZen (Escalating Friction), Forest (Loss Aversion), and Freedom (Device Interception).
// Theoretical Foundations: Kahneman System 1/2 Cognitive Latency Lag, Premack Principle Behavioral Substitution,
// and Max Planck Institute Resonant Frequency Coherence (0.1 Hz).

export type AppCategory =
  | 'social_media'
  | 'short_form_video'
  | 'entertainment'
  | 'gaming'
  | 'news_feed'
  | 'custom';

export type ShieldInterceptionOutcome =
  | 'resisted_and_closed'
  | 'swapped_for_habit'
  | 'opened_with_pass'
  | 'opened_after_friction'
  | 'emergency_bypassed';

export interface InterceptionTarget {
  id: string;
  name: string;
  bundleId?: string;
  packageName?: string;
  domainPattern?: string;
  category: AppCategory;
  enabled: boolean;
  baseFrictionSeconds: number; // Research default: 5.7s (Max Planck / One Sec)
  maxFrictionSeconds: number;  // Safety cap default: 30.0s
  frictionGrowthFactor: number;// Exponential escalation per daily open (e.g. 1.35)
  circadianAware?: boolean;
  icon?: string;
}

export interface DopaminePassToken {
  id: string;
  userId: string;
  targetAppId: string;
  targetAppName: string;
  grantedMinutes: number;
  remainingMinutes: number;
  earnedFromHabitId: string;
  habitTitle: string;
  issuedAt: string; // ISO 8601
  expiresAt: string; // ISO 8601
  isActive: boolean;
}

export interface MicroHabitOption {
  habitId: string;
  title: string;
  category: string;
  estimatedSeconds: number; // e.g. 60s for 10 pushups
  dopaminePassMinutesReward: number; // e.g. 15 minutes screen pass
  effortLevel: 'trivial' | 'light' | 'moderate';
  icon: string;
}

export interface BreathingPattern {
  inhaleSeconds: number;
  holdSeconds: number;
  exhaleSeconds: number;
  cycles: number;
  frequencyHz: number;
}

export interface InterceptionContext {
  target: InterceptionTarget;
  dailyOpenCountToday: number;
  currentCircadianAlertnessZone?: 'inertia' | 'peak' | 'dip' | 'evening_peak' | 'melatonin_wind_down';
  activePass?: DopaminePassToken | null;
  recommendedMicroHabits: MicroHabitOption[];
}

export interface InterceptionDecision {
  mandatoryFrictionSeconds: number;
  breathingPattern: BreathingPattern;
  hasActivePass: boolean;
  allowEmergencyBypass: boolean;
  recommendedHabit: MicroHabitOption | null;
}

export interface InterceptionLogEntry {
  outcome: ShieldInterceptionOutcome;
  targetAppId?: string;
  frictionSecondsElapsed: number;
  estimatedMinutesSaved: number;
  swappedHabitId?: string;
  timestamp?: string;
}

export interface CostOfDistractionMetrics {
  totalInterventionsCount: number;
  successfulResistCount: number;
  habitsSwappedCount: number;
  openedAfterFrictionCount: number;
  emergencyBypassedCount: number;
  minutesSavedEstimated: number;
  booksEquivalentEstimated: number; // 250 words/min, 60,000 words/book ~ 240 mins
  workoutsEquivalentEstimated: number; // 30 min / workout
  deepWorkHoursEstimated: number; // 60 min
  resistedPercentage: number;
}

/**
 * Calculates progressive intentional friction with exponential scaling and optional circadian adjustments.
 * Formula: T_friction(n) = min(T_max, max(T_base, T_base * (growth ^ n) + CircadianDelta))
 */
export function calculateMandatoryFrictionSeconds(
  target: InterceptionTarget,
  dailyOpenCount: number,
  circadianZone?: string
): number {
  if (dailyOpenCount <= 0) {
    return target.baseFrictionSeconds;
  }

  const exponentialGrowth = target.baseFrictionSeconds * Math.pow(target.frictionGrowthFactor, dailyOpenCount);

  // Circadian vulnerability buffer: increase friction during drowsy or vulnerable periods
  let circadianAdjustment = 0;
  if (target.circadianAware !== false) {
    if (circadianZone === 'melatonin_wind_down') {
      circadianAdjustment = 5.0; // High friction during late night to prevent blue light doomscrolling
    } else if (circadianZone === 'dip') {
      circadianAdjustment = 2.5; // Moderate friction during post-lunch slump
    }
  }

  const rawTotal = exponentialGrowth + circadianAdjustment;
  const clamped = Math.min(target.maxFrictionSeconds, Math.max(target.baseFrictionSeconds, rawTotal));
  return Math.round(clamped * 10) / 10;
}

/**
 * Evaluates the interception context and determines whether to enforce breathing delay or bypass with active pass.
 */
export function evaluateInterception(
  context: InterceptionContext,
  currentTime: Date = new Date()
): InterceptionDecision {
  // If user has an active, unexpired Dopamine Pass with remaining minutes > 0, bypass friction entirely
  if (
    context.activePass &&
    context.activePass.isActive &&
    context.activePass.remainingMinutes > 0 &&
    new Date(context.activePass.expiresAt).getTime() > currentTime.getTime()
  ) {
    return {
      mandatoryFrictionSeconds: 0,
      breathingPattern: {
        inhaleSeconds: 0,
        holdSeconds: 0,
        exhaleSeconds: 0,
        cycles: 0,
        frequencyHz: 0,
      },
      hasActivePass: true,
      allowEmergencyBypass: true,
      recommendedHabit: null,
    };
  }

  const frictionSec = calculateMandatoryFrictionSeconds(
    context.target,
    context.dailyOpenCountToday,
    context.currentCircadianAlertnessZone
  );

  // Resonant Coherence Breathing: Inhale 4.0s, Hold 1.0s, Exhale 5.0s per cycle (10.0s / cycle = 0.1 Hz)
  const cycleDuration = 10.0;
  const cycles = Math.max(1, Math.ceil(frictionSec / cycleDuration));

  // Pick top recommended micro-habit according to Premack's Principle
  const topHabit = context.recommendedMicroHabits.length > 0 ? context.recommendedMicroHabits[0] : null;

  return {
    mandatoryFrictionSeconds: frictionSec,
    breathingPattern: {
      inhaleSeconds: 4.0,
      holdSeconds: 1.0,
      exhaleSeconds: 5.0,
      cycles,
      frequencyHz: 0.1,
    },
    hasActivePass: false,
    allowEmergencyBypass: true,
    recommendedHabit: topHabit,
  };
}

/**
 * Mints a new Dopamine Pass Token upon completion of a micro-habit.
 */
export function mintDopaminePass(
  userId: string,
  targetApp: { id: string; name: string },
  habit: MicroHabitOption,
  currentTime: Date = new Date()
): DopaminePassToken {
  const expiresAt = new Date(currentTime.getTime() + habit.dopaminePassMinutesReward * 60 * 1000);

  return {
    id: `dp_${Math.random().toString(36).substring(2, 9)}_${currentTime.getTime()}`,
    userId,
    targetAppId: targetApp.id,
    targetAppName: targetApp.name,
    grantedMinutes: habit.dopaminePassMinutesReward,
    remainingMinutes: habit.dopaminePassMinutesReward,
    earnedFromHabitId: habit.habitId,
    habitTitle: habit.title,
    issuedAt: currentTime.toISOString(),
    expiresAt: expiresAt.toISOString(),
    isActive: true,
  };
}

/**
 * Consumes minutes from an active Dopamine Pass and updates its remaining balance and active state.
 */
export function consumeDopaminePass(
  pass: DopaminePassToken,
  minutesSpent: number,
  currentTime: Date = new Date()
): DopaminePassToken {
  const isExpired = new Date(pass.expiresAt).getTime() <= currentTime.getTime();
  const newRemaining = Math.max(0, pass.remainingMinutes - Math.max(0, minutesSpent));
  const stillActive = !isExpired && newRemaining > 0 && pass.isActive;

  return {
    ...pass,
    remainingMinutes: Math.round(newRemaining * 10) / 10,
    isActive: stillActive,
  };
}

/**
 * Validates whether a pass is currently valid, unexpired, and assigned to the specified target.
 */
export function hasValidActivePass(
  pass: DopaminePassToken | null | undefined,
  targetAppId: string,
  currentTime: Date = new Date()
): boolean {
  if (!pass || !pass.isActive) return false;
  if (pass.targetAppId !== targetAppId && pass.targetAppId !== '*') return false;
  if (pass.remainingMinutes <= 0) return false;
  return new Date(pass.expiresAt).getTime() > currentTime.getTime();
}

/**
 * Computes Cost-of-Distraction Equivalence Metrics translating averted impulses into tangible life gains.
 */
export function computeCostOfDistraction(
  logs: InterceptionLogEntry[]
): CostOfDistractionMetrics {
  const total = logs.length;
  let resisted = 0;
  let swapped = 0;
  let openedAfterFriction = 0;
  let emergencyBypassed = 0;
  let totalMinutesSaved = 0;

  for (const log of logs) {
    switch (log.outcome) {
      case 'resisted_and_closed':
        resisted++;
        totalMinutesSaved += log.estimatedMinutesSaved || 15;
        break;
      case 'swapped_for_habit':
        swapped++;
        totalMinutesSaved += log.estimatedMinutesSaved || 15;
        break;
      case 'opened_after_friction':
        openedAfterFriction++;
        break;
      case 'emergency_bypassed':
        emergencyBypassed++;
        break;
      case 'opened_with_pass':
        // Intentional session with earned pass
        break;
    }
  }

  const successfulInterventions = resisted + swapped;
  const resistedPercentage = total > 0 ? Math.round((successfulInterventions / total) * 100) : 0;

  // Equivalencies:
  // 1 Book = 60,000 words @ 250 wpm = 240 mins
  const booksEquivalent = Math.round((totalMinutesSaved / 240) * 10) / 10;
  // 1 Workout = 30 mins
  const workoutsEquivalent = Math.round((totalMinutesSaved / 30) * 10) / 10;
  // Deep Work Hours = 60 mins
  const deepWorkHours = Math.round((totalMinutesSaved / 60) * 10) / 10;

  return {
    totalInterventionsCount: total,
    successfulResistCount: resisted,
    habitsSwappedCount: swapped,
    openedAfterFrictionCount: openedAfterFriction,
    emergencyBypassedCount: emergencyBypassed,
    minutesSavedEstimated: totalMinutesSaved,
    booksEquivalentEstimated: booksEquivalent,
    workoutsEquivalentEstimated: workoutsEquivalent,
    deepWorkHoursEstimated: deepWorkHours,
    resistedPercentage,
  };
}

/**
 * Prebuilt library of high-risk distraction apps and social feeds for instant shielding.
 */
export function getPrebuiltInterceptionTargets(): InterceptionTarget[] {
  return [
    {
      id: 'target_instagram',
      name: 'Instagram',
      bundleId: 'com.burbn.instagram',
      packageName: 'com.instagram.android',
      domainPattern: '*://*.instagram.com/*',
      category: 'social_media',
      enabled: true,
      baseFrictionSeconds: 5.7,
      maxFrictionSeconds: 30.0,
      frictionGrowthFactor: 1.35,
      circadianAware: true,
      icon: '📸',
    },
    {
      id: 'target_tiktok',
      name: 'TikTok',
      bundleId: 'com.zhiliaoapp.musically',
      packageName: 'com.zhiliaoapp.musically',
      domainPattern: '*://*.tiktok.com/*',
      category: 'short_form_video',
      enabled: true,
      baseFrictionSeconds: 5.7,
      maxFrictionSeconds: 30.0,
      frictionGrowthFactor: 1.4,
      circadianAware: true,
      icon: '🎵',
    },
    {
      id: 'target_youtube_shorts',
      name: 'YouTube Shorts',
      bundleId: 'com.google.ios.youtube',
      packageName: 'com.google.android.youtube',
      domainPattern: '*://*.youtube.com/shorts*',
      category: 'short_form_video',
      enabled: true,
      baseFrictionSeconds: 5.7,
      maxFrictionSeconds: 30.0,
      frictionGrowthFactor: 1.35,
      circadianAware: true,
      icon: '▶️',
    },
    {
      id: 'target_x_twitter',
      name: 'X (Twitter)',
      bundleId: 'com.atebits.Tweetie2',
      packageName: 'com.twitter.android',
      domainPattern: '*://*.x.com/*',
      category: 'social_media',
      enabled: true,
      baseFrictionSeconds: 5.7,
      maxFrictionSeconds: 30.0,
      frictionGrowthFactor: 1.3,
      circadianAware: true,
      icon: '𝕏',
    },
    {
      id: 'target_reddit',
      name: 'Reddit',
      bundleId: 'com.reddit.Reddit',
      packageName: 'com.reddit.frontpage',
      domainPattern: '*://*.reddit.com/*',
      category: 'news_feed',
      enabled: true,
      baseFrictionSeconds: 5.7,
      maxFrictionSeconds: 30.0,
      frictionGrowthFactor: 1.25,
      circadianAware: true,
      icon: '🤖',
    },
  ];
}

/**
 * Prebuilt catalog of micro-habits grounded in BJ Fogg's Tiny Habits and the Premack Principle.
 */
export function getPrebuiltMicroHabitSwaps(): MicroHabitOption[] {
  return [
    {
      habitId: 'swap_hydrate_300ml',
      title: 'Drink 300ml Glass of Cold Water',
      category: 'vitality',
      estimatedSeconds: 30,
      dopaminePassMinutesReward: 15,
      effortLevel: 'trivial',
      icon: '💧',
    },
    {
      habitId: 'swap_10_pushups',
      title: 'Do 10 Quick Floor Pushups',
      category: 'physical',
      estimatedSeconds: 45,
      dopaminePassMinutesReward: 20,
      effortLevel: 'light',
      icon: '💪',
    },
    {
      habitId: 'swap_read_2_pages',
      title: 'Read 2 Pages of Physical Book',
      category: 'intellectual',
      estimatedSeconds: 120,
      dopaminePassMinutesReward: 25,
      effortLevel: 'light',
      icon: '📖',
    },
    {
      habitId: 'swap_box_breathing_1m',
      title: '1 Minute Box Breathing (4-4-4-4)',
      category: 'mindfulness',
      estimatedSeconds: 60,
      dopaminePassMinutesReward: 15,
      effortLevel: 'trivial',
      icon: '🧘',
    },
    {
      habitId: 'swap_gratitude_line',
      title: 'Write 1 Gratitude Sentence',
      category: 'emotional',
      estimatedSeconds: 40,
      dopaminePassMinutesReward: 15,
      effortLevel: 'trivial',
      icon: '✍️',
    },
  ];
}
