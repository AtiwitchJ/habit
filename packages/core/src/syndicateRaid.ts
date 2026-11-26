// Cooperative Syndicate Raids, Asynchronous Body Doubling & Shielded Social Synergy Architecture (Sprint 27)
// Pure TypeScript domain logic: Archetype kinetic raid damage, Aegis shield absorption,
// Toxic-guilt glitch accumulator, Autonomous Compassionate Sanctuary, Asynchronous Body Doubling (Aura Echoes),
// and Gini-fair tiered raid loot distribution.

export type HeroArchetype = 'vanguard' | 'sage' | 'guardian' | 'ranger';

export type RaidQuestStatus = 'recruiting' | 'active' | 'victory' | 'failed' | 'expired';

export type MicroSparkType = 'fire' | 'shield' | 'water' | 'momentum';

export type SanctuaryReason = 'illness' | 'mental_exhaustion' | 'travel' | 'low_battery' | 'family_emergency';

export interface RaidBossTemplate {
  id: string;
  name: string;
  title: string;
  avatar: string;
  baseHp: number;
  baseAttackPower: number;
  durationHours: number;
  description: string;
  elementWeakness?: string;
}

export interface RaidLootReward {
  tier: 'mvp' | 'vanguard' | 'stalwart';
  xpReward: number;
  goldReward: number;
  valorCrests: number;
  bonusItemName?: string;
}

export interface AuraEcho {
  userId: string;
  displayName: string;
  habitName: string;
  category: string;
  timestamp: string; // ISO 8601
  expiresAt: string; // ISO 8601
  mood?: string;
  sparksReceived: Record<MicroSparkType, number>;
}

export interface RaidParticipant {
  userId: string;
  displayName: string;
  archetype: HeroArchetype;
  level: number;
  streak: number;
  damageDealt: number;
  shieldContributed: number;
  checkinCount: number;
  lastActiveAt: string;
  inSanctuary: boolean;
  sanctuaryReason?: SanctuaryReason;
}

export interface SyndicateRaidQuest {
  id: string;
  templateId: string;
  bossName: string;
  bossAvatar: string;
  maxHp: number;
  currentHp: number;
  partyAegisShield: number;
  bossGlitchEnergy: number;
  bossAttackPower: number;
  enragePhase: 1 | 2 | 3; // 1 = Normal, 2 = Enraged (<= 50% HP), 3 = Frenzy (<= 20% HP)
  status: RaidQuestStatus;
  startedAt: string;
  expiresAt: string;
  resolvedAt?: string;
  distortionDebuffActive: boolean;
}

export interface KineticDamageParams {
  habitCategory: string;
  habitWeight?: number; // 1 to 5 (default 1)
  streak?: number;
  archetype: HeroArchetype;
  isCriticalSurge?: boolean;
  hasRecentAuraResonance?: boolean;
}

export interface KineticDamageResult {
  kineticDamage: number;
  shieldGenerated: number;
  isCrit: boolean;
  resonanceBonusApplied: boolean;
  archetypeAffinityApplied: boolean;
  breakdown: {
    base: number;
    streakMultiplier: number;
    affinityMultiplier: number;
    resonanceMultiplier: number;
    critMultiplier: number;
  };
}

export interface BossTurnResolution {
  previousHp: number;
  currentHp: number;
  previousShield: number;
  currentShield: number;
  glitchDamageAttempted: number;
  damageAbsorbedByShield: number;
  excessDamageToTeam: number;
  distortionTriggered: boolean;
  enrageTransitioned: boolean;
  newEnragePhase: 1 | 2 | 3;
  status: RaidQuestStatus;
  sanctuaryMembersCount: number;
  activeMembersCount: number;
}

export interface PlayerLootClaim {
  userId: string;
  tier: 'mvp' | 'vanguard' | 'stalwart' | 'ineligible';
  contributionRatio: number;
  rewards: RaidLootReward | null;
}

/**
 * Standard Boss Templates for Habitica-inspired epic group challenges
 */
export const RAID_BOSS_TEMPLATES: Record<string, RaidBossTemplate> = {
  procrastination_behemoth: {
    id: 'procrastination_behemoth',
    name: 'The Procrastination Behemoth',
    title: 'Titan of Frozen Ambition',
    avatar: '🦥',
    baseHp: 1500,
    baseAttackPower: 25,
    durationHours: 72,
    description: 'A lumbering colossus that feeds on delayed tasks and excuses. Shrugging off inertia is its primary weakness.',
    elementWeakness: 'fitness',
  },
  hydra_of_distraction: {
    id: 'hydra_of_distraction',
    name: 'Hydra of Fragmented Focus',
    title: 'Serpent of 10,000 Notifications',
    avatar: '🐍',
    baseHp: 2400,
    baseAttackPower: 35,
    durationHours: 96,
    description: 'Each severed head sprouts three open browser tabs and two notification pings. Slain only by unbroken deep work.',
    elementWeakness: 'learning',
  },
  chronos_the_devourer: {
    id: 'chronos_the_devourer',
    name: 'Chronos the Minute Thief',
    title: 'Eater of Stolen Evenings',
    avatar: '⏳',
    baseHp: 3600,
    baseAttackPower: 50,
    durationHours: 120,
    description: 'Siphons hours into mindless doomscrolling voids. Demands strict circadian discipline and steady habit pacing.',
    elementWeakness: 'mindfulness',
  },
};

/**
 * Calculates kinetic raid damage and Aegis shield generation from habit check-ins
 */
export function calculateKineticRaidDamage(params: KineticDamageParams): KineticDamageResult {
  const baseWeight = Math.max(1, Math.min(5, params.habitWeight ?? 1));
  const basePoints = baseWeight * 20;

  // Streak Multiplier: Logarithmic scaling to reward consistency without runaway inflation
  const streak = Math.max(0, params.streak ?? 0);
  const streakMultiplier = 1 + Math.log10(streak + 1) * 0.25;

  // Archetype Category Affinity (+35% affinity bonus)
  let affinityMultiplier = 1.0;
  let archetypeAffinityApplied = false;
  const category = (params.habitCategory || '').toLowerCase();

  if (params.archetype === 'vanguard') {
    // Physical, Fitness, Movement, Health
    if (['fitness', 'health', 'workout', 'physical', 'sport'].includes(category)) {
      affinityMultiplier = 1.35;
      archetypeAffinityApplied = true;
    }
  } else if (params.archetype === 'sage') {
    // Learning, Deep Work, Reading, Coding, Study
    if (['learning', 'work', 'study', 'reading', 'deep_work', 'productivity'].includes(category)) {
      affinityMultiplier = 1.35;
      archetypeAffinityApplied = true;
    }
  } else if (params.archetype === 'guardian') {
    // Mindfulness, Sleep, Hydration, Recovery, Self-Care
    if (['mindfulness', 'meditation', 'sleep', 'hydration', 'self_care', 'recovery'].includes(category)) {
      affinityMultiplier = 1.35;
      archetypeAffinityApplied = true;
    }
  } else if (params.archetype === 'ranger') {
    // Habits with nature, walking, outdoor, habits with high variety
    if (['outdoor', 'nature', 'walking', 'habits', 'creative'].includes(category)) {
      affinityMultiplier = 1.35;
      archetypeAffinityApplied = true;
    }
  }

  // Resonance Multiplier (Asynchronous Body Doubling within 45m of peer)
  const resonanceMultiplier = params.hasRecentAuraResonance ? 1.2 : 1.0;

  // Critical Surge Multiplier
  const critMultiplier = params.isCriticalSurge ? (params.archetype === 'ranger' ? 2.25 : 1.75) : 1.0;

  const totalRawPower = Math.round(
    basePoints * streakMultiplier * affinityMultiplier * resonanceMultiplier * critMultiplier
  );

  let kineticDamage = totalRawPower;
  let shieldGenerated = 0;

  // Guardian Archetype redirects 40% of damage into Team Aegis Shield with a 1.3x amplification
  if (params.archetype === 'guardian') {
    kineticDamage = Math.round(totalRawPower * 0.6);
    shieldGenerated = Math.round(totalRawPower * 0.4 * 1.3);
  } else {
    // Non-guardians still generate a modest 10% baseline shield contribution
    shieldGenerated = Math.round(totalRawPower * 0.1);
  }

  return {
    kineticDamage,
    shieldGenerated,
    isCrit: !!params.isCriticalSurge,
    resonanceBonusApplied: !!params.hasRecentAuraResonance,
    archetypeAffinityApplied,
    breakdown: {
      base: basePoints,
      streakMultiplier: Number(streakMultiplier.toFixed(3)),
      affinityMultiplier,
      resonanceMultiplier,
      critMultiplier,
    },
  };
}

/**
 * Resolves a Boss Turn / Daily Cycle safely with the Toxic-Guilt Shield Protocol.
 * Missed habits generate Glitch Energy ONLY for active non-sanctuary participants.
 * The Aegis Shield absorbs the damage, preventing direct player HP/gear destruction.
 */
export function resolveBossTurnWithAegisShield(
  quest: SyndicateRaidQuest,
  participants: RaidParticipant[],
  missedHabitsCountByMember: Record<string, number>
): BossTurnResolution {
  const previousHp = quest.currentHp;
  const previousShield = quest.partyAegisShield;

  // 1. Calculate Glitch Energy from active members only
  let newGlitchEnergy = quest.bossGlitchEnergy;
  let activeMembersCount = 0;
  let sanctuaryMembersCount = 0;

  for (const p of participants) {
    if (p.inSanctuary) {
      sanctuaryMembersCount++;
      continue; // ZERO glitch penalty for members in compassionate sanctuary
    }
    activeMembersCount++;
    const missed = missedHabitsCountByMember[p.userId] || 0;
    if (missed > 0) {
      newGlitchEnergy += missed * 10;
    }
  }

  // Enrage attack modifier based on Boss HP thresholds
  let enrageMod = 1.0;
  if (quest.enragePhase === 2) enrageMod = 1.3;
  if (quest.enragePhase === 3) enrageMod = 1.7;

  const glitchDamageAttempted = Math.round(newGlitchEnergy * (quest.bossAttackPower / 25) * enrageMod);

  // 2. Aegis Shield Absorption
  let currentShield = previousShield;
  let damageAbsorbedByShield = 0;
  let excessDamageToTeam = 0;
  let distortionTriggered = false;

  if (currentShield >= glitchDamageAttempted) {
    damageAbsorbedByShield = glitchDamageAttempted;
    currentShield -= glitchDamageAttempted;
    // Glitch energy is fully discharged and neutralized
    newGlitchEnergy = 0;
  } else {
    damageAbsorbedByShield = currentShield;
    excessDamageToTeam = glitchDamageAttempted - currentShield;
    currentShield = 0;
    // Excess glitch triggers a non-lethal temporal distortion rather than wiping levels/gear
    distortionTriggered = true;
    newGlitchEnergy = Math.max(0, newGlitchEnergy - Math.round(damageAbsorbedByShield / (quest.bossAttackPower / 25)));
  }

  // 3. Determine new Enrage Phase based on current Boss HP
  let newEnragePhase = quest.enragePhase;
  const hpRatio = quest.currentHp / quest.maxHp;
  if (hpRatio <= 0.2) {
    newEnragePhase = 3;
  } else if (hpRatio <= 0.5) {
    newEnragePhase = 2;
  } else {
    newEnragePhase = 1;
  }
  const enrageTransitioned = newEnragePhase !== quest.enragePhase;

  // 4. Update Quest Status
  let status: RaidQuestStatus = quest.status;
  if (quest.currentHp <= 0) {
    status = 'victory';
  } else if (new Date(quest.expiresAt).getTime() <= Date.now()) {
    status = 'failed';
  }

  return {
    previousHp,
    currentHp: quest.currentHp,
    previousShield,
    currentShield,
    glitchDamageAttempted,
    damageAbsorbedByShield,
    excessDamageToTeam,
    distortionTriggered,
    enrageTransitioned,
    newEnragePhase,
    status,
    sanctuaryMembersCount,
    activeMembersCount,
  };
}

/**
 * Creates an Asynchronous Body Doubling Aura Echo beacon valid for 60 minutes
 */
export function publishAuraEcho(
  userId: string,
  displayName: string,
  habitName: string,
  category: string,
  mood?: string,
  customDurationMinutes: number = 60
): AuraEcho {
  const now = new Date();
  const expires = new Date(now.getTime() + customDurationMinutes * 60 * 1000);

  return {
    userId,
    displayName,
    habitName,
    category,
    timestamp: now.toISOString(),
    expiresAt: expires.toISOString(),
    mood: mood || 'focused',
    sparksReceived: {
      fire: 0,
      shield: 0,
      water: 0,
      momentum: 0,
    },
  };
}

/**
 * Checks whether an incoming check-in aligns with an active Aura Echo (within resonance window)
 */
export function checkAuraResonance(
  aura: AuraEcho,
  checkinTimeIso: string = new Date().toISOString()
): { isResonating: boolean; remainingMinutes: number; auraOwner: string } {
  const nowMs = new Date(checkinTimeIso).getTime();
  const expiresMs = new Date(aura.expiresAt).getTime();
  const diffMs = expiresMs - nowMs;

  if (diffMs > 0) {
    return {
      isResonating: true,
      remainingMinutes: Math.ceil(diffMs / 60000),
      auraOwner: aura.displayName,
    };
  }

  return {
    isResonating: false,
    remainingMinutes: 0,
    auraOwner: aura.displayName,
  };
}

/**
 * Dispatches a lightweight social Micro-Spark to a teammate's Aura,
 * reinforcing connection and adding +5 Aegis Shield to the team pool.
 */
export function applyMicroSpark(
  aura: AuraEcho,
  sparkType: MicroSparkType,
  currentAegisShield: number
): { updatedAura: AuraEcho; updatedShield: number; toastMessage: string } {
  const updatedAura: AuraEcho = {
    ...aura,
    sparksReceived: {
      ...aura.sparksReceived,
      [sparkType]: (aura.sparksReceived[sparkType] || 0) + 1,
    },
  };

  const shieldBonus = sparkType === 'shield' ? 10 : 5;
  const updatedShield = currentAegisShield + shieldBonus;

  const sparkEmojis: Record<MicroSparkType, string> = {
    fire: '🔥',
    shield: '🛡️',
    water: '💧',
    momentum: '⚡',
  };

  const toastMessage = `Sent ${sparkEmojis[sparkType]} spark to ${aura.displayName}! +${shieldBonus} Aegis Shield added.`;

  return {
    updatedAura,
    updatedShield,
    toastMessage,
  };
}

/**
 * Sets a participant's Autonomous Compassionate Sanctuary mode.
 * Shields the team from the participant's missed habits and protects the participant from guilt.
 */
export function toggleCompassionateSanctuary(
  participant: RaidParticipant,
  enable: boolean,
  reason?: SanctuaryReason
): RaidParticipant {
  return {
    ...participant,
    inSanctuary: enable,
    sanctuaryReason: enable ? (reason || 'mental_exhaustion') : undefined,
  };
}

/**
 * Dynamically scales Boss HP and duration based on active party headcount and average level.
 */
export function scaleRaidBossForParty(
  template: RaidBossTemplate,
  participants: RaidParticipant[]
): { scaledHp: number; scaledAttack: number; durationHours: number } {
  const activeCount = Math.max(1, participants.filter((p) => !p.inSanctuary).length);
  const avgLevel = participants.reduce((acc, p) => acc + p.level, 0) / Math.max(1, participants.length);

  // Scaling formula: 1 player = 100%, each additional player adds 70% of base HP
  const headcountFactor = 1 + (activeCount - 1) * 0.7;
  const levelFactor = 1 + (Math.max(1, avgLevel) - 1) * 0.05;

  const scaledHp = Math.round(template.baseHp * headcountFactor * levelFactor);
  const scaledAttack = Math.round(template.baseAttackPower * (1 + (activeCount - 1) * 0.25));

  return {
    scaledHp,
    scaledAttack,
    durationHours: template.durationHours,
  };
}

/**
 * Calculates Gini-fair tiered raid loot distribution.
 * All participants with >= 1 check-in receive the Victory Cache.
 * Top contributors receive MVP and Vanguard status with extra Valor Crests.
 */
export function calculateRaidLootDistribution(
  quest: SyndicateRaidQuest,
  participants: RaidParticipant[]
): PlayerLootClaim[] {
  const totalDamage = participants.reduce((acc, p) => acc + p.damageDealt, 0);

  // Sort participants by total contribution (damage + shield * 0.8)
  const scoredParticipants = participants.map((p) => ({
    participant: p,
    totalContributionScore: p.damageDealt + p.shieldContributed * 0.8,
  })).sort((a, b) => b.totalContributionScore - a.totalContributionScore);

  const claims: PlayerLootClaim[] = [];

  for (let i = 0; i < scoredParticipants.length; i++) {
    const { participant, totalContributionScore } = scoredParticipants[i];

    // Anti-free-rider check: Must have at least 1 checkin or contribution
    if (participant.checkinCount < 1 && totalContributionScore === 0) {
      claims.push({
        userId: participant.userId,
        tier: 'ineligible',
        contributionRatio: 0,
        rewards: null,
      });
      continue;
    }

    const ratio = totalDamage > 0 ? Number((participant.damageDealt / totalDamage).toFixed(4)) : 0;

    let tier: 'mvp' | 'vanguard' | 'stalwart' = 'stalwart';
    let xpReward = 150;
    let goldReward = 50;
    let valorCrests = 1;
    let bonusItemName: string | undefined;

    if (i === 0 && scoredParticipants.length > 1) {
      tier = 'mvp';
      xpReward = 400;
      goldReward = 150;
      valorCrests = 5;
      bonusItemName = 'Crown of the Syndicate Champion';
    } else if (i < Math.ceil(scoredParticipants.length * 0.4)) {
      tier = 'vanguard';
      xpReward = 250;
      goldReward = 90;
      valorCrests = 3;
      bonusItemName = 'Vanguard War Horn';
    } else {
      tier = 'stalwart';
      xpReward = 150;
      goldReward = 50;
      valorCrests = 1;
    }

    claims.push({
      userId: participant.userId,
      tier,
      contributionRatio: ratio,
      rewards: {
        tier,
        xpReward,
        goldReward,
        valorCrests,
        bonusItemName,
      },
    });
  }

  return claims;
}
