/**
 * packages/core/src/duoAccountability.ts
 * Pure TypeScript domain logic for Symbiotic Duo Pacts, Mutual Rescue,
 * and Ghosting-Resilient Peer Accountability.
 *
 * Benchmarked against:
 * - Duolingo Friends Quest & Shared Streaks (Duo Streak / Friends Multiplier)
 * - Finch Tree Town & Asynchronous "Good Vibes" Non-Toxic Empathy Protocol
 * - HabitShare & Beeminder Peer Accountability & Referee Mechanics
 * - ASTD (American Society for Training and Development) 95% Social Commitment Ratio
 */

export type PactTopology =
  | 'synchronous_mirror'   // Both partners track the exact same habit
  | 'complementary_anchor' // Partner A does Habit X (e.g. morning), Partner B does Habit Y (e.g. evening)
  | 'shared_focus';        // General pact: any completed active habit sustains the mutual bond

export type DuoPactStatus =
  | 'pending_invite'
  | 'active'
  | 'partner_at_risk'
  | 'rescue_active'
  | 'ghosting_warning'
  | 'heroic_solo_transitioned'
  | 'dissolved';

export type EmpathyVibeType =
  | 'fist_bump'    // 🤝 High-five / quick solidarity (+5 Prana)
  | 'warm_hug'     // 🤗 Psychological safety / soothing glow
  | 'shield_gift'  // 🛡️ Donates 24h grace shield
  | 'battle_cry'   // ⚔️ Next check-in earns 1.25x XP
  | 'prana_spark'  // ✨ Sparkle shower (+10 Prana shared)
  | 'gentle_nudge';// 🔔 Anti-nag subtle reminder (max 1/12h)

export interface DuoPartnerProfile {
  id: string;
  name: string;
  avatarIcon: string;
  animaName?: string;
  habitId?: string;
  habitTitle?: string;
  currentSoloStreak: number;
  lastActiveDate?: string; // YYYY-MM-DD
}

export interface EmpathyVibe {
  id: string;
  pactId: string;
  senderId: string;
  vibeType: EmpathyVibeType;
  timestamp: string; // ISO string
  pranaBonus: number;
  messageTag?: string;
}

export interface MutualRescueRecord {
  id: string;
  pactId: string;
  rescuerId: string;
  rescuedPartnerId: string;
  targetDate: string; // YYYY-MM-DD
  tokenCost: number;
  timestamp: string;
}

export interface DuoPact {
  id: string;
  pactCode: string; // e.g. PACT-7842-WK91
  topology: PactTopology;
  status: DuoPactStatus;
  partnerA: DuoPartnerProfile;
  partnerB?: DuoPartnerProfile;
  jointStreak: number;
  bestJointStreak: number;
  rescueTokensBank: number; // 0 to 3
  lastJointDate?: string; // YYYY-MM-DD
  resonanceMultiplier: number; // 1.0 to 1.5
  totalRescuesPerformed: number;
  ghostingDaysCount: number;
  createdDate: string; // YYYY-MM-DD
  heroicSoloHistory?: {
    transitionedAt: string;
    preservedJointStreak: number;
    trophyBadge: string;
  };
}

export interface DailyEvaluationInput {
  date: string; // YYYY-MM-DD
  userACompleted: boolean;
  userBCompleted: boolean;
}

export interface DailyEvaluationResult {
  nextStatus: DuoPactStatus;
  jointStreakUpdated: number;
  resonanceMultiplierUpdated: number;
  rescueTokenEarned: boolean;
  partnerAtRiskId?: string;
  canExecuteRescue: boolean;
  summaryMessage: string;
}

/**
 * Calculates the Symbiotic Resonance Multiplier based on joint streak.
 * Base 1.0, increases +0.05 per consecutive day, capped at 1.50x.
 */
export function calculateResonanceMultiplier(jointStreak: number): number {
  if (jointStreak <= 0) return 1.0;
  const multiplier = 1.0 + 0.05 * Math.min(jointStreak, 10);
  return Number(multiplier.toFixed(2));
}

/**
 * Generates an alphanumeric pact invite code with checksum: PACT-XXXX-YYYY
 */
export function generatePactInviteCode(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const part1 = Math.abs(hash % 9000 + 1000).toString(16).toUpperCase().padStart(4, '7');
  const part2 = Math.abs((hash * 31) % 9000 + 1000).toString(16).toUpperCase().padStart(4, 'A');
  return `PACT-${part1}-${part2}`;
}

/**
 * Validates the format of a pact invite code.
 */
export function isValidPactInviteCode(code: string): boolean {
  return /^PACT-[0-9A-F]{4}-[0-9A-F]{4}$/i.test(code.trim());
}

/**
 * Creates a new pending Duo Pact.
 */
export function createPendingDuoPact(
  creator: DuoPartnerProfile,
  topology: PactTopology,
  currentDate: string
): DuoPact {
  const seed = `${creator.id}-${creator.habitId || 'all'}-${currentDate}-${Math.random()}`;
  return {
    id: `pact_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    pactCode: generatePactInviteCode(seed),
    topology,
    status: 'pending_invite',
    partnerA: { ...creator },
    jointStreak: 0,
    bestJointStreak: 0,
    rescueTokensBank: 1, // Start with 1 complimentary emergency rescue token
    resonanceMultiplier: 1.0,
    totalRescuesPerformed: 0,
    ghostingDaysCount: 0,
    createdDate: currentDate,
  };
}

/**
 * Accepts a pact invitation by Partner B.
 */
export function acceptDuoPact(
  pact: DuoPact,
  joiner: DuoPartnerProfile
): DuoPact {
  if (pact.status !== 'pending_invite') {
    throw new Error(`Cannot accept pact in status: ${pact.status}`);
  }
  if (pact.partnerA.id === joiner.id) {
    throw new Error('Creator cannot pair with themselves.');
  }

  return {
    ...pact,
    partnerB: { ...joiner },
    status: 'active',
    jointStreak: 0,
    resonanceMultiplier: 1.0,
  };
}

/**
 * Evaluates the daily outcome of a Duo Pact.
 * Supports mutual completion, partial completion, and rescue triggering.
 */
export function evaluatePactDailyStatus(
  pact: DuoPact,
  input: DailyEvaluationInput
): DailyEvaluationResult {
  if (pact.status !== 'active' && pact.status !== 'partner_at_risk' && pact.status !== 'rescue_active') {
    return {
      nextStatus: pact.status,
      jointStreakUpdated: pact.jointStreak,
      resonanceMultiplierUpdated: pact.resonanceMultiplier,
      rescueTokenEarned: false,
      canExecuteRescue: false,
      summaryMessage: `Pact is currently ${pact.status}. Daily evaluation skipped.`,
    };
  }

  const { userACompleted, userBCompleted, date } = input;

  // Case 1: Both partners completed!
  if (userACompleted && userBCompleted) {
    const nextStreak = pact.jointStreak + 1;
    const nextBest = Math.max(pact.bestJointStreak, nextStreak);
    const nextMultiplier = calculateResonanceMultiplier(nextStreak);
    // Earn 1 rescue token every 7 streak days (cap at 3)
    const earnedToken = nextStreak > 0 && nextStreak % 7 === 0 && pact.rescueTokensBank < 3;

    return {
      nextStatus: 'active',
      jointStreakUpdated: nextStreak,
      resonanceMultiplierUpdated: nextMultiplier,
      rescueTokenEarned: earnedToken,
      canExecuteRescue: false,
      summaryMessage: `⚡ Perfect Resonance! Both completed their habits for ${date}. Joint Streak: ${nextStreak}🔥 (${nextMultiplier}x Prana Boost).`,
    };
  }

  // Case 2: One partner completed, the other did not (Partner at risk)
  if (userACompleted !== userBCompleted) {
    const atRiskPartnerId = userACompleted ? pact.partnerB?.id : pact.partnerA.id;
    const activePartnerName = userACompleted ? pact.partnerA.name : (pact.partnerB?.name || 'Partner');
    const atRiskPartnerName = userACompleted ? (pact.partnerB?.name || 'Partner') : pact.partnerA.name;
    const canRescue = pact.rescueTokensBank > 0;

    return {
      nextStatus: 'partner_at_risk',
      jointStreakUpdated: pact.jointStreak, // Protected under 24h grace window
      resonanceMultiplierUpdated: pact.resonanceMultiplier,
      rescueTokenEarned: false,
      partnerAtRiskId: atRiskPartnerId,
      canExecuteRescue: canRescue,
      summaryMessage: `⚠️ ${activePartnerName} completed, but ${atRiskPartnerName} has not checked in yet. ${
        canRescue ? `${activePartnerName} can cast Guardian Angel Rescue with ${pact.rescueTokensBank} available token(s)!` : 'No rescue tokens remaining.'
      }`,
    };
  }

  // Case 3: Both partners missed
  return {
    nextStatus: 'active',
    jointStreakUpdated: 0,
    resonanceMultiplierUpdated: 1.0,
    rescueTokenEarned: false,
    canExecuteRescue: false,
    summaryMessage: `💔 Both partners missed check-ins on ${date}. Joint streak reset. Remember: "Never miss twice" — tomorrow is day 1!`,
  };
}

/**
 * Casts a "Guardian Angel" Mutual Rescue.
 * The active partner consumes 1 rescue token to protect the partner's missed day.
 */
export function executeMutualRescue(
  pact: DuoPact,
  rescuerId: string,
  targetDate: string
): { updatedPact: DuoPact; rescueRecord: MutualRescueRecord } {
  if (pact.rescueTokensBank <= 0) {
    throw new Error('No mutual rescue tokens available in the pact bank.');
  }

  const isRescuerA = rescuerId === pact.partnerA.id;
  const isRescuerB = rescuerId === pact.partnerB?.id;

  if (!isRescuerA && !isRescuerB) {
    throw new Error(`Rescuer ID ${rescuerId} is not a member of this pact.`);
  }

  const rescuedId = isRescuerA ? (pact.partnerB?.id || '') : pact.partnerA.id;

  const rescueRecord: MutualRescueRecord = {
    id: `rescue_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    pactId: pact.id,
    rescuerId,
    rescuedPartnerId: rescuedId,
    targetDate,
    tokenCost: 1,
    timestamp: new Date().toISOString(),
  };

  const updatedPact: DuoPact = {
    ...pact,
    status: 'rescue_active',
    rescueTokensBank: Math.max(0, pact.rescueTokensBank - 1),
    totalRescuesPerformed: pact.totalRescuesPerformed + 1,
    lastJointDate: targetDate,
  };

  return { updatedPact, rescueRecord };
}

/**
 * Evaluates partner inactivity and manages Ghosting Detection.
 * If a partner is inactive for >= inactivityThresholdDays (default 5),
 * flags ghosting_warning.
 */
export function evaluateGhostingState(
  pact: DuoPact,
  activeUserId: string,
  inactivityThresholdDays: number = 5
): { updatedPact: DuoPact; isGhostingDetected: boolean; daysInactive: number } {
  const isUserA = pact.partnerA.id === activeUserId;
  const partnerProfile = isUserA ? pact.partnerB : pact.partnerA;

  if (!partnerProfile || !partnerProfile.lastActiveDate) {
    return { updatedPact: pact, isGhostingDetected: false, daysInactive: 0 };
  }

  const lastActiveTime = new Date(partnerProfile.lastActiveDate).getTime();
  const nowTime = Date.now();
  const diffDays = Math.max(0, Math.floor((nowTime - lastActiveTime) / (1000 * 60 * 60 * 24)));

  if (diffDays >= inactivityThresholdDays) {
    return {
      updatedPact: {
        ...pact,
        status: 'ghosting_warning',
        ghostingDaysCount: diffDays,
      },
      isGhostingDetected: true,
      daysInactive: diffDays,
    };
  }

  return {
    updatedPact: {
      ...pact,
      ghostingDaysCount: diffDays,
    },
    isGhostingDetected: false,
    daysInactive: diffDays,
  };
}

/**
 * Executes "Heroic Solo Transition" (Ghosting-Proof Decoupling).
 * When a partner has abandoned the app, this cleanly converts the pact
 * into an honorable solo continuation.
 * The user's joint streak is preserved as a permanent "Companion Trophy"
 * without wiping their hard work.
 */
export function transitionToHeroicSolo(
  pact: DuoPact,
  activeUserId: string,
  currentDate: string
): DuoPact {
  const isMember = pact.partnerA.id === activeUserId || pact.partnerB?.id === activeUserId;
  if (!isMember) {
    throw new Error(`User ${activeUserId} is not authorized to transition this pact.`);
  }

  const preservedStreak = Math.max(pact.jointStreak, pact.bestJointStreak);
  const trophyBadge = preservedStreak >= 30
    ? '🏆 Eternal Bond Aegis'
    : preservedStreak >= 14
    ? '🥈 Steadfast Companion Seal'
    : '🥉 Pioneer Duo Crest';

  return {
    ...pact,
    status: 'heroic_solo_transitioned',
    heroicSoloHistory: {
      transitionedAt: currentDate,
      preservedJointStreak: preservedStreak,
      trophyBadge,
    },
  };
}

/**
 * Validates and creates an Asynchronous Empathy Vibration ("Good Vibes").
 * Enforces rate limiting on gentle_nudge (max 1 per 12 hours) to avoid nagging.
 */
export function createEmpathyVibe(
  pactId: string,
  senderId: string,
  vibeType: EmpathyVibeType,
  recentVibes: EmpathyVibe[],
  customTag?: string
): EmpathyVibe {
  const now = new Date();

  // Anti-nagging rate limit check for gentle_nudge
  if (vibeType === 'gentle_nudge') {
    const twelveHoursAgo = now.getTime() - 12 * 60 * 60 * 1000;
    const hasRecentNudge = recentVibes.some(
      (v) => v.senderId === senderId && v.vibeType === 'gentle_nudge' && new Date(v.timestamp).getTime() > twelveHoursAgo
    );
    if (hasRecentNudge) {
      throw new Error('Gentle nudge can only be sent once every 12 hours to respect partner autonomy.');
    }
  }

  const pranaMap: Record<EmpathyVibeType, number> = {
    fist_bump: 5,
    warm_hug: 5,
    shield_gift: 0, // Shield is utility, not prana
    battle_cry: 8,
    prana_spark: 10,
    gentle_nudge: 2,
  };

  return {
    id: `vibe_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    pactId,
    senderId,
    vibeType,
    timestamp: now.toISOString(),
    pranaBonus: pranaMap[vibeType],
    messageTag: customTag,
  };
}

/**
 * Returns available preset Empathy Vibes with descriptions, visual icons,
 * and behavioural effects.
 */
export function getPresetEmpathyVibes(): Array<{
  type: EmpathyVibeType;
  label: string;
  icon: string;
  description: string;
  pranaBonus: number;
}> {
  return [
    {
      type: 'fist_bump',
      label: 'Fist Bump',
      icon: '🤜🤛',
      description: 'Solidarity spark! Delivers an instant energetic high-five.',
      pranaBonus: 5,
    },
    {
      type: 'warm_hug',
      label: 'Warm Hug',
      icon: '🤗',
      description: 'Zero-pressure comfort. Calms guilt and restores motivation.',
      pranaBonus: 5,
    },
    {
      type: 'shield_gift',
      label: 'Gift Shield',
      icon: '🛡️',
      description: 'Grants your partner a 24-hour emergency grace shield.',
      pranaBonus: 0,
    },
    {
      type: 'battle_cry',
      label: 'Battle Cry',
      icon: '⚔️',
      description: 'Inspires courage! Multiplies XP on partner’s next completion by 1.25x.',
      pranaBonus: 8,
    },
    {
      type: 'prana_spark',
      label: 'Prana Shower',
      icon: '✨',
      description: 'Sprinkles sparkling starlight energy into partner’s sanctuary.',
      pranaBonus: 10,
    },
    {
      type: 'gentle_nudge',
      label: 'Gentle Bell',
      icon: '🔔',
      description: 'A polite, respectful chime. Rate-limited to once every 12 hours.',
      pranaBonus: 2,
    },
  ];
}
