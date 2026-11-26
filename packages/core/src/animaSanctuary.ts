/**
 * @file packages/core/src/animaSanctuary.ts
 * @description Autonomous Habit Familiar, Archetypal Anima Resonance & Zero-Guilt Expedition Sanctuary
 * Benchmark: Finch (Self-Care Pet), Voidpet (Emotional Resonance), Amaru & Kinder World
 */

export type ElementalAspect = 'ignis' | 'aqua' | 'terra' | 'zephyr' | 'aether';

export type EvolutionStage = 'hatchling' | 'fledgling' | 'guardian' | 'elder_paragon';

export type FamiliarState = 'idle' | 'expedition' | 'resting' | 'sleeping' | 'slumbering';

export type SanctuaryPerk = 
  | 'cozy_purr'
  | 'starlight_compass'
  | 'raid_aegis_cheer'
  | 'prana_wellspring';

export interface PersonalityTraits {
  curiosity: number; // 0 to 100
  resilience: number; // 0 to 100
  compassion: number; // 0 to 100
  grit: number; // 0 to 100
}

export interface ElementalAffinities {
  ignis: number;
  aqua: number;
  terra: number;
  zephyr: number;
  aether: number;
}

export interface ExpeditionDiscovery {
  id: string;
  biome: string;
  title: string;
  storySnippet: string;
  question: string;
  choiceA: {
    label: string;
    traitDeltas: Partial<PersonalityTraits>;
    aspectDelta: ElementalAspect;
  };
  choiceB: {
    label: string;
    traitDeltas: Partial<PersonalityTraits>;
    aspectDelta: ElementalAspect;
  };
  relicReward?: {
    id: string;
    name: string;
    rarity: 'common' | 'rare' | 'astral';
    icon: string;
  };
}

export interface ActiveExpedition {
  id: string;
  biome: string;
  dispatchedAt: number; // Unix timestamp ms
  baseDurationMinutes: number;
  acceleratedMinutes: number;
  targetAspect: ElementalAspect;
  discovery: ExpeditionDiscovery;
  resolved: boolean;
}

export interface AnimaFamiliar {
  id: string;
  userId: string;
  name: string;
  stage: EvolutionStage;
  level: number;
  exp: number;
  prana: number;
  maxPrana: number;
  state: FamiliarState;
  dominantAspect: ElementalAspect;
  affinities: ElementalAffinities;
  personality: PersonalityTraits;
  activeExpedition: ActiveExpedition | null;
  lastPetTimestamp: number;
  dailyPetCount: number;
  lastActiveTimestamp: number;
  homecomingCount: number;
  unlockedPerks: SanctuaryPerk[];
}

export interface PranaCalculationInput {
  basePrana?: number;
  difficulty?: number; // 1 to 5 (default 3)
  automaticity?: number; // 0.0 to 1.0 (SRBAI)
  isCircadianOptimal?: boolean; // In peak circadian focus zone (+25%)
  category?: string; // Habit category for aspect attribution
}

export interface PranaReward {
  pranaEarned: number;
  xpEarned: number;
  aspectAttributed: ElementalAspect;
  noveltyBonus: boolean;
  circadianBonus: boolean;
}

export interface PettingResult {
  success: boolean;
  message: string;
  pranaAwarded: number;
  xpAwarded: number;
  soundCue: string;
  particles: string[];
}

export interface BiomeConfig {
  id: string;
  name: string;
  description: string;
  pranaCost: number;
  durationMinutes: number;
  preferredAspect: ElementalAspect;
  minStage: EvolutionStage;
  discoveries: ExpeditionDiscovery[];
}

/**
 * Stage progression thresholds and perks
 */
export const EVOLUTION_TIERS: Record<EvolutionStage, { minLevel: number; maxLevel: number; perk: SanctuaryPerk; title: string }> = {
  hatchling: { minLevel: 1, maxLevel: 4, perk: 'cozy_purr', title: 'Hatchling Wisp' },
  fledgling: { minLevel: 5, maxLevel: 11, perk: 'starlight_compass', title: 'Fledgling Seeker' },
  guardian: { minLevel: 12, maxLevel: 24, perk: 'raid_aegis_cheer', title: 'Sanctuary Guardian' },
  elder_paragon: { minLevel: 25, maxLevel: 999, perk: 'prana_wellspring', title: 'Elder Paragon' },
};

/**
 * Standard biomes available for expeditions
 */
export const BIOMES: Record<string, BiomeConfig> = {
  whispering_grove: {
    id: 'whispering_grove',
    name: 'Whispering Grove',
    description: 'A tranquil forest where ancient moss-covered trees whisper forgotten wisdom.',
    pranaCost: 40,
    durationMinutes: 240, // 4 hours
    preferredAspect: 'terra',
    minStage: 'hatchling',
    discoveries: [
      {
        id: 'grove_ancient_oak',
        biome: 'whispering_grove',
        title: 'The Solitary Oak',
        storySnippet: 'Your familiar rested beneath a giant oak whose roots clasp deep into bedrock.',
        question: 'What is a small, quiet root in your daily routine that gives you hidden strength?',
        choiceA: {
          label: 'Taking slow morning breaths before checking notifications',
          traitDeltas: { compassion: 3, resilience: 2 },
          aspectDelta: 'aqua',
        },
        choiceB: {
          label: 'Showing up consistently even when enthusiasm fades',
          traitDeltas: { grit: 4, curiosity: 1 },
          aspectDelta: 'terra',
        },
        relicReward: {
          id: 'moss_agate',
          name: 'Verdant Moss Agate',
          rarity: 'common',
          icon: '🌿',
        },
      },
    ],
  },
  obsidian_caldera: {
    id: 'obsidian_caldera',
    name: 'Obsidian Caldera',
    description: 'A volcanic canyon of glowing embers, testing resolve and igniting latent passion.',
    pranaCost: 40,
    durationMinutes: 240,
    preferredAspect: 'ignis',
    minStage: 'hatchling',
    discoveries: [
      {
        id: 'caldera_ember_geyser',
        biome: 'obsidian_caldera',
        title: 'The Dancing Geyser',
        storySnippet: 'Leaping embers flared brightly, burning away stagnant fog.',
        question: 'When feeling resistance to a hard task, how do you kindle your spark?',
        choiceA: {
          label: 'Break the resistance into a sub-60 second micro-step',
          traitDeltas: { grit: 3, resilience: 3 },
          aspectDelta: 'ignis',
        },
        choiceB: {
          label: 'Explore why I am avoiding it with curious detachment',
          traitDeltas: { curiosity: 4, compassion: 2 },
          aspectDelta: 'zephyr',
        },
        relicReward: {
          id: 'pyrite_spark',
          name: 'Ember Pyrite Crystal',
          rarity: 'rare',
          icon: '🔥',
        },
      },
    ],
  },
  serene_steppes: {
    id: 'serene_steppes',
    name: 'Serene Steppes',
    description: 'Rolling windswept grasslands under an open sky, expanding mental clarity.',
    pranaCost: 40,
    durationMinutes: 240,
    preferredAspect: 'zephyr',
    minStage: 'hatchling',
    discoveries: [
      {
        id: 'steppes_wind_harp',
        biome: 'serene_steppes',
        title: 'The Aeolian Harp',
        storySnippet: 'Wind blowing through hollow bamboo reeds produced a calming melody.',
        question: 'How do you let turbulent thoughts pass through your mind without clutching them?',
        choiceA: {
          label: 'Label them gently like clouds floating across the sky',
          traitDeltas: { compassion: 4, resilience: 2 },
          aspectDelta: 'aqua',
        },
        choiceB: {
          label: 'Focus on tactile sensations of breathing in the present moment',
          traitDeltas: { resilience: 3, grit: 3 },
          aspectDelta: 'aether',
        },
        relicReward: {
          id: 'feather_zephyr',
          name: 'Songbird Silver Feather',
          rarity: 'common',
          icon: '🪶',
        },
      },
    ],
  },
  celestial_observatory: {
    id: 'celestial_observatory',
    name: 'Celestial Observatory',
    description: 'An ethereal mountain pinnacle reaching into constellations and timeless archetypes.',
    pranaCost: 50,
    durationMinutes: 360, // 6 hours
    preferredAspect: 'aether',
    minStage: 'fledgling',
    discoveries: [
      {
        id: 'observatory_starlight_astrolabe',
        biome: 'celestial_observatory',
        title: 'The Starlight Astrolabe',
        storySnippet: 'Ancient brass rings aligned with distant nebulae, revealing harmonic patterns.',
        question: 'Looking back on who you were a year ago, what is the greatest transformation?',
        choiceA: {
          label: 'I am far gentler and more forgiving with my own shortcomings',
          traitDeltas: { compassion: 5, resilience: 3 },
          aspectDelta: 'aether',
        },
        choiceB: {
          label: 'I learned to trust systems and small daily actions over fickle motivation',
          traitDeltas: { grit: 4, curiosity: 4 },
          aspectDelta: 'terra',
        },
        relicReward: {
          id: 'astral_prism',
          name: 'Starlight Astrolabe Lens',
          rarity: 'astral',
          icon: '✨',
        },
      },
    ],
  },
};

/**
 * Determine elemental aspect based on habit category
 */
export function mapCategoryToAspect(category?: string): ElementalAspect {
  if (!category) return 'aether';
  const c = category.toLowerCase();
  
  if (['fitness', 'workout', 'physical', 'movement', 'exercise', 'health_active', 'sport'].some(k => c.includes(k))) {
    return 'ignis';
  }
  if (['mental_health', 'journaling', 'therapy', 'sleep', 'gratitude', 'emotion', 'recovery'].some(k => c.includes(k))) {
    return 'aqua';
  }
  if (['finance', 'money', 'budget', 'chores', 'admin', 'cleaning', 'organization', 'discipline'].some(k => c.includes(k))) {
    return 'terra';
  }
  if (['reading', 'learning', 'study', 'coding', 'deep_work', 'intellect', 'language', 'focus'].some(k => c.includes(k))) {
    return 'zephyr';
  }
  
  return 'aether'; // Default: mindfulness, meditation, spiritual, social, kindness
}

/**
 * Calculate Prana and XP earned from completing a habit
 */
export function calculateHabitPranaReward(input: PranaCalculationInput): PranaReward {
  const base = input.basePrana ?? 10;
  const difficulty = Math.max(1, Math.min(5, input.difficulty ?? 3));
  const diffMultiplier = 1 + (difficulty - 1) * 0.20; // 1.0 to 1.8x
  
  const circadianBonus = input.isCircadianOptimal === true;
  const circadianMult = circadianBonus ? 1.25 : 1.00;
  
  // Novelty spark: habits with low automaticity (< 0.3) need higher behavioral reward
  const auto = Math.max(0, Math.min(1, input.automaticity ?? 0.5));
  let noveltyMult = 1.0;
  let isNovel = false;
  if (auto < 0.30) {
    noveltyMult = 1.50; // +50% Novelty Spark
    isNovel = true;
  } else if (auto < 0.70) {
    noveltyMult = 1.20;
  }

  const rawPrana = base * diffMultiplier * circadianMult * noveltyMult;
  const pranaEarned = Math.max(1, Math.round(rawPrana));
  const xpEarned = pranaEarned * 5;
  const aspectAttributed = mapCategoryToAspect(input.category);

  return {
    pranaEarned,
    xpEarned,
    aspectAttributed,
    noveltyBonus: isNovel,
    circadianBonus,
  };
}

/**
 * Initialize a new default Hatchling Familiar
 */
export function createInitialFamiliar(userId: string, name: string): AnimaFamiliar {
  return {
    id: `fam_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userId,
    name: name.trim() || 'Pip',
    stage: 'hatchling',
    level: 1,
    exp: 0,
    prana: 20,
    maxPrana: 100,
    state: 'idle',
    dominantAspect: 'aether',
    affinities: {
      ignis: 5,
      aqua: 5,
      terra: 5,
      zephyr: 5,
      aether: 10,
    },
    personality: {
      curiosity: 25,
      resilience: 25,
      compassion: 35,
      grit: 20,
    },
    activeExpedition: null,
    lastPetTimestamp: 0,
    dailyPetCount: 0,
    lastActiveTimestamp: Date.now(),
    homecomingCount: 0,
    unlockedPerks: ['cozy_purr'],
  };
}

/**
 * Determine stage and level based on XP
 * Formula: XP needed for next level = level * 100
 */
export function evaluateFamiliarGrowth(familiar: AnimaFamiliar, xpGained: number): {
  newLevel: number;
  newStage: EvolutionStage;
  stageEvolved: boolean;
  unlockedPerks: SanctuaryPerk[];
} {
  let currentLevel = familiar.level;
  let remainingExp = familiar.exp + Math.max(0, xpGained);

  while (true) {
    const xpThreshold = currentLevel * 100;
    if (remainingExp >= xpThreshold) {
      remainingExp -= xpThreshold;
      currentLevel += 1;
    } else {
      break;
    }
  }

  let newStage: EvolutionStage = 'hatchling';
  if (currentLevel >= EVOLUTION_TIERS.elder_paragon.minLevel) {
    newStage = 'elder_paragon';
  } else if (currentLevel >= EVOLUTION_TIERS.guardian.minLevel) {
    newStage = 'guardian';
  } else if (currentLevel >= EVOLUTION_TIERS.fledgling.minLevel) {
    newStage = 'fledgling';
  }

  const stageEvolved = newStage !== familiar.stage;
  const perks = new Set<SanctuaryPerk>(familiar.unlockedPerks);
  perks.add('cozy_purr');
  if (currentLevel >= 5) perks.add('starlight_compass');
  if (currentLevel >= 12) perks.add('raid_aegis_cheer');
  if (currentLevel >= 25) perks.add('prana_wellspring');

  return {
    newLevel: currentLevel,
    newStage,
    stageEvolved,
    unlockedPerks: Array.from(perks),
  };
}

/**
 * Recalculate dominant aspect based on current elemental affinities
 */
export function computeDominantAspect(affinities: ElementalAffinities): ElementalAspect {
  let highestAspect: ElementalAspect = 'aether';
  let highestValue = -1;

  const aspects: ElementalAspect[] = ['ignis', 'aqua', 'terra', 'zephyr', 'aether'];
  for (const aspect of aspects) {
    if (affinities[aspect] > highestValue) {
      highestValue = affinities[aspect];
      highestAspect = aspect;
    }
  }

  return highestAspect;
}

/**
 * Apply habit reward to familiar
 */
export function applyHabitToFamiliar(
  familiar: AnimaFamiliar,
  reward: PranaReward,
  currentTimestamp: number = Date.now()
): AnimaFamiliar {
  const updatedAffinities = { ...familiar.affinities };
  updatedAffinities[reward.aspectAttributed] += 2;

  const growth = evaluateFamiliarGrowth(familiar, reward.xpEarned);
  const dominantAspect = computeDominantAspect(updatedAffinities);
  const newPrana = Math.min(familiar.maxPrana, familiar.prana + reward.pranaEarned);

  // If in expedition, accelerate expedition remaining time by 30 mins
  let updatedExpedition = familiar.activeExpedition;
  if (updatedExpedition && !updatedExpedition.resolved) {
    updatedExpedition = {
      ...updatedExpedition,
      acceleratedMinutes: updatedExpedition.acceleratedMinutes + 30,
    };
  }

  return {
    ...familiar,
    exp: familiar.exp + reward.xpEarned,
    level: growth.newLevel,
    stage: growth.newStage,
    unlockedPerks: growth.unlockedPerks,
    prana: newPrana,
    affinities: updatedAffinities,
    dominantAspect,
    activeExpedition: updatedExpedition,
    lastActiveTimestamp: currentTimestamp,
    state: familiar.state === 'slumbering' ? 'idle' : familiar.state,
  };
}

/**
 * Pet the familiar (Micro-tactile interaction with anti-spam limiter)
 */
export function petFamiliar(familiar: AnimaFamiliar, nowMs: number = Date.now()): {
  updatedFamiliar: AnimaFamiliar;
  result: PettingResult;
} {
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const isNewDay = nowMs - familiar.lastPetTimestamp > ONE_DAY_MS;
  const dailyCount = isNewDay ? 0 : familiar.dailyPetCount;

  // Max 5 pets per day with reward
  if (dailyCount >= 5) {
    return {
      updatedFamiliar: {
        ...familiar,
        lastPetTimestamp: nowMs,
      },
      result: {
        success: false,
        message: `${familiar.name} is resting comfortably and purring softly. Give them space to dream!`,
        pranaAwarded: 0,
        xpAwarded: 0,
        soundCue: 'soft_snooze_purr',
        particles: ['💤', '✨'],
      },
    };
  }

  // 10s cooldown between taps
  if (nowMs - familiar.lastPetTimestamp < 10000 && dailyCount > 0) {
    return {
      updatedFamiliar: familiar,
      result: {
        success: false,
        message: `${familiar.name} happily accepted your snuggle!`,
        pranaAwarded: 0,
        xpAwarded: 0,
        soundCue: 'gentle_chirp',
        particles: ['❤️'],
      },
    };
  }

  const pranaBonus = 2;
  const xpBonus = 10;
  const newPrana = Math.min(familiar.maxPrana, familiar.prana + pranaBonus);
  const growth = evaluateFamiliarGrowth(familiar, xpBonus);

  return {
    updatedFamiliar: {
      ...familiar,
      prana: newPrana,
      exp: familiar.exp + xpBonus,
      level: growth.newLevel,
      stage: growth.newStage,
      unlockedPerks: growth.unlockedPerks,
      lastPetTimestamp: nowMs,
      dailyPetCount: dailyCount + 1,
      lastActiveTimestamp: nowMs,
    },
    result: {
      success: true,
      message: `${familiar.name} nuzzles your hand happily! (+${pranaBonus} Prana)`,
      pranaAwarded: pranaBonus,
      xpAwarded: xpBonus,
      soundCue: 'purr_sparkle_chime',
      particles: ['✨', '💖', '🌟'],
    },
  };
}

/**
 * Dispatch familiar on a biome expedition
 */
export function dispatchExpedition(
  familiar: AnimaFamiliar,
  biomeId: string,
  nowMs: number = Date.now()
): { success: boolean; familiar: AnimaFamiliar; error?: string } {
  if (familiar.state === 'expedition') {
    return { success: false, familiar, error: 'Familiar is already on an expedition!' };
  }
  if (familiar.state === 'slumbering') {
    return { success: false, familiar, error: 'Familiar is in gentle slumber. Wake them up first with an action.' };
  }

  const biome = BIOMES[biomeId];
  if (!biome) {
    return { success: false, familiar, error: `Biome '${biomeId}' does not exist.` };
  }

  // Check stage requirement
  const stageRanks: Record<EvolutionStage, number> = {
    hatchling: 1,
    fledgling: 2,
    guardian: 3,
    elder_paragon: 4,
  };
  if (stageRanks[familiar.stage] < stageRanks[biome.minStage]) {
    return {
      success: false,
      familiar,
      error: `Requires ${biome.minStage} stage to explore ${biome.name}.`,
    };
  }

  if (familiar.prana < biome.pranaCost) {
    return {
      success: false,
      familiar,
      error: `Insufficient Prana! Requires ${biome.pranaCost} Prana (Current: ${familiar.prana}).`,
    };
  }

  const discovery = biome.discoveries[0] || {
    id: `${biomeId}_default`,
    biome: biomeId,
    title: `Echoes of ${biome.name}`,
    storySnippet: 'Your familiar wandered through shimmering landscapes.',
    question: 'What moment brought you clarity today?',
    choiceA: {
      label: 'Focusing on present breath',
      traitDeltas: { resilience: 2, compassion: 2 },
      aspectDelta: biome.preferredAspect,
    },
    choiceB: {
      label: 'Taking one decisive step',
      traitDeltas: { grit: 3, curiosity: 2 },
      aspectDelta: biome.preferredAspect,
    },
  };

  const activeExpedition: ActiveExpedition = {
    id: `exp_${nowMs}_${Math.random().toString(36).substring(2, 6)}`,
    biome: biomeId,
    dispatchedAt: nowMs,
    baseDurationMinutes: biome.durationMinutes,
    acceleratedMinutes: 0,
    targetAspect: biome.preferredAspect,
    discovery,
    resolved: false,
  };

  return {
    success: true,
    familiar: {
      ...familiar,
      prana: familiar.prana - biome.pranaCost,
      state: 'expedition',
      activeExpedition,
      lastActiveTimestamp: nowMs,
    },
  };
}

/**
 * Check remaining expedition minutes
 */
export function getRemainingExpeditionMinutes(
  expedition: ActiveExpedition,
  nowMs: number = Date.now()
): number {
  if (expedition.resolved) return 0;
  const elapsedMinutes = Math.floor((nowMs - expedition.dispatchedAt) / 60000);
  const totalCompleted = elapsedMinutes + expedition.acceleratedMinutes;
  const remaining = expedition.baseDurationMinutes - totalCompleted;
  return Math.max(0, remaining);
}

/**
 * Check if expedition is complete and ready for return
 */
export function checkExpeditionStatus(
  familiar: AnimaFamiliar,
  nowMs: number = Date.now()
): { isComplete: boolean; remainingMinutes: number; familiar: AnimaFamiliar } {
  if (!familiar.activeExpedition || familiar.state !== 'expedition') {
    return { isComplete: false, remainingMinutes: 0, familiar };
  }

  const remaining = getRemainingExpeditionMinutes(familiar.activeExpedition, nowMs);
  if (remaining === 0) {
    return {
      isComplete: true,
      remainingMinutes: 0,
      familiar: {
        ...familiar,
        state: 'resting',
      },
    };
  }

  return { isComplete: false, remainingMinutes: remaining, familiar };
}

/**
 * Resolve expedition epiphany choice and update traits
 */
export function resolveExpeditionChoice(
  familiar: AnimaFamiliar,
  choice: 'A' | 'B',
  userJournalNote?: string
): {
  updatedFamiliar: AnimaFamiliar;
  gainedTraits: Partial<PersonalityTraits>;
  relicAwarded?: { id: string; name: string; rarity: string; icon: string };
} {
  const exp = familiar.activeExpedition;
  if (!exp) {
    throw new Error('No active expedition to resolve.');
  }

  const discovery = exp.discovery;
  const selectedChoice = choice === 'A' ? discovery.choiceA : discovery.choiceB;

  // Apply trait deltas (clamped 0 to 100)
  const updatedTraits: PersonalityTraits = { ...familiar.personality };
  for (const [trait, delta] of Object.entries(selectedChoice.traitDeltas)) {
    const key = trait as keyof PersonalityTraits;
    if (typeof delta === 'number') {
      updatedTraits[key] = Math.max(0, Math.min(100, updatedTraits[key] + delta));
    }
  }

  // Boost elemental affinity
  const updatedAffinities = { ...familiar.affinities };
  updatedAffinities[selectedChoice.aspectDelta] += 3;
  const dominantAspect = computeDominantAspect(updatedAffinities);

  // Bonus completion XP
  const xpGained = 75;
  const growth = evaluateFamiliarGrowth(familiar, xpGained);

  const updatedFamiliar: AnimaFamiliar = {
    ...familiar,
    state: 'idle',
    activeExpedition: null,
    personality: updatedTraits,
    affinities: updatedAffinities,
    dominantAspect,
    exp: familiar.exp + xpGained,
    level: growth.newLevel,
    stage: growth.newStage,
    unlockedPerks: growth.unlockedPerks,
    lastActiveTimestamp: Date.now(),
  };

  return {
    updatedFamiliar,
    gainedTraits: selectedChoice.traitDeltas,
    relicAwarded: discovery.relicReward,
  };
}

/**
 * Anti-Shame Hibernation Check (Zero guilt, compassionate preservation)
 * If inactive > 48 hours, enters peaceful slumber with zero punishment or stat decay
 */
export function evaluateInactivityState(
  familiar: AnimaFamiliar,
  nowMs: number = Date.now()
): { shouldSlumber: boolean; updatedFamiliar: AnimaFamiliar } {
  const INACTIVITY_THRESHOLD_MS = 48 * 60 * 60 * 1000; // 48 hours
  const inactiveDuration = nowMs - familiar.lastActiveTimestamp;

  if (inactiveDuration > INACTIVITY_THRESHOLD_MS && familiar.state !== 'slumbering') {
    return {
      shouldSlumber: true,
      updatedFamiliar: {
        ...familiar,
        state: 'slumbering',
      },
    };
  }

  return { shouldSlumber: false, updatedFamiliar: familiar };
}

/**
 * Homecoming Embrace (Triggered when user returns after hibernation)
 * Zero penalty, instant warm welcome +30 Prana bonus
 */
export function triggerHomecomingEmbrace(
  familiar: AnimaFamiliar,
  nowMs: number = Date.now()
): {
  updatedFamiliar: AnimaFamiliar;
  welcomeMessage: string;
  bonusPrana: number;
} {
  const bonusPrana = 30;
  const bonusXp = 50;
  const newPrana = Math.min(familiar.maxPrana, familiar.prana + bonusPrana);
  const growth = evaluateFamiliarGrowth(familiar, bonusXp);

  const welcomeMessage = `Welcome back! ${familiar.name} gently wakes from cozy slumber, rubbing its eyes with joy. "I kept our sanctuary hearth warm for you. No rush—we begin afresh today."`;

  return {
    updatedFamiliar: {
      ...familiar,
      state: 'idle',
      prana: newPrana,
      exp: familiar.exp + bonusXp,
      level: growth.newLevel,
      stage: growth.newStage,
      unlockedPerks: growth.unlockedPerks,
      homecomingCount: familiar.homecomingCount + 1,
      lastActiveTimestamp: nowMs,
    },
    welcomeMessage,
    bonusPrana,
  };
}

/**
 * Synchronize circadian sleep posture
 * If current hour is between 22:00 and 06:00 and familiar is idle, set state to sleeping
 */
export function synchronizeCircadianSleep(
  familiar: AnimaFamiliar,
  currentHour24: number
): AnimaFamiliar {
  const isNightHours = currentHour24 >= 22 || currentHour24 < 6;

  if (isNightHours) {
    if (familiar.state === 'idle' || familiar.state === 'resting') {
      return { ...familiar, state: 'sleeping' };
    }
  } else {
    if (familiar.state === 'sleeping') {
      return { ...familiar, state: 'idle' };
    }
  }

  return familiar;
}
