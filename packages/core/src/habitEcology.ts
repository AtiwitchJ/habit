import { addDays, daysBetween, type LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord } from './repo.ts';
import { isDue } from './streak.ts';

export type CorrelationType = 'PHI_BINARY' | 'PEARSON_CONTINUOUS' | 'POINT_BISERIAL';

export interface ContingencyTable {
  n11: number; // Both Completed (Co-Success)
  n10: number; // Habit X Done, Habit Y Missed
  n01: number; // Habit X Missed, Habit Y Done
  n00: number; // Both Missed (Co-Failure)
  n1Dot: number; // Total X Done (n11 + n10)
  n0Dot: number; // Total X Missed (n01 + n00)
  nDot1: number; // Total Y Done (n11 + n01)
  nDot0: number; // Total Y Missed (n10 + n00)
  totalN: number;
}

export interface LaggedCorrelationPoint {
  lagDays: number; // -3, -2, -1, 0, +1, +2, +3
  coefficient: number;
  sampleSize: number;
  pValue: number;
}

export type DirectionalityType =
  | 'A_LEADS_B'
  | 'B_LEADS_A'
  | 'SYNCHRONOUS_CLUSTER'
  | 'ANTAGONISTIC'
  | 'INDEPENDENT';

export interface PairwiseEcologyResult {
  habitIdA: string;
  habitIdB: string;
  habitNameA: string;
  habitNameB: string;
  metricType: CorrelationType;
  sameDayCorrelation: number; // phi or r at lag 0
  laggedProfile: LaggedCorrelationPoint[];
  directionality: DirectionalityType;
  dominoRiskRatio: number; // Relative Risk RR(B_fail | A_fail)
  isStatisticallySignificant: boolean;
  pValue: number;
  sampleSize: number;
  status: 'VALID' | 'INSUFFICIENT_DATA' | 'ZERO_VARIANCE';
}

export interface KeystoneHabitRank {
  habitId: string;
  habitName: string;
  keystoneScore: number; // 0.0 to 1.0 (KIS)
  outboundInfluenceCount: number; // Number of habits positively impacted
  dominoProtectionPower: number; // Peak Relative Risk buffered
  tier: 'ALPHA_KEYSTONE' | 'CATALYST' | 'SUPPORTIVE' | 'ISOLATED';
}

export interface EcologyInsightCard {
  id: string;
  category:
    | 'KEYSTONE_DISCOVERY'
    | 'DOMINO_ALERT'
    | 'HABIT_STACKING_OPPORTUNITY'
    | 'ANTAGONISTIC_FRICTION';
  title: string;
  narrativeText: string;
  actionRecommendation: string;
  impactScore: number; // 0 to 100
  relatedHabitIds: string[];
}

export interface HabitEcologyReport {
  generatedAt: string;
  windowDays: number;
  totalHabitsAnalyzed: number;
  pairwiseMatrix: PairwiseEcologyResult[];
  keystoneRankings: KeystoneHabitRank[];
  dominoAlerts: PairwiseEcologyResult[];
  actionableInsights: EcologyInsightCard[];
}

/**
 * Builds a 2x2 contingency table from aligned boolean check-in arrays.
 */
export function buildContingencyTable(x: boolean[], y: boolean[]): ContingencyTable {
  if (x.length !== y.length) {
    throw new RangeError(`Array lengths must match. Received X: ${x.length}, Y: ${y.length}`);
  }

  let n11 = 0;
  let n10 = 0;
  let n01 = 0;
  let n00 = 0;

  for (let i = 0; i < x.length; i++) {
    const valX = x[i];
    const valY = y[i];
    if (valX && valY) n11++;
    else if (valX && !valY) n10++;
    else if (!valX && valY) n01++;
    else n00++;
  }

  const n1Dot = n11 + n10;
  const n0Dot = n01 + n00;
  const nDot1 = n11 + n01;
  const nDot0 = n10 + n00;
  const totalN = x.length;

  return {
    n11,
    n10,
    n01,
    n00,
    n1Dot,
    n0Dot,
    nDot1,
    nDot0,
    totalN,
  };
}

/**
 * Computes the exact Phi coefficient (mean square contingency) from a 2x2 table.
 * Gracefully returns 0.0 with 'ZERO_VARIANCE' if a habit had 0% or 100% variance.
 */
export function calculatePhi(table: ContingencyTable): { phi: number; status: 'VALID' | 'ZERO_VARIANCE' } {
  const denominatorSquared = table.n1Dot * table.n0Dot * table.nDot1 * table.nDot0;

  if (denominatorSquared === 0 || table.totalN < 2) {
    return { phi: 0.0, status: 'ZERO_VARIANCE' };
  }

  const numerator = table.n11 * table.n00 - table.n10 * table.n01;
  const denominator = Math.sqrt(denominatorSquared);
  const rawPhi = numerator / denominator;

  const phi = Math.max(-1.0, Math.min(1.0, rawPhi));
  return { phi: Number(phi.toFixed(4)), status: 'VALID' };
}

/**
 * Computes standard Pearson product-moment correlation for continuous numerical series.
 */
export function calculatePearson(x: number[], y: number[]): { r: number; status: 'VALID' | 'ZERO_VARIANCE' } {
  if (x.length !== y.length || x.length < 2) {
    return { r: 0.0, status: 'ZERO_VARIANCE' };
  }

  const n = x.length;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let sumDiffX2 = 0;
  let sumDiffY2 = 0;

  for (let i = 0; i < n; i++) {
    const diffX = x[i] - meanX;
    const diffY = y[i] - meanY;
    numerator += diffX * diffY;
    sumDiffX2 += diffX * diffX;
    sumDiffY2 += diffY * diffY;
  }

  const denominator = Math.sqrt(sumDiffX2 * sumDiffY2);
  if (denominator === 0) {
    return { r: 0.0, status: 'ZERO_VARIANCE' };
  }

  const r = Math.max(-1.0, Math.min(1.0, numerator / denominator));
  return { r: Number(r.toFixed(4)), status: 'VALID' };
}

/**
 * Computes two-tailed Student's t-test p-value approximation for sample size N and correlation r.
 */
export function calculatePValue(r: number, n: number): number {
  if (n <= 2 || Math.abs(r) >= 1.0) return 0.0;
  const df = n - 2;
  const t = Math.abs(r) * Math.sqrt(df / Math.max(1e-9, 1 - r * r));
  const z = t;
  const p = 2 * (1 - normalCdf(z));
  return Number(Math.max(0.0001, Math.min(1.0, p)).toFixed(4));
}

function normalCdf(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - prob : prob;
}

/**
 * Computes Relative Risk of failure: RR = P(Y=0 | X=0) / P(Y=0 | X=1)
 */
export function calculateDominoRiskRatio(table: ContingencyTable): number {
  const probFailGivenXFail = table.n0Dot > 0 ? table.n00 / table.n0Dot : 0;
  const probFailGivenXPass = table.n1Dot > 0 ? table.n10 / table.n1Dot : 0;

  if (probFailGivenXPass === 0) {
    return probFailGivenXFail > 0 ? 5.0 : 1.0;
  }

  const rr = probFailGivenXFail / probFailGivenXPass;
  return Number(Math.min(10.0, Math.max(0.1, rr)).toFixed(2));
}

/**
 * Calculates Time-Lagged Cross-Correlation for shifts from -maxLag to +maxLag (days).
 */
export function calculateLaggedSeries(
  xTimeSeries: boolean[],
  yTimeSeries: boolean[],
  maxLag: number = 3
): LaggedCorrelationPoint[] {
  const points: LaggedCorrelationPoint[] = [];

  for (let lag = -maxLag; lag <= maxLag; lag++) {
    const alignedX: boolean[] = [];
    const alignedY: boolean[] = [];

    for (let t = 0; t < xTimeSeries.length; t++) {
      const targetT = t + lag;
      if (targetT >= 0 && targetT < yTimeSeries.length) {
        alignedX.push(xTimeSeries[t]);
        alignedY.push(yTimeSeries[targetT]);
      }
    }

    if (alignedX.length >= 8) {
      const table = buildContingencyTable(alignedX, alignedY);
      const { phi } = calculatePhi(table);
      const pVal = calculatePValue(phi, alignedX.length);
      points.push({
        lagDays: lag,
        coefficient: phi,
        sampleSize: alignedX.length,
        pValue: pVal,
      });
    }
  }

  return points;
}

/**
 * Extracts binary completion states across an ordered series of dates.
 */
export function extractHabitDailySeries(
  habit: HabitRecord,
  logs: LogRecord[],
  dates: LogicalDate[]
): { completed: boolean[]; due: boolean[] } {
  const logMap = new Map<LogicalDate, LogRecord>();
  for (const log of logs) {
    if (log.habitId === habit.id) {
      logMap.set(log.logicalDate, log);
    }
  }

  const completed: boolean[] = [];
  const due: boolean[] = [];

  for (const date of dates) {
    const isHabitDue = date >= habit.startDate && isDue(habit.schedule, date);
    due.push(isHabitDue);

    const log = logMap.get(date);
    let isDone = false;

    if (habit.quit) {
      // Quit habit: done if not relapsed
      isDone = !log || log.kind !== 'relapse';
    } else {
      isDone = !!log && log.kind === 'complete' && log.value >= habit.target;
    }

    completed.push(isDone);
  }

  return { completed, due };
}

/**
 * Evaluates pairwise relationship between Habit A and Habit B across a date window.
 */
export function calculatePairwiseEcology(
  habitA: HabitRecord,
  habitB: HabitRecord,
  logsA: LogRecord[],
  logsB: LogRecord[],
  dates: LogicalDate[]
): PairwiseEcologyResult {
  const seriesA = extractHabitDailySeries(habitA, logsA, dates);
  const seriesB = extractHabitDailySeries(habitB, logsB, dates);

  // Filter co-occurrences where both were due
  const maskedA: boolean[] = [];
  const maskedB: boolean[] = [];

  for (let i = 0; i < dates.length; i++) {
    if (seriesA.due[i] && seriesB.due[i]) {
      maskedA.push(seriesA.completed[i]);
      maskedB.push(seriesB.completed[i]);
    }
  }

  const sampleSize = maskedA.length;
  if (sampleSize < 7) {
    return {
      habitIdA: habitA.id,
      habitIdB: habitB.id,
      habitNameA: habitA.name,
      habitNameB: habitB.name,
      metricType: 'PHI_BINARY',
      sameDayCorrelation: 0.0,
      laggedProfile: [],
      directionality: 'INDEPENDENT',
      dominoRiskRatio: 1.0,
      isStatisticallySignificant: false,
      pValue: 1.0,
      sampleSize,
      status: 'INSUFFICIENT_DATA',
    };
  }

  const table = buildContingencyTable(maskedA, maskedB);
  const { phi, status } = calculatePhi(table);
  const pValue = calculatePValue(phi, sampleSize);
  const isStatisticallySignificant = pValue < 0.05 && sampleSize >= 10;
  const dominoRiskRatio = calculateDominoRiskRatio(table);

  // Time-Lagged Cross-Correlation on full daily series
  const laggedProfile = calculateLaggedSeries(seriesA.completed, seriesB.completed, 3);
  const forwardLag = laggedProfile.find((p) => p.lagDays === 1)?.coefficient ?? 0;
  const reverseLag = laggedProfile.find((p) => p.lagDays === -1)?.coefficient ?? 0;

  // Determine directionality
  let directionality: DirectionalityType = 'INDEPENDENT';
  if (phi <= -0.25) {
    directionality = 'ANTAGONISTIC';
  } else if (phi <= 0 && forwardLag <= -0.25) {
    directionality = 'ANTAGONISTIC';
  } else if (forwardLag >= 0.25 && forwardLag > reverseLag + 0.15) {
    directionality = 'A_LEADS_B';
  } else if (reverseLag >= 0.25 && reverseLag > forwardLag + 0.15) {
    directionality = 'B_LEADS_A';
  } else if (phi >= 0.25) {
    directionality = 'SYNCHRONOUS_CLUSTER';
  }

  return {
    habitIdA: habitA.id,
    habitIdB: habitB.id,
    habitNameA: habitA.name,
    habitNameB: habitB.name,
    metricType: 'PHI_BINARY',
    sameDayCorrelation: phi,
    laggedProfile,
    directionality,
    dominoRiskRatio,
    isStatisticallySignificant,
    pValue,
    sampleSize,
    status,
  };
}

/**
 * Computes Keystone Habit Impact Scores (KIS) using graph network centrality.
 */
export function calculateKeystoneRankings(
  habits: HabitRecord[],
  pairwiseResults: PairwiseEcologyResult[]
): KeystoneHabitRank[] {
  const scores: Record<
    string,
    { positiveOutboundMass: number; outboundCount: number; maxRR: number }
  > = {};

  for (const h of habits) {
    scores[h.id] = { positiveOutboundMass: 0, outboundCount: 0, maxRR: 1.0 };
  }

  for (const pair of pairwiseResults) {
    if (pair.status !== 'VALID') continue;

    const forwardLag = pair.laggedProfile.find((p) => p.lagDays === 1)?.coefficient ?? 0;
    const effectiveWeight = Math.max(0, 0.4 * pair.sameDayCorrelation + 0.6 * forwardLag);

    if (effectiveWeight > 0.15 && scores[pair.habitIdA]) {
      scores[pair.habitIdA].positiveOutboundMass += effectiveWeight;
      scores[pair.habitIdA].outboundCount += 1;
    }

    if (scores[pair.habitIdA] && pair.dominoRiskRatio > scores[pair.habitIdA].maxRR) {
      scores[pair.habitIdA].maxRR = pair.dominoRiskRatio;
    }
  }

  const maxPossibleMass = Math.max(1, habits.length - 1);

  const rankings: KeystoneHabitRank[] = habits.map((h) => {
    const rawScore = (scores[h.id]?.positiveOutboundMass ?? 0) / maxPossibleMass;
    const normalizedScore = Number(Math.min(1.0, rawScore).toFixed(3));

    let tier: KeystoneHabitRank['tier'] = 'ISOLATED';
    if (normalizedScore >= 0.45) tier = 'ALPHA_KEYSTONE';
    else if (normalizedScore >= 0.25) tier = 'CATALYST';
    else if (normalizedScore >= 0.1) tier = 'SUPPORTIVE';

    return {
      habitId: h.id,
      habitName: h.name,
      keystoneScore: normalizedScore,
      outboundInfluenceCount: scores[h.id]?.outboundCount ?? 0,
      dominoProtectionPower: scores[h.id]?.maxRR ?? 1.0,
      tier,
    };
  });

  return rankings.sort((a, b) => b.keystoneScore - a.keystoneScore);
}

/**
 * Applies Benjamini-Hochberg (BH) False Discovery Rate procedure to pairwise results.
 */
export function applyBenjaminiHochbergFDR(
  pairwise: PairwiseEcologyResult[],
  qTarget: number = 0.1
): PairwiseEcologyResult[] {
  const validPairs = pairwise.filter((p) => p.status === 'VALID');
  if (validPairs.length === 0) return pairwise;

  // Sort ascending by p-value
  const sorted = [...validPairs].sort((a, b) => a.pValue - b.pValue);
  const m = sorted.length;

  let maxSignificantIndex = -1;
  for (let k = 0; k < m; k++) {
    const pVal = sorted[k].pValue;
    const bhCritical = ((k + 1) / m) * qTarget;
    if (pVal <= bhCritical) {
      maxSignificantIndex = k;
    }
  }

  const significantSet = new Set<string>();
  for (let i = 0; i <= maxSignificantIndex; i++) {
    significantSet.add(`${sorted[i].habitIdA}:${sorted[i].habitIdB}`);
  }

  return pairwise.map((p) => {
    if (p.status !== 'VALID') return p;
    const isSig = significantSet.has(`${p.habitIdA}:${p.habitIdB}`);
    return {
      ...p,
      isStatisticallySignificant: isSig,
    };
  });
}

/**
 * Generates natural language actionable insights from ecological findings.
 */
export function generateEcologyInsights(
  pairwise: PairwiseEcologyResult[],
  keystones: KeystoneHabitRank[],
  lang: 'en' | 'th' = 'th'
): EcologyInsightCard[] {
  const insights: EcologyInsightCard[] = [];

  // 1. Alpha Keystone Insight
  const topKeystone = keystones.find((k) => k.tier === 'ALPHA_KEYSTONE' || k.tier === 'CATALYST');
  if (topKeystone && topKeystone.keystoneScore > 0.2) {
    insights.push({
      id: `keystone-${topKeystone.habitId}`,
      category: 'KEYSTONE_DISCOVERY',
      title:
        lang === 'th'
          ? `🌟 เสาหลักพฤติกรรม (Keystone Habit): ${topKeystone.habitName}`
          : `🌟 Keystone Habit Discovered: ${topKeystone.habitName}`,
      narrativeText:
        lang === 'th'
          ? `จากการวิเคราะห์พฤติกรรมแบบพหุตัวแปร เมื่อคุณทำ "${topKeystone.habitName}" สำเร็จ จะช่วยส่งแรงผลักดันเชิงบวกไปยังนิสัยอื่นอีก ${topKeystone.outboundInfluenceCount} นิสัยอย่างมีนัยสำคัญทางสถิติ`
          : `Empirical analysis proves that completing "${topKeystone.habitName}" creates a positive cascade across ${topKeystone.outboundInfluenceCount} other habits.`,
      actionRecommendation:
        lang === 'th'
          ? `จัดนิสัยนี้ไว้เป็น P0 อันดับแรกของวัน เพื่อเป็นตัวจุดชนวนพลังบวก (Positive Catalyst)`
          : `Prioritize this habit as your P0 morning anchor to ignite daily momentum.`,
      impactScore: Math.round(topKeystone.keystoneScore * 100),
      relatedHabitIds: [topKeystone.habitId],
    });
  }

  // 2. High Domino Alerts (RR >= 2.0)
  for (const pair of pairwise) {
    if (pair.dominoRiskRatio >= 2.0 && pair.isStatisticallySignificant) {
      insights.push({
        id: `domino-${pair.habitIdA}-${pair.habitIdB}`,
        category: 'DOMINO_ALERT',
        title:
          lang === 'th'
            ? `⚠️ สัญญาณเตือนโดมิโนพังทลาย: ${pair.habitNameA} ➔ ${pair.habitNameB}`
            : `⚠️ Domino Collapse Warning: ${pair.habitNameA} ➔ ${pair.habitNameB}`,
        narrativeText:
          lang === 'th'
            ? `วันที่คุณพลาด "${pair.habitNameA}" มีโอกาสเพิ่มขึ้นถึง ${pair.dominoRiskRatio} เท่า ที่คุณจะพลาด "${pair.habitNameB}" ในเวลาต่อมา`
            : `Skipping "${pair.habitNameA}" increases the probability of skipping "${pair.habitNameB}" by ${pair.dominoRiskRatio}x.`,
        actionRecommendation:
          lang === 'th'
            ? `เมื่อพลาด ${pair.habitNameA} ให้เปิด Circuit Breaker ปรับ ${pair.habitNameB} ลงเป็น Minimum Viable Action ทันทีเพื่อเบรกโดมิโน`
            : `If you miss ${pair.habitNameA}, immediately scale ${pair.habitNameB} to an MVA to stop the domino effect.`,
        impactScore: Math.min(100, Math.round(pair.dominoRiskRatio * 20)),
        relatedHabitIds: [pair.habitIdA, pair.habitIdB],
      });
    }
  }

  // 3. Stacking Synergy (sameDayCorrelation >= 0.40)
  for (const pair of pairwise) {
    if (pair.sameDayCorrelation >= 0.4 && pair.isStatisticallySignificant) {
      insights.push({
        id: `stack-${pair.habitIdA}-${pair.habitIdB}`,
        category: 'HABIT_STACKING_OPPORTUNITY',
        title:
          lang === 'th'
            ? `🔗 โอกาสสร้าง Habit Stack: ${pair.habitNameA} + ${pair.habitNameB}`
            : `🔗 Habit Stacking Opportunity: ${pair.habitNameA} + ${pair.habitNameB}`,
        narrativeText:
          lang === 'th'
            ? `นิสัยทั้งสองมีความสอดคล้องเชิงบวกสูงมาก (${(pair.sameDayCorrelation * 100).toFixed(0)}% Synergy) การทำร่วมกันจะช่วยประหยัดพลังงานสมอง`
            : `These habits exhibit strong positive co-occurrence (${(pair.sameDayCorrelation * 100).toFixed(0)}% synergy). Bundling them conserves executive willpower.`,
        actionRecommendation:
          lang === 'th'
            ? `ผูกสองนิสัยนี้เป็น Synaptic Stack เดียวกันเพื่อความลื่นไหลต่อเนื่อง`
            : `Bundle them into a single synaptic sequence for effortless execution.`,
        impactScore: Math.round(pair.sameDayCorrelation * 80),
        relatedHabitIds: [pair.habitIdA, pair.habitIdB],
      });
      break; // Keep to 1 top stack recommendation to avoid overload
    }
  }

  // 4. Antagonistic Friction
  for (const pair of pairwise) {
    if (pair.sameDayCorrelation <= -0.25 || pair.directionality === 'ANTAGONISTIC') {
      insights.push({
        id: `antag-${pair.habitIdA}-${pair.habitIdB}`,
        category: 'ANTAGONISTIC_FRICTION',
        title:
          lang === 'th'
            ? `⚡ ความขัดแย้งของพฤติกรรม (Friction): ${pair.habitNameA} vs ${pair.habitNameB}`
            : `⚡ Behavioral Friction Detected: ${pair.habitNameA} vs ${pair.habitNameB}`,
        narrativeText:
          lang === 'th'
            ? `การทำ "${pair.habitNameA}" มีแนวโน้มแย่งเวลาหรือพลังงานของ "${pair.habitNameB}" (สัมประสิทธิ์ติดลบ ${pair.sameDayCorrelation})`
            : `Performing "${pair.habitNameA}" cannibalizes willpower or time required for "${pair.habitNameB}" (negative coefficient ${pair.sameDayCorrelation}).`,
        actionRecommendation:
          lang === 'th'
            ? `แยกช่วงเวลาของสองนิสัยนี้ออกจากกันให้ชัดเจน เช่น นิสัยหนึ่งช่วงเช้า และอีกนิสัยหนึ่งช่วงเย็น`
            : `Separate these habits temporally (e.g. one morning, one evening) to prevent interference.`,
        impactScore: Math.round(Math.abs(pair.sameDayCorrelation) * 75),
        relatedHabitIds: [pair.habitIdA, pair.habitIdB],
      });
      break;
    }
  }

  return insights;
}

/**
 * End-to-end report generator: analyzes habits and logs over a rolling date window.
 */
export function computeHabitEcologyReport(
  habits: HabitRecord[],
  logs: Record<string, LogRecord[]>,
  today: LogicalDate,
  windowDays: number = 30,
  lang: 'en' | 'th' = 'th'
): HabitEcologyReport {
  // Generate date window [today - windowDays + 1, today]
  const dates: LogicalDate[] = [];
  for (let i = windowDays - 1; i >= 0; i--) {
    dates.push(addDays(today, -i));
  }

  const activeHabits = habits.filter((h) => !h.archivedAt && !h.deletedAt);
  const pairwiseResults: PairwiseEcologyResult[] = [];

  for (let i = 0; i < activeHabits.length; i++) {
    for (let j = 0; j < activeHabits.length; j++) {
      if (i === j) continue;
      const hA = activeHabits[i];
      const hB = activeHabits[j];
      const pair = calculatePairwiseEcology(
        hA,
        hB,
        logs[hA.id] ?? [],
        logs[hB.id] ?? [],
        dates
      );
      pairwiseResults.push(pair);
    }
  }

  const adjustedPairs = applyBenjaminiHochbergFDR(pairwiseResults, 0.1);
  const keystoneRankings = calculateKeystoneRankings(activeHabits, adjustedPairs);
  const dominoAlerts = adjustedPairs.filter(
    (p) => p.dominoRiskRatio >= 2.0 && p.isStatisticallySignificant
  );
  const actionableInsights = generateEcologyInsights(adjustedPairs, keystoneRankings, lang);

  return {
    generatedAt: new Date().toISOString(),
    windowDays,
    totalHabitsAnalyzed: activeHabits.length,
    pairwiseMatrix: adjustedPairs,
    keystoneRankings,
    dominoAlerts,
    actionableInsights,
  };
}
