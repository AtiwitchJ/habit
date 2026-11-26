// packages/core/src/circadian.ts
// Pure Domain Logic: Zero I/O, Zero External Runtime Dependencies

export type CircadianZone =
  | 'sleep_inertia'     // Waking to +60m: Low cognitive, light exposure, hydration
  | 'morning_peak'      // Waking +2h to +5h: High prefrontal cortex focus, deep work
  | 'afternoon_dip'     // Waking +7h to +9h: Postprandial dip, low willpower, active recovery
  | 'evening_peak'      // Waking +9h to +12h: High body temperature, physical strength
  | 'wind_down'         // Bedtime -90m to Sleep: Melatonin onset, reading, journaling
  | 'sleep_window';     // Scheduled sleep duration

export type HabitEnergyProfile =
  | 'deep_cognitive'    // High prefrontal willpower: Study, Coding, Strategy
  | 'physical_high'     // High strain / strength: Heavy gym, Sprints, HIIT
  | 'physical_recovery' // Low strain: Walking, Stretching, Yoga
  | 'sensory_grounding' // Low friction: Morning sunlight, Cold water, Hydration
  | 'wind_down_calm';   // Parasympathetic: Journaling, Meditation, Reading paper books

export interface SleepRecord {
  logicalDate: string;     // YYYY-MM-DD
  sleepStart: string;      // ISO string
  sleepEnd: string;        // ISO string
  durationMinutes: number; // Actual asleep time
  efficiencyPct?: number;  // 0 - 100
}

export interface CircadianUserConfig {
  baselineSleepNeedMinutes: number; // Default 480 (8.0 hours)
  targetBedtimeMinutesFromMidnight: number; // e.g. 1380 = 23:00 (11 PM)
  typicalWakeMinutesFromMidnight: number;   // e.g. 420  = 07:00 (7 AM)
  userCoordinates?: {
    latitude: number;
    longitude: number;
  };
}

export interface SolarTimes {
  sunrise: Date;
  solarNoon: Date;
  sunset: Date;
  civilDawn: Date;
  civilDusk: Date;
}

export interface CircadianEnergyPoint {
  timeMinutes: number; // 0 to 1439
  alertnessScore: number; // -100 to +100
  zone: CircadianZone;
  recommendedProfiles: HabitEnergyProfile[];
}

export interface SleepDebtAnalysis {
  baselineNeedHours: number;
  rollingDebtHours: number;
  debtStatus: 'optimal' | 'moderate' | 'high_friction';
  elasticTargetScaleFactor: number; // 1.0 (Full), 0.7 (Moderate), 0.4 (High debt minimal)
}

/**
 * 1. Offline NOAA Solar Calculator
 * Computes exact astronomical sunrise, solar noon, and sunset without any network API.
 */
export function calculateSolarTimes(date: Date, latitude: number, longitude: number): SolarTimes {
  const rad = Math.PI / 180.0;
  const deg = 180.0 / Math.PI;

  // Day of the year
  const start = new Date(Date.UTC(date.getFullYear(), 0, 0));
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));

  // Fractional year in radians
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1);

  // Equation of time (in minutes)
  const eqtime = 229.18 * (
    0.000075 +
    0.001868 * Math.cos(gamma) -
    0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) -
    0.040849 * Math.sin(2 * gamma)
  );

  // Solar declination angle (in radians)
  const decl = 0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  // Solar noon in UTC minutes from midnight
  const timeOffset = eqtime + 4 * longitude;
  const solarNoonUtcMinutes = 720 - timeOffset;

  // Zenith angles: Official sunrise/sunset is 90.833 degrees; Civil twilight is 96 degrees
  const zenithOfficial = 90.833 * rad;
  const zenithCivil = 96.0 * rad;

  const latRad = latitude * rad;

  function getHourAngle(zenith: number): number | null {
    const cosHA = (Math.cos(zenith) / (Math.cos(latRad) * Math.cos(decl))) - (Math.tan(latRad) * Math.tan(decl));
    if (cosHA > 1.0 || cosHA < -1.0) return null; // Polar day or polar night
    return Math.acos(cosHA) * deg;
  }

  const haOfficial = getHourAngle(zenithOfficial) ?? 90;
  const haCivil = getHourAngle(zenithCivil) ?? 96;

  const sunriseUtcMinutes = solarNoonUtcMinutes - haOfficial * 4;
  const sunsetUtcMinutes = solarNoonUtcMinutes + haOfficial * 4;
  const dawnUtcMinutes = solarNoonUtcMinutes - haCivil * 4;
  const duskUtcMinutes = solarNoonUtcMinutes + haCivil * 4;

  function minutesToDate(mins: number): Date {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0));
    d.setUTCMinutes(Math.round(mins));
    return d;
  }

  return {
    sunrise: minutesToDate(sunriseUtcMinutes),
    solarNoon: minutesToDate(solarNoonUtcMinutes),
    sunset: minutesToDate(sunsetUtcMinutes),
    civilDawn: minutesToDate(dawnUtcMinutes),
    civilDusk: minutesToDate(duskUtcMinutes),
  };
}

/**
 * 2. 14-Day Rolling Exponential Sleep Debt Ledger
 * Weight decays exponentially over 14 days.
 */
export function calculateSleepDebt(
  history: SleepRecord[],
  baselineNeedMinutes = 480
): SleepDebtAnalysis {
  const sorted = [...history].sort((a, b) => b.logicalDate.localeCompare(a.logicalDate)).slice(0, 14);

  let weightedDebtSum = 0;
  let weightSum = 0;
  const lambda = 0.08; // Exponential decay parameter

  sorted.forEach((record, index) => {
    const deficitMinutes = Math.max(0, baselineNeedMinutes - record.durationMinutes);
    const weight = Math.exp(-lambda * index);
    weightedDebtSum += deficitMinutes * weight;
    weightSum += weight;
  });

  const averageDailyDeficitMinutes = weightSum > 0 ? (weightedDebtSum / weightSum) : 0;
  // Rolling debt over standard 14 days
  const rollingDebtHours = Math.round(((averageDailyDeficitMinutes * 14) / 60) * 10) / 10;
  const baselineNeedHours = baselineNeedMinutes / 60;

  let debtStatus: 'optimal' | 'moderate' | 'high_friction' = 'optimal';
  let elasticTargetScaleFactor = 1.0;

  if (rollingDebtHours >= 5.0) {
    debtStatus = 'high_friction';
    elasticTargetScaleFactor = 0.4; // Scale habit volume to 40% (Minimum Effective Dose)
  } else if (rollingDebtHours >= 2.5) {
    debtStatus = 'moderate';
    elasticTargetScaleFactor = 0.7; // Scale habit volume to 70%
  }

  return {
    baselineNeedHours,
    rollingDebtHours,
    debtStatus,
    elasticTargetScaleFactor,
  };
}

/**
 * 3. Borbély Two-Process Diurnal Energy Curve Generator
 * Alertness A(t) = Process C(t) - Process S(t)
 * Returns 96 points (sampled every 15 minutes) for a 24-hour cycle.
 */
export function generateCircadianEnergyCurve(
  actualWakeMinutes: number,
  sleepDebtHours: number,
  _scheduledSleepNeedMinutes = 480
): CircadianEnergyPoint[] {
  const points: CircadianEnergyPoint[] = [];

  // Harmonics parameters for Process C
  const phi1 = actualWakeMinutes + 210; // Peak 1: ~3.5 hours post-waking (e.g., 10:30 AM)
  const phi2 = actualWakeMinutes + 660; // Peak 2: ~11 hours post-waking (e.g., 6:00 PM)

  for (let m = 0; m < 1440; m += 15) {
    // Distance from wake time in minutes
    const elapsedMinutes = (m - actualWakeMinutes + 1440) % 1440;

    // Process C: Dual-peak sinusoidal oscillator
    const c1 = 45 * Math.cos(((2 * Math.PI) / 1440) * (m - phi1));
    const c2 = 25 * Math.cos(((4 * Math.PI) / 1440) * (m - phi2));
    const processC = c1 + c2;

    // Process S: Homeostatic sleep drive buildup
    // Increases as awake time expands, amplified by baseline sleep debt
    const hoursAwake = elapsedMinutes / 60;
    const processS = (hoursAwake * 4.2) + (sleepDebtHours * 3.5);

    // Raw Alertness Composite: Range roughly -80 to +80
    const rawAlertness = Math.round(processC - processS + 35);
    const clampedAlertness = Math.max(-100, Math.min(100, rawAlertness));

    // Determine Zone
    let zone: CircadianZone = 'sleep_window';
    const recs: HabitEnergyProfile[] = [];

    if (elapsedMinutes >= 0 && elapsedMinutes < 60) {
      zone = 'sleep_inertia';
      recs.push('sensory_grounding');
    } else if (elapsedMinutes >= 90 && elapsedMinutes < 330) {
      zone = 'morning_peak';
      recs.push('deep_cognitive');
    } else if (elapsedMinutes >= 390 && elapsedMinutes < 540) {
      zone = 'afternoon_dip';
      recs.push('physical_recovery');
    } else if (elapsedMinutes >= 540 && elapsedMinutes < 750) {
      zone = 'evening_peak';
      recs.push('physical_high', 'deep_cognitive');
    } else if (elapsedMinutes >= 780 && elapsedMinutes < 960) {
      zone = 'wind_down';
      recs.push('wind_down_calm');
    } else {
      zone = 'sleep_window';
    }

    points.push({
      timeMinutes: m,
      alertnessScore: clampedAlertness,
      zone,
      recommendedProfiles: recs,
    });
  }

  return points;
}

/**
 * 4. Dynamic Habit Friction & Zone Routing Evaluator
 * Checks whether an intended habit execution time aligns with biological optimal windows.
 */
export function evaluateHabitBiologicalAlignment(
  habitEnergyProfile: HabitEnergyProfile,
  targetTimeMinutes: number,
  energyCurve: CircadianEnergyPoint[],
  sleepDebtAnalysis: SleepDebtAnalysis
): {
  isAligned: boolean;
  currentZone: CircadianZone;
  alertnessScore: number;
  recommendationMessage: string;
  recommendedAlternativeWindow?: { startMinutes: number; endMinutes: number; zoneName: string };
} {
  // Find closest 15-min index
  const index = Math.floor(targetTimeMinutes / 15);
  const point = energyCurve[index] || energyCurve[0];

  const isAligned = point.recommendedProfiles.includes(habitEnergyProfile);

  // If misaligned, locate the best biological window for this habit profile
  let bestWindow: { startMinutes: number; endMinutes: number; zoneName: string } | undefined;
  if (!isAligned) {
    const matchingPoints = energyCurve.filter(p => p.recommendedProfiles.includes(habitEnergyProfile));
    if (matchingPoints.length > 0) {
      const first = matchingPoints[0];
      const last = matchingPoints[matchingPoints.length - 1];
      bestWindow = {
        startMinutes: first.timeMinutes,
        endMinutes: last.timeMinutes,
        zoneName: first.zone,
      };
    }
  }

  let message = 'Timing is biologically optimal for this habit category.';
  if (!isAligned) {
    if (point.zone === 'sleep_inertia' && habitEnergyProfile === 'deep_cognitive') {
      message = 'High cognitive friction during Sleep Inertia. Delay complex tasks by 60–90 minutes.';
    } else if (point.zone === 'afternoon_dip' && habitEnergyProfile === 'deep_cognitive') {
      message = 'Prefrontal cortex is in the postprandial dip. Consider moving Deep Work to the Morning Peak or Evening Surge.';
    } else if (point.zone === 'wind_down' && habitEnergyProfile === 'physical_high') {
      message = 'Intense exercise raises core body temperature and cortisol, which blocks melatonin release and delays deep sleep.';
    } else {
      message = `Suboptimal energy window (${point.zone}). Best executed during ${bestWindow?.zoneName ?? 'an aligned zone'}.`;
    }
  }

  if (sleepDebtAnalysis.debtStatus === 'high_friction' && habitEnergyProfile === 'deep_cognitive') {
    message += ` ⚠️ High Sleep Debt (${sleepDebtAnalysis.rollingDebtHours}h) detected: Use Elastic Target (${Math.round(sleepDebtAnalysis.elasticTargetScaleFactor * 100)}% minimum volume) to avoid burnout.`;
  }

  return {
    isAligned,
    currentZone: point.zone,
    alertnessScore: point.alertnessScore,
    recommendationMessage: message,
    recommendedAlternativeWindow: bestWindow,
  };
}

/**
 * 5. Circadian Flow Bonus Calculator
 * Awards gamification XP multiplier (+25%) when habit is completed in an aligned biological window.
 */
export function calculateCircadianBonusXp(
  baseXp: number,
  isBiologicallyAligned: boolean
): { xpAwarded: number; bonusApplied: boolean; bonusMultiplier: number } {
  if (isBiologicallyAligned) {
    const bonusMultiplier = 1.25;
    return {
      xpAwarded: Math.round(baseXp * bonusMultiplier),
      bonusApplied: true,
      bonusMultiplier,
    };
  }
  return {
    xpAwarded: baseXp,
    bonusApplied: false,
    bonusMultiplier: 1.0,
  };
}
