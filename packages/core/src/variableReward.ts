// Variable Ratio Reinforcement, Epistemic Mystery Loops & Phoenix Streak Transmutation Architecture (Sprint 26)
// Pure TypeScript domain logic: PRD variable loot drops, critical flow surges, 4-tier epistemic mystery caches,
// Phoenix Crucible streak transmutation, and post-fracture rebound buffs.

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type LootItemType =
  | 'bonus_xp'
  | 'xp_boost_potion'
  | 'shield_shard'
  | 'gold_cache'
  | 'celestial_relic';

export type CelestialRelicId =
  | 'aegis_chronos'
  | 'chameleon_feather'
  | 'phoenix_talisman'
  | 'flow_prism'
  | 'zephyr_sandals';

export interface LootItem {
  id: string;
  name: string;
  description: string;
  rarity: LootRarity;
  type: LootItemType;
  properties: {
    xpValue?: number;
    goldValue?: number;
    durationMinutes?: number;
    xpMultiplier?: number;
    shieldShardCount?: number;
    relicId?: CelestialRelicId;
    passiveEffect?: string;
  };
}

export interface PRDState {
  attemptsSinceLastDrop: number;
  targetProbability: number;
  cConstant: number;
}

export interface LootDropResult {
  dropped: boolean;
  item?: LootItem;
  currentProbability: number;
  updatedPRDState: PRDState;
}

export type SurgeType = 'normal' | 'flow_crit' | 'jackpot_crit';

export interface CriticalSurgeResult {
  isCritical: boolean;
  multiplier: number;
  effectiveXp: number;
  effectiveGold: number;
  surgeType: SurgeType;
  probability: number;
}

export interface PhoenixMonument {
  id: string;
  habitId: string;
  habitTitle: string;
  streakLength: number;
  startDate: string;
  endDate: string;
  totalCheckins: number;
  shardsAwarded: number;
  epitaph: string;
  createdAt: string;
}

export interface PhoenixReboundBuff {
  habitId: string;
  expiresAt: string;
  xpBonusPercent: number; // e.g. 25 for +25%
  graceBufferDays: number; // e.g. 1
}

export interface PhoenixTransmutationResult {
  shardsAwarded: number;
  monument: PhoenixMonument;
  reboundBuff: PhoenixReboundBuff;
  updatedShardsTotal: number;
}

/**
 * Maps a target probability (e.g. 0.20 = 20%) to the standard Pseudo-Random Distribution (PRD) constant C.
 * Based on empirical Dota/Warcraft RNG modeling:
 * P(N) = C * N
 */
export function calculatePRDConstant(targetProbability: number): number {
  const p = Math.max(0.01, Math.min(0.99, targetProbability));
  
  // High-accuracy polynomial approximation for C given theoretical P
  if (p <= 0.05) return p * p * 0.95;
  if (p <= 0.10) return 0.01475 * (p / 0.10);
  if (p <= 0.15) return 0.03222 * (p / 0.15);
  if (p <= 0.20) return 0.05564 * (p / 0.20);
  if (p <= 0.25) return 0.08474 * (p / 0.25);
  if (p <= 0.30) return 0.11895 * (p / 0.30);
  if (p <= 0.40) return 0.20155 * (p / 0.40);
  if (p <= 0.50) return 0.30210 * (p / 0.50);
  return p * 0.75;
}

/**
 * Initializes a PRD state with a specified target probability (default 20% = 1 in 5 check-ins).
 */
export function initPRDState(targetProbability: number = 0.20): PRDState {
  return {
    attemptsSinceLastDrop: 1,
    targetProbability,
    cConstant: calculatePRDConstant(targetProbability),
  };
}

/**
 * Rolls for a variable loot drop using the PRD state.
 * P(N) = min(1.0, cConstant * attemptsSinceLastDrop)
 * Guarantees zero long dry-spells (pity mechanic) and prevents clustering.
 */
export function rollPRDDrop(
  state: PRDState,
  randomRoll?: number,
  itemRarityRoll?: number,
  itemSelectionRoll?: number
): LootDropResult {
  const currentProbability = Math.min(1.0, state.cConstant * state.attemptsSinceLastDrop);
  const roll = randomRoll !== undefined ? randomRoll : Math.random();
  const dropped = roll < currentProbability;

  if (dropped) {
    const item = generateMysteryLoot(itemRarityRoll, itemSelectionRoll);
    return {
      dropped: true,
      item,
      currentProbability,
      updatedPRDState: {
        ...state,
        attemptsSinceLastDrop: 1, // Reset counter upon drop
      },
    };
  }

  return {
    dropped: false,
    currentProbability,
    updatedPRDState: {
      ...state,
      attemptsSinceLastDrop: state.attemptsSinceLastDrop + 1,
    },
  };
}

/**
 * Evaluates whether a habit completion scores a "Critical Flow Surge",
 * amplifying XP and Gold rewards by 1.5x - 2.5x.
 */
export function rollCriticalSurge(
  params: {
    baseXp: number;
    baseGold: number;
    difficulty?: 'trivial' | 'easy' | 'medium' | 'hard';
    isOnTime?: boolean;
    flowScore?: number; // 1 to 5 (e.g. from post-checkin RPE/flow)
    rpeStreak?: number; // recent consecutive days with flow >= 4
    baseProbability?: number;
  },
  randomRoll?: number,
  multiplierRandom?: number
): CriticalSurgeResult {
  const baseP = params.baseProbability ?? 0.10; // 10% base
  
  const difficultyBonus = {
    trivial: 0.0,
    easy: 0.02,
    medium: 0.05,
    hard: 0.10,
  }[params.difficulty ?? 'medium'];

  const onTimeBonus = params.isOnTime ? 0.05 : 0.0;
  const flowBonus = params.flowScore ? Math.max(0, (params.flowScore - 3) * 0.03) : 0.0;
  const streakBonus = params.rpeStreak ? Math.min(0.08, params.rpeStreak * 0.015) : 0.0;

  const totalProbability = Math.min(0.50, Math.max(0.05, baseP + difficultyBonus + onTimeBonus + flowBonus + streakBonus));
  const roll = randomRoll !== undefined ? randomRoll : Math.random();
  const isCritical = roll < totalProbability;

  if (!isCritical) {
    return {
      isCritical: false,
      multiplier: 1.0,
      effectiveXp: params.baseXp,
      effectiveGold: params.baseGold,
      surgeType: 'normal',
      probability: totalProbability,
    };
  }

  // Calculate multiplier between 1.5x and 2.5x
  const multRoll = multiplierRandom !== undefined ? multiplierRandom : Math.random();
  const isJackpot = multRoll >= 0.85;
  const multiplier = isJackpot
    ? 2.0 + (multRoll - 0.85) / 0.15 * 0.5 // 2.0x to 2.5x
    : 1.5 + multRoll / 0.85 * 0.5; // 1.5x to 2.0x

  const roundedMultiplier = Math.round(multiplier * 100) / 100;
  const effectiveXp = Math.round(params.baseXp * roundedMultiplier);
  const effectiveGold = Math.round(params.baseGold * roundedMultiplier);

  return {
    isCritical: true,
    multiplier: roundedMultiplier,
    effectiveXp,
    effectiveGold,
    surgeType: isJackpot ? 'jackpot_crit' : 'flow_crit',
    probability: totalProbability,
  };
}

/**
 * Generates an item from the 4-tier Epistemic Mystery Loot Table:
 * - Common: 60%
 * - Uncommon: 25%
 * - Rare: 10%
 * - Legendary (Celestial Relic): 5%
 */
export function generateMysteryLoot(
  rarityRoll?: number,
  itemSelectionRoll?: number
): LootItem {
  const rRoll = rarityRoll !== undefined ? rarityRoll : Math.random();
  const iRoll = itemSelectionRoll !== undefined ? itemSelectionRoll : Math.random();

  if (rRoll < 0.60) {
    // Common: Spark of Clarity (+15 to +30 XP, or +5 to +10 Gold)
    if (iRoll < 0.50) {
      return {
        id: `loot-spark-xp-${Math.floor(iRoll * 10000)}`,
        name: 'Spark of Clarity',
        description: 'A sudden burst of lucidity that grants immediate bonus XP.',
        rarity: 'common',
        type: 'bonus_xp',
        properties: { xpValue: 25 },
      };
    } else {
      return {
        id: `loot-spark-gold-${Math.floor(iRoll * 10000)}`,
        name: 'Pocket of Solar Coins',
        description: 'A small cache of minted gold coins found on your journey.',
        rarity: 'common',
        type: 'gold_cache',
        properties: { goldValue: 8 },
      };
    }
  }

  if (rRoll < 0.85) {
    // Uncommon: Astral Focus Catalyst (15-min 1.5x XP Boost) or Large Gold Cache
    if (iRoll < 0.65) {
      return {
        id: `loot-astral-potion-${Math.floor(iRoll * 10000)}`,
        name: 'Elixir of Astral Focus',
        description: 'Consumable potion: 1.5x XP multiplier on all habit check-ins for the next 30 minutes.',
        rarity: 'uncommon',
        type: 'xp_boost_potion',
        properties: { durationMinutes: 30, xpMultiplier: 1.5 },
      };
    } else {
      return {
        id: `loot-astral-gold-${Math.floor(iRoll * 10000)}`,
        name: 'Treasury of Astral Ingots',
        description: 'A glowing pouch containing a substantial bounty of 30 gold.',
        rarity: 'uncommon',
        type: 'gold_cache',
        properties: { goldValue: 30 },
      };
    }
  }

  if (rRoll < 0.95) {
    // Rare: Mythic Aegis Fragment (Streak Shield Shard)
    return {
      id: `loot-shield-shard-${Math.floor(iRoll * 10000)}`,
      name: 'Aegis Shield Shard',
      description: 'A crystalline fragment of an unbroken streak shield. Collect 3 to forge a full Shield.',
      rarity: 'rare',
      type: 'shield_shard',
      properties: { shieldShardCount: 1 },
    };
  }

  // Legendary (Celestial Relic: 5%)
  const relics: Array<{ id: CelestialRelicId; name: string; description: string; passiveEffect: string }> = [
    {
      id: 'aegis_chronos',
      name: 'Aegis of Chronos',
      description: 'An ancient relic that bends the evening timeline.',
      passiveEffect: 'Grants +60 minutes to all evening grace periods before a habit expires.',
    },
    {
      id: 'chameleon_feather',
      name: 'Plume of the Chameleon',
      description: 'An ethereal feather of total context adaptability.',
      passiveEffect: 'Reduces contextual life-shift friction penalties by 50%.',
    },
    {
      id: 'phoenix_talisman',
      name: 'Phoenix Heart Talisman',
      description: 'A glowing ember pulsing with eternal rebirth.',
      passiveEffect: 'Awards +25% extra Phoenix Shards whenever a streak is transmuted.',
    },
    {
      id: 'flow_prism',
      name: 'Prism of Deep Resonance',
      description: 'A crystal that aligns biological circadian flow.',
      passiveEffect: 'Increases Critical Flow Surge probability by +10%.',
    },
    {
      id: 'zephyr_sandals',
      name: 'Sandals of the Zephyr',
      description: 'Lightweight footwear woven from morning breeze.',
      passiveEffect: 'Earns double gold on any habit completed before 09:00 AM.',
    },
  ];

  const selectedRelic = relics[Math.floor(iRoll * relics.length)] ?? relics[0];
  return {
    id: `loot-relic-${selectedRelic.id}`,
    name: selectedRelic.name,
    description: selectedRelic.description,
    rarity: 'legendary',
    type: 'celestial_relic',
    properties: {
      relicId: selectedRelic.id,
      passiveEffect: selectedRelic.passiveEffect,
    },
  };
}

/**
 * Calculates Phoenix Shards earned when transmuting a fractured streak.
 * Transmutes sunk cost into permanent motivational currency.
 * Formula:
 * Shards = round( (12 * ln(1 + streak) + 3.5 * sqrt(streak)) * max(0.6, automaticity) )
 */
export function calculatePhoenixShards(
  streakLength: number,
  automaticity: number = 0.8
): number {
  if (streakLength < 1) return 0;
  
  const clampedAuto = Math.max(0.6, Math.min(1.0, automaticity));
  const logarithmicBase = 12 * Math.log(1 + streakLength);
  const squareRootTail = 3.5 * Math.sqrt(streakLength);
  
  const rawShards = (logarithmicBase + squareRootTail) * clampedAuto;
  return Math.max(1, Math.round(rawShards));
}

/**
 * Generates an inspiring, non-punitive epitaph for the Hall of Monuments.
 */
export function generateMonumentEpitaph(habitTitle: string, streakLength: number): string {
  if (streakLength >= 100) {
    return `The Century Citadel of "${habitTitle}" stood proud across ${streakLength} dawn sunrises. Its legacy is permanently etched into your soul.`;
  }
  if (streakLength >= 30) {
    return `The ${streakLength}-Day Pillar of "${habitTitle}" forged deep neuroplastic roots. The flame never dies; it simply prepares to soar higher.`;
  }
  if (streakLength >= 7) {
    return `A brave momentum of ${streakLength} days for "${habitTitle}". Every single repetition has shaped your character.`;
  }
  return `The seed of "${habitTitle}" took root over ${streakLength} days. Its energy returns to fuel your next rise.`;
}

/**
 * Transmutes a broken streak into a permanent Monument of Persistence,
 * awarding Phoenix Shards and activating the 72-hour Phoenix Rising Rebound Buff.
 */
export function transmuteStreakToPhoenixMonument(
  params: {
    habitId: string;
    habitTitle: string;
    streakLength: number;
    startDate: string;
    endDate: string;
    totalCheckins: number;
    automaticity?: number;
    currentShards?: number;
    idGenerator?: () => string;
  },
  nowIsoString?: string
): PhoenixTransmutationResult {
  const now = nowIsoString ?? new Date().toISOString();
  const shardsAwarded = calculatePhoenixShards(params.streakLength, params.automaticity ?? 0.8);
  const updatedShardsTotal = (params.currentShards ?? 0) + shardsAwarded;

  const monumentId = params.idGenerator ? params.idGenerator() : `monument-${Date.now()}`;
  const monument: PhoenixMonument = {
    id: monumentId,
    habitId: params.habitId,
    habitTitle: params.habitTitle,
    streakLength: params.streakLength,
    startDate: params.startDate,
    endDate: params.endDate,
    totalCheckins: params.totalCheckins,
    shardsAwarded,
    epitaph: generateMonumentEpitaph(params.habitTitle, params.streakLength),
    createdAt: now,
  };

  // Rebound Buff expires 72 hours from now
  const nowMs = new Date(now).getTime();
  const expiresAtMs = nowMs + 72 * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();

  const reboundBuff: PhoenixReboundBuff = {
    habitId: params.habitId,
    expiresAt,
    xpBonusPercent: 25, // +25% XP bonus on restarts
    graceBufferDays: 1, // 1-day safety grace buffer
  };

  return {
    shardsAwarded,
    monument,
    reboundBuff,
    updatedShardsTotal,
  };
}

/**
 * Checks if a habit has an active Phoenix Rising Rebound Buff.
 */
export function evaluateActiveReboundBuff(
  buffs: PhoenixReboundBuff[],
  targetHabitId: string,
  currentIsoTime?: string
): { hasActiveBuff: boolean; xpMultiplier: number; graceDaysRemaining: number } {
  const nowMs = currentIsoTime ? new Date(currentIsoTime).getTime() : Date.now();
  
  const matchingBuff = buffs.find(
    (b) => b.habitId === targetHabitId && new Date(b.expiresAt).getTime() > nowMs
  );

  if (!matchingBuff) {
    return {
      hasActiveBuff: false,
      xpMultiplier: 1.0,
      graceDaysRemaining: 0,
    };
  }

  const msRemaining = new Date(matchingBuff.expiresAt).getTime() - nowMs;
  const daysRemaining = Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000)));

  return {
    hasActiveBuff: true,
    xpMultiplier: 1.0 + matchingBuff.xpBonusPercent / 100,
    graceDaysRemaining: Math.min(matchingBuff.graceBufferDays, daysRemaining),
  };
}

/**
 * Combines Aegis Shield Fragments into complete usable Streak Shields.
 * 3 fragments = 1 full Streak Shield.
 */
export function combineShieldShards(
  currentShards: number,
  shardsPerShield: number = 3
): { forgedShields: number; remainingShards: number } {
  const forgedShields = Math.floor(currentShards / shardsPerShield);
  const remainingShards = currentShards % shardsPerShield;
  return { forgedShields, remainingShards };
}

/**
 * Applies passive benefits from equipped Celestial Relics.
 */
export function applyCelestialRelicBonus(
  relics: string[],
  context: {
    xp: number;
    gold: number;
    gracePeriodMinutes: number;
    frictionScore: number;
    transmutationShards: number;
    isMorning?: boolean;
  }
): {
  effectiveXp: number;
  effectiveGold: number;
  effectiveGracePeriodMinutes: number;
  effectiveFrictionScore: number;
  effectiveTransmutationShards: number;
} {
  let effectiveXp = context.xp;
  let effectiveGold = context.gold;
  let effectiveGracePeriodMinutes = context.gracePeriodMinutes;
  let effectiveFrictionScore = context.frictionScore;
  let effectiveTransmutationShards = context.transmutationShards;

  const equipped = new Set(relics);

  if (equipped.has('aegis_chronos')) {
    effectiveGracePeriodMinutes += 60;
  }
  if (equipped.has('chameleon_feather')) {
    effectiveFrictionScore = Math.max(0.5, effectiveFrictionScore * 0.5);
  }
  if (equipped.has('phoenix_talisman')) {
    effectiveTransmutationShards = Math.round(effectiveTransmutationShards * 1.25);
  }
  if (equipped.has('zephyr_sandals') && context.isMorning) {
    effectiveGold *= 2;
  }

  return {
    effectiveXp,
    effectiveGold,
    effectiveGracePeriodMinutes,
    effectiveFrictionScore,
    effectiveTransmutationShards,
  };
}
