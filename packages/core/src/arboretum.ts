// packages/core/src/arboretum.ts
// Pure Domain Logic: Zero I/O, Zero External Runtime Dependencies
// Sprint 29: Biophilic Focus Arboretum & Arboreal Commitment Engine
// Benchmarks: Forest (Seekrtech), Flora, Focus To-Do & Trees for the Future

export type ArborealTier = 'common' | 'rare' | 'epic' | 'legendary';

export type BiophilicCategory =
  | 'cognitive_focus'     // Deep work, coding, writing, research
  | 'mindfulness_serenity' // Meditation, breathwork, journaling
  | 'physical_vitality'   // Workout, cardio, yoga, outdoor sports
  | 'creative_craft';     // Art, design, music, language acquisition

export type TreeGrowthStage =
  | 'sprout'    // 0% to < 20% elapsed
  | 'sapling'   // 20% to < 60% elapsed
  | 'blossom'   // 60% to < 100% elapsed
  | 'mature'    // 100% target reached
  | 'withered'  // Aborted/interrupted beyond grace buffer
  | 'composted'; // Transmuted into fertile biochar soil

export interface ArborealSpecies {
  id: string;
  name: string;
  latinName: string;
  tier: ArborealTier;
  category: BiophilicCategory;
  minMinutes: number;
  baseSeedRatePerMinute: number;
  completionBonusSeeds: number;
  carbonSequestrationKgPerYear: number;
  aestheticDescription: string;
}

export const ARBOREAL_CATALOG: Record<string, ArborealSpecies> = {
  oak_wisdom: {
    id: 'oak_wisdom',
    name: 'Ancient Oak of Wisdom',
    latinName: 'Quercus robur',
    tier: 'common',
    category: 'cognitive_focus',
    minMinutes: 15,
    baseSeedRatePerMinute: 0.25,
    completionBonusSeeds: 10,
    carbonSequestrationKgPerYear: 22.0,
    aestheticDescription: 'A sturdy, deep-rooted deciduous canopy radiating quiet intellect and stoic focus.',
  },
  sunflower_vitality: {
    id: 'sunflower_vitality',
    name: 'Helios Radiant Sunflower',
    latinName: 'Helianthus annuus',
    tier: 'common',
    category: 'physical_vitality',
    minMinutes: 10,
    baseSeedRatePerMinute: 0.20,
    completionBonusSeeds: 8,
    carbonSequestrationKgPerYear: 5.5,
    aestheticDescription: 'Bright, energetic petals tracking the sun, fueling dynamic physical motion.',
  },
  bamboo_resilience: {
    id: 'bamboo_resilience',
    name: 'Verdant Bamboo Grove',
    latinName: 'Phyllostachys edulis',
    tier: 'rare',
    category: 'cognitive_focus',
    minMinutes: 25,
    baseSeedRatePerMinute: 0.35,
    completionBonusSeeds: 20,
    carbonSequestrationKgPerYear: 14.2,
    aestheticDescription: 'Flexible yet unbreakable hollow culms that bend with the wind but never snap.',
  },
  sakura_mindfulness: {
    id: 'sakura_mindfulness',
    name: 'Zen Cherry Blossom',
    latinName: 'Prunus serrulata',
    tier: 'rare',
    category: 'mindfulness_serenity',
    minMinutes: 15,
    baseSeedRatePerMinute: 0.35,
    completionBonusSeeds: 20,
    carbonSequestrationKgPerYear: 16.0,
    aestheticDescription: 'Soft pastel pink petals floating serenely, teaching presence and non-attachment.',
  },
  pine_fortitude: {
    id: 'pine_fortitude',
    name: 'Alpine Bristlecone Pine',
    latinName: 'Pinus longaeva',
    tier: 'epic',
    category: 'creative_craft',
    minMinutes: 45,
    baseSeedRatePerMinute: 0.50,
    completionBonusSeeds: 40,
    carbonSequestrationKgPerYear: 32.5,
    aestheticDescription: 'An ancient high-altitude evergreen weathered by millennial storms, epitomizing grit.',
  },
  celestial_sequoia: {
    id: 'celestial_sequoia',
    name: 'Celestial Dawn Redwood',
    latinName: 'Metasequoia glyptostroboides',
    tier: 'legendary',
    category: 'cognitive_focus',
    minMinutes: 60,
    baseSeedRatePerMinute: 0.85,
    completionBonusSeeds: 75,
    carbonSequestrationKgPerYear: 50.0,
    aestheticDescription: 'A monumental colossus piercing cloudbanks with glowing bioluminescent auroral bark.',
  },
};

export interface PlantedTreeRecord {
  id: string;
  userId: string;
  habitId: string;
  speciesId: string;
  tier: ArborealTier;
  targetMinutes: number;
  elapsedMinutes: number;
  stage: TreeGrowthStage;
  isMature: boolean;
  isWithered: boolean;
  isComposted: boolean;
  seedsEarned: number;
  plantedAt: string;   // ISO timestamp
  finishedAt?: string; // ISO timestamp
  witheredAt?: string;
  compostedAt?: string;
}

export interface ArborealSessionInput {
  targetMinutes: number;
  elapsedMinutes: number;
  interruptionSeconds: number;
  graceBufferSeconds?: number; // default: 90 seconds
  speciesId: string;
  currentStreak?: number;      // default: 0
  hasBiocharBuff?: boolean;    // +25% seed boost
  isMycorrhizalGlade?: boolean; // +15% glade synergy
}

export interface ArborealSessionOutcome {
  stage: TreeGrowthStage;
  isMature: boolean;
  isWithered: boolean;
  progressPct: number;
  seedsEarned: number;
  baseSeeds: number;
  bonusSeeds: number;
  streakMultiplier: number;
  graceUsedSeconds: number;
  savedByGrace: boolean;
  summaryMessage: string;
}

/**
 * Calculates current growth stage based on elapsed time vs target time.
 */
export function calculateGrowthStage(elapsedMinutes: number, targetMinutes: number): TreeGrowthStage {
  if (targetMinutes <= 0) return 'mature';
  const ratio = Math.max(0, elapsedMinutes / targetMinutes);
  if (ratio >= 1.0) return 'mature';
  if (ratio >= 0.60) return 'blossom';
  if (ratio >= 0.20) return 'sapling';
  return 'sprout';
}

/**
 * Evaluates focus habit session with loss-aversion protection & graceful tolerance.
 */
export function evaluateArborealSession(input: ArborealSessionInput): ArborealSessionOutcome {
  const species = ARBOREAL_CATALOG[input.speciesId] ?? ARBOREAL_CATALOG.oak_wisdom;
  const target = Math.max(1, input.targetMinutes);
  const elapsed = Math.max(0, Math.min(input.elapsedMinutes, target));
  const graceBuffer = input.graceBufferSeconds ?? 90;
  const interruption = Math.max(0, input.interruptionSeconds);
  const streak = Math.max(0, input.currentStreak ?? 0);

  const progressPct = Math.min(100, Math.round((elapsed / target) * 100));
  const isTargetReached = elapsed >= target;

  let isWithered = false;
  let savedByGrace = false;

  if (!isTargetReached) {
    if (interruption > graceBuffer) {
      isWithered = true;
    } else if (interruption > 0 && interruption <= graceBuffer) {
      savedByGrace = true;
    }
  }

  const stage: TreeGrowthStage = isWithered
    ? 'withered'
    : calculateGrowthStage(elapsed, target);

  const isMature = stage === 'mature';

  // Seed calculation
  // Streak multiplier: 1 + min(streak, 30) * 0.02 -> Up to 1.6x at 30+ day streak
  const streakMultiplier = Number((1 + Math.min(streak, 30) * 0.02).toFixed(2));
  let buffMultiplier = 1.0;
  if (input.hasBiocharBuff) buffMultiplier += 0.25;
  if (input.isMycorrhizalGlade) buffMultiplier += 0.15;

  const rawBaseSeeds = elapsed * species.baseSeedRatePerMinute * streakMultiplier * buffMultiplier;
  const baseSeeds = Number(rawBaseSeeds.toFixed(1));

  let bonusSeeds = 0;
  if (isMature) {
    bonusSeeds = Math.round(species.completionBonusSeeds * streakMultiplier * buffMultiplier);
  } else if (isWithered) {
    // If withered, salvage only 15% of base seeds as sympathy scraps
    bonusSeeds = 0;
  }

  const seedsEarned = isWithered
    ? Math.max(1, Math.round(baseSeeds * 0.15))
    : Math.round(baseSeeds + bonusSeeds);

  let summaryMessage = '';
  if (isMature) {
    summaryMessage = `Majestic ${species.name} fully grown! +${seedsEarned} Sunshine Seeds harvested for the sanctuary.`;
  } else if (isWithered) {
    summaryMessage = `The ${species.name} withered from prolonged absence (${interruption}s > ${graceBuffer}s grace). Transmute into biochar to restore fertility.`;
  } else if (savedByGrace) {
    summaryMessage = `Session paused within grace window (${interruption}s / ${graceBuffer}s). Tree preserved at ${stage} stage!`;
  } else {
    summaryMessage = `${species.name} is flourishing at ${stage} stage (${progressPct}%).`;
  }

  return {
    stage,
    isMature,
    isWithered,
    progressPct,
    seedsEarned,
    baseSeeds,
    bonusSeeds,
    streakMultiplier,
    graceUsedSeconds: interruption,
    savedByGrace,
    summaryMessage,
  };
}

/**
 * Computes Canopy Health Score: 0 - 100%
 * Formula: (Sum(Mature * TierWeight) / (Sum(Mature * TierWeight) + 2.0 * Sum(Withered))) * 100
 */
export function computeCanopyHealthScore(trees: PlantedTreeRecord[]): number {
  if (trees.length === 0) return 100;

  const tierWeights: Record<ArborealTier, number> = {
    common: 1.0,
    rare: 1.5,
    epic: 2.2,
    legendary: 3.5,
  };

  let matureWeightedSum = 0;
  let witheredPenaltySum = 0;

  for (const tree of trees) {
    if (tree.isMature) {
      matureWeightedSum += tierWeights[tree.tier] ?? 1.0;
    } else if (tree.isWithered && !tree.isComposted) {
      // Uncomposted withered trees penalize heavily (2.0x weight)
      witheredPenaltySum += 2.0;
    } else if (tree.isWithered && tree.isComposted) {
      // Composted withered trees have their penalty mitigated by 75%
      witheredPenaltySum += 0.5;
    }
  }

  const total = matureWeightedSum + witheredPenaltySum;
  if (total === 0) return 100;

  const score = (matureWeightedSum / total) * 100;
  return Number(Math.max(0, Math.min(100, score)).toFixed(1));
}

/**
 * Shannon-Wiener Biodiversity Index (H') & Pielou's Evenness (J)
 * H' = - sum(p_i * ln(p_i))
 * J  = H' / ln(S)
 */
export function computeBiodiversityIndex(trees: PlantedTreeRecord[]): {
  shannonIndex: number;
  speciesCount: number;
  evenness: number;
  diversityRating: 'monoculture' | 'nascent' | 'balanced' | 'hyper_diverse';
} {
  const matureTrees = trees.filter((t) => t.isMature);
  if (matureTrees.length === 0) {
    return {
      shannonIndex: 0,
      speciesCount: 0,
      evenness: 0,
      diversityRating: 'monoculture',
    };
  }

  const counts: Record<string, number> = {};
  for (const t of matureTrees) {
    counts[t.speciesId] = (counts[t.speciesId] ?? 0) + 1;
  }

  const S = Object.keys(counts).length;
  const N = matureTrees.length;

  let H = 0;
  for (const sp in counts) {
    const p = counts[sp] / N;
    if (p > 0) {
      H -= p * Math.log(p);
    }
  }

  const shannonIndex = Number(H.toFixed(3));
  const maxH = Math.log(S);
  const evenness = S > 1 && maxH > 0 ? Number((H / maxH).toFixed(3)) : S === 1 ? 1.0 : 0;

  let diversityRating: 'monoculture' | 'nascent' | 'balanced' | 'hyper_diverse' = 'monoculture';
  if (shannonIndex >= 1.5) {
    diversityRating = 'hyper_diverse';
  } else if (shannonIndex >= 1.0) {
    diversityRating = 'balanced';
  } else if (shannonIndex >= 0.4) {
    diversityRating = 'nascent';
  }

  return {
    shannonIndex,
    speciesCount: S,
    evenness: Math.min(1.0, Math.max(0, evenness)),
    diversityRating,
  };
}

export interface BiocharTransmutationResult {
  treeId: string;
  chargesAwarded: number;
  nitrogenRestored: number;
  buffDurationMinutes: number;
  message: string;
}

/**
 * Transmutes a withered tree into biochar humus soil.
 * Neutralizes psychological guilt and converts failed sunk cost into active growth accelerator.
 */
export function transmuteWitheredTreeToBiochar(tree: PlantedTreeRecord): BiocharTransmutationResult {
  if (!tree.isWithered) {
    throw new Error('Only withered trees can be transmuted into biochar.');
  }
  if (tree.isComposted) {
    throw new Error('Tree has already been composted into biochar.');
  }

  const tierCharges: Record<ArborealTier, number> = {
    common: 1,
    rare: 2,
    epic: 3,
    legendary: 5,
  };

  const charges = tierCharges[tree.tier] ?? 1;
  const nitrogen = charges * 25;
  const buffDurationMinutes = charges * 30; // 30 minutes of +25% seed boost per charge

  return {
    treeId: tree.id,
    chargesAwarded: charges,
    nitrogenRestored: nitrogen,
    buffDurationMinutes,
    message: `Withered ${tree.speciesId} composted into ${charges} Biochar soil charges! (+25% growth accelerator unlocked).`,
  };
}

export interface CarbonOffsetMetrics {
  totalMatureTrees: number;
  annualCo2Kg: number;
  lifetimeCo2Tons: number;
  equivalentKmCarOffset: number; // 1 kg CO2 approx 8.3 km driving
  realTreesSponsorable: number;
  seedsToNextTree: number;
}

/**
 * Evaluates real-world planetary impact and carbon sequestration.
 * Benchmarked with Trees for the Future (2,500 Sunshine Seeds = 1 Real Tree planted in Africa/Amazon).
 */
export function computeArboretumCarbonOffset(
  trees: PlantedTreeRecord[],
  totalSunshineSeeds: number,
  seedCostPerRealTree: number = 2500
): CarbonOffsetMetrics {
  const mature = trees.filter((t) => t.isMature);

  let annualCo2Kg = 0;
  for (const t of mature) {
    const sp = ARBOREAL_CATALOG[t.speciesId];
    if (sp) {
      annualCo2Kg += sp.carbonSequestrationKgPerYear;
    }
  }

  const realTreesSponsorable = Math.floor(Math.max(0, totalSunshineSeeds) / seedCostPerRealTree);
  const seedsToNextTree = seedCostPerRealTree - (Math.max(0, totalSunshineSeeds) % seedCostPerRealTree);

  // Real trees sequester on average ~22 kg/year per tree
  annualCo2Kg += realTreesSponsorable * 22.0;

  // Assuming average tree lifespan of 40 years for forest conservation
  const lifetimeCo2Tons = Number(((annualCo2Kg * 40) / 1000).toFixed(2));
  const equivalentKmCarOffset = Math.round(annualCo2Kg * 8.33);

  return {
    totalMatureTrees: mature.length,
    annualCo2Kg: Number(annualCo2Kg.toFixed(1)),
    lifetimeCo2Tons,
    equivalentKmCarOffset,
    realTreesSponsorable,
    seedsToNextTree: seedsToNextTree === seedCostPerRealTree ? 0 : seedsToNextTree,
  };
}

export interface GladePlanter {
  userId: string;
  userName: string;
  speciesId: string;
  elapsedMinutes: number;
  targetMinutes: number;
  isActive: boolean;
}

export interface MycorrhizalGladeStatus {
  activePlanterCount: number;
  rootSynergyBonusPct: number;
  hasSanctuaryRootShield: boolean;
  canopyAura: 'dormant' | 'sprouting' | 'harmonized' | 'ancient_grove';
  synergyMessage: string;
}

/**
 * Evaluates cooperative co-planting in a Mycorrhizal Glade (Sprint 27 Syndicate Raid integration).
 */
export function evaluateMycorrhizalGlade(planters: GladePlanter[]): MycorrhizalGladeStatus {
  const active = planters.filter((p) => p.isActive);
  const count = active.length;

  if (count === 0) {
    return {
      activePlanterCount: 0,
      rootSynergyBonusPct: 0,
      hasSanctuaryRootShield: false,
      canopyAura: 'dormant',
      synergyMessage: 'The glade is silent. Plant a seed to awaken the root network.',
    };
  }

  // Synergy bonus: +5% per co-planter up to +25%
  const rootSynergyBonusPct = Math.min(25, (count - 1) * 5);
  // If 3+ planters focus together, mycorrhizal fungi form a protective root network shield
  const hasSanctuaryRootShield = count >= 3;

  let canopyAura: 'dormant' | 'sprouting' | 'harmonized' | 'ancient_grove' = 'sprouting';
  if (count >= 5) {
    canopyAura = 'ancient_grove';
  } else if (count >= 3) {
    canopyAura = 'harmonized';
  }

  const shieldText = hasSanctuaryRootShield
    ? ' (Sanctuary Root Net active: 1 accidental drop absorbed)'
    : '';

  return {
    activePlanterCount: count,
    rootSynergyBonusPct,
    hasSanctuaryRootShield,
    canopyAura,
    synergyMessage: `${count} focusers connected via Wood Wide Web! +${rootSynergyBonusPct}% seeds${shieldText}.`,
  };
}
