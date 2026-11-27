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

// ============================================================================
// Sprint 53: Biophilic Habit Arboretum & Living Arboreal Commitment Engine
// Reverse-Engineered from: Forest (Seekrtech), Flora, Treecard & Ecosia
// ============================================================================

export type CircadianWeatherType =
  | 'dawn_mist'        // 05:00 - 08:00: Dew drops, waking birdsong, soft pastel greens
  | 'zenith_sun'       // 08:00 - 16:00: Vibrant solar radiance, peak photosynthesis
  | 'golden_hour'      // 16:00 - 18:30: Warm amber dusk, gentle evening breeze
  | 'twilight_aurora'  // 18:30 - 22:00: Purple indigo twilight, calm river ambiance
  | 'deep_canopy_night'; // 22:00 - 05:00: Starry canopy, glowing fireflies, root dormancy

export interface CircadianWeatherInfo {
  weather: CircadianWeatherType;
  label: string;
  thaiLabel: string;
  canopyTint: string;
  skyGradient: string;
  ambientParticle: 'mist_droplets' | 'sunbeams' | 'golden_sparks' | 'aurora_lights' | 'fireflies_stars';
  ambientSound: string;
  solarAngleDeg: number;
  growthModifier: number;
  description: string;
}

/**
 * Calculates current biophilic ambient weather synchronized to the local solar cycle.
 */
export function calculateCircadianWeather(hour: number): CircadianWeatherInfo {
  // Normalize 24h clock (0 - 23.99)
  const h = ((hour % 24) + 24) % 24;

  if (h >= 5 && h < 8) {
    return {
      weather: 'dawn_mist',
      label: 'Dawn Mist',
      thaiLabel: 'หมอกน้ำค้างยามรุ่งอรุณ',
      canopyTint: '#A7F3D0',
      skyGradient: 'linear-gradient(180deg, #E0F2FE 0%, #D1FAE5 100%)',
      ambientParticle: 'mist_droplets',
      ambientSound: 'dewdrop_birdsong',
      solarAngleDeg: 15 + ((h - 5) / 3) * 30,
      growthModifier: 1.10,
      description: 'อากาศยามเช้าชุ่มฉ่ำด้วยหมอกและหยาดน้ำค้าง กระตุ้นการแตกหน่อของใบอ่อน (+10% Growth)',
    };
  }

  if (h >= 8 && h < 16) {
    return {
      weather: 'zenith_sun',
      label: 'Zenith Sun',
      thaiLabel: 'แสงสุริยันเต็มกำลัง',
      canopyTint: '#FDE047',
      skyGradient: 'linear-gradient(180deg, #BAE6FD 0%, #FEF08A 100%)',
      ambientParticle: 'sunbeams',
      ambientSound: 'gentle_forest_breeze',
      solarAngleDeg: 45 + ((h - 8) / 8) * 90,
      growthModifier: 1.15,
      description: 'แสงแดดจัดเต็มกระตุ้นการสังเคราะห์แสง ยอดไม้เจริญเติบโตอย่างเต็มที่ (+15% Growth)',
    };
  }

  if (h >= 16 && h < 18.5) {
    return {
      weather: 'golden_hour',
      label: 'Golden Hour',
      thaiLabel: 'แสงสีทองยามสนธยา',
      canopyTint: '#FB923C',
      skyGradient: 'linear-gradient(180deg, #FDE68A 0%, #FDBA74 100%)',
      ambientParticle: 'golden_sparks',
      ambientSound: 'cicada_amber_wind',
      solarAngleDeg: 135 + ((h - 16) / 2.5) * 35,
      growthModifier: 1.20,
      description: 'ประกายแสงสีทองสะท้อนยอดไม้ เวลาแห่งความสงบสุขและการตกผลึกสติ (+20% Growth)',
    };
  }

  if (h >= 18.5 && h < 22) {
    return {
      weather: 'twilight_aurora',
      label: 'Twilight Aurora',
      thaiLabel: 'ออโรราสีม่วงคราม',
      canopyTint: '#818CF8',
      skyGradient: 'linear-gradient(180deg, #312E81 0%, #4C1D95 100%)',
      ambientParticle: 'aurora_lights',
      ambientSound: 'tranquil_stream',
      solarAngleDeg: 180 + ((h - 18.5) / 3.5) * 60,
      growthModifier: 1.05,
      description: 'ท้องฟ้ายามค่ำคืนสว่างไสวด้วยแถบแสงเหนือ ช่วยผ่อนคลายระบบประสาท (+5% Growth)',
    };
  }

  // Deep canopy night: 22:00 - 05:00
  return {
    weather: 'deep_canopy_night',
    label: 'Deep Canopy Night',
    thaiLabel: 'ราตรีสงัดใต้ร่มเงาไม้',
    canopyTint: '#38BDF8',
    skyGradient: 'linear-gradient(180deg, #0F172A 0%, #1E1B4B 100%)',
    ambientParticle: 'fireflies_stars',
    ambientSound: 'crickets_night_whisper',
    solarAngleDeg: 270,
    growthModifier: 1.00,
    description: 'หิ่งห้อยเรืองแสงระยิบระยับใต้หมู่ดาว รากไม้สะสมแร่ธาตุในดินสำหรับการเติบโตวันใหม่',
  };
}

export type LivingCanopyStage =
  | 'seed'           // 0% - 19%: Newly planted seed in soil
  | 'sprout'         // 20% - 39%: Emergence of first green cotyledon
  | 'sapling'        // 40% - 69%: Young slender stem with vibrant leaves
  | 'mature'         // 70% - 89%: Sturdy trunk, expanded foliage
  | 'ancient_tree'   // 90% - 99%: Massive canopy with deep mycorrhizal roots
  | 'sacred_blossom'; // 100%: Luminous spiritual blossom with carbon voucher unlocked

/**
 * Calculates living canopy growth stage based on progress ratio (0.0 to 1.0+).
 */
export function calculateLivingCanopyStage(completionRate: number): LivingCanopyStage {
  if (completionRate >= 1.0) return 'sacred_blossom';
  if (completionRate >= 0.90) return 'ancient_tree';
  if (completionRate >= 0.70) return 'mature';
  if (completionRate >= 0.40) return 'sapling';
  if (completionRate >= 0.20) return 'sprout';
  return 'seed';
}

export interface CarbonOffsetVoucher {
  voucherCode: string;
  treeId: string;
  speciesId: string;
  speciesName: string;
  kgCo2Offset: number;
  partnerName: string;
  verifiedStatus: 'issued' | 'pledged' | 'retired';
  issuedAt: string;
  verificationHash: string;
}

/**
 * Generates an auditable Carbon Offset Certificate Voucher for fully matured trees.
 */
export function issueCarbonOffsetVoucher(
  tree: PlantedTreeRecord,
  partnerName: string = 'Trees for the Future & Global Canopy Alliance'
): CarbonOffsetVoucher {
  const species = ARBOREAL_CATALOG[tree.speciesId] || ARBOREAL_CATALOG.oak_wisdom;
  const kgCo2 = species.carbonSequestrationKgPerYear;

  // Generate deterministic hash
  const payload = `${tree.id}:${tree.speciesId}:${tree.userId}:${kgCo2}:${partnerName}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= ch;
    h2 = Math.imul(h2, 2246822519);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const verificationHash = `carb_${p1}${p2}`;
  const voucherCode = `ECO-${tree.speciesId.substring(0, 3).toUpperCase()}-${p1.substring(0, 4)}-${p2.substring(0, 4)}`.toUpperCase();

  return {
    voucherCode,
    treeId: tree.id,
    speciesId: tree.speciesId,
    speciesName: species.name,
    kgCo2Offset: kgCo2,
    partnerName,
    verifiedStatus: 'issued',
    issuedAt: new Date().toISOString(),
    verificationHash,
  };
}

export interface ArboretumGrove {
  id: string;
  name: string;
  thaiName: string;
  biomeType: 'temperate_forest' | 'zen_water_garden' | 'alpine_pines' | 'bamboo_grove' | 'sacred_redwoods';
  description: string;
  canopyDensity: number; // 0.0 - 1.0
  totalCarbonOffsetKg: number;
  trees: PlantedTreeRecord[];
}

/**
 * Returns prebuilt biophilic groves for zero-friction local-first bootstrapping.
 */
export function getPrebuiltGroves(): ArboretumGrove[] {
  return [
    {
      id: 'grove_zen_sanctuary',
      name: 'Lotus & Sakura Tranquility Sanctuary',
      thaiName: 'อารามสระบัวและซากุระแห่งสติ',
      biomeType: 'zen_water_garden',
      description: 'สวนน้ำธรรมชาติผสานต้นซากุระบานสะพรั่ง เหมาะสำหรับนิสัยฝึกสมาธิและการเขียนบันทึก',
      canopyDensity: 0.85,
      totalCarbonOffsetKg: 46.5,
      trees: [
        {
          id: 'tree_sakura_01',
          userId: 'default_user',
          habitId: 'habit_meditation',
          speciesId: 'sakura_mindfulness',
          tier: 'rare',
          targetMinutes: 20,
          elapsedMinutes: 20,
          stage: 'mature',
          isMature: true,
          isWithered: false,
          isComposted: false,
          seedsEarned: 24,
          plantedAt: '2026-11-26T08:00:00Z',
        },
        {
          id: 'tree_bamboo_01',
          userId: 'default_user',
          habitId: 'habit_breathwork',
          speciesId: 'bamboo_resilience',
          tier: 'common',
          targetMinutes: 15,
          elapsedMinutes: 15,
          stage: 'mature',
          isMature: true,
          isWithered: false,
          isComposted: false,
          seedsEarned: 18,
          plantedAt: '2026-11-27T07:30:00Z',
        },
      ],
    },
    {
      id: 'grove_redwood_cathedral',
      name: 'Highland Pine & Sequoia Cathedral',
      thaiName: 'ป่าสนเทือกเขาสูงและซีควอยาศักดิ์สิทธิ์',
      biomeType: 'sacred_redwoods',
      description: 'แนวป่าสนเขียวชอุ่มและซีควอยายักษ์ ดูดซับคาร์บอนสูงสุดสำหรับนิสัย Deep Work และออกกำลังกาย',
      canopyDensity: 0.92,
      totalCarbonOffsetKg: 85.0,
      trees: [
        {
          id: 'tree_sequoia_01',
          userId: 'default_user',
          habitId: 'habit_deep_work',
          speciesId: 'celestial_sequoia',
          tier: 'legendary',
          targetMinutes: 60,
          elapsedMinutes: 60,
          stage: 'mature',
          isMature: true,
          isWithered: false,
          isComposted: false,
          seedsEarned: 150,
          plantedAt: '2026-11-25T14:00:00Z',
        },
        {
          id: 'tree_pine_01',
          userId: 'default_user',
          habitId: 'habit_cardio',
          speciesId: 'pine_fortitude',
          tier: 'epic',
          targetMinutes: 45,
          elapsedMinutes: 45,
          stage: 'mature',
          isMature: true,
          isWithered: false,
          isComposted: false,
          seedsEarned: 75,
          plantedAt: '2026-11-27T17:00:00Z',
        },
      ],
    },
  ];
}
