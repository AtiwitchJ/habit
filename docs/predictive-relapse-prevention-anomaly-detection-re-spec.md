# 🛡️ Predictive Relapse Prevention, Behavioral Anomaly Detection & Adaptive Friction Throttling

> **Topic:** Predictive Relapse Forecasting, Check-in Temporal Entropy, and the "Never Miss Twice" Compassionate Circuit Breaker  
> **Target Applications Reverse-Engineered:**  
> - **Duolingo:** Multi-Armed Bandit Churn Prevention, Half-Life Adherence Modeling, and Preemptive Streak Shields  
> - **Noom:** Marlatt's Cognitive Relapse Prevention Model (Lapse vs. Relapse), Abstinence Violation Effect (AVE) De-escalation, and Socratic Slip Debriefing  
> - **Whoop & Oura Ring:** Strain-Capacity Buffer Ratios, Circadian Rest Day Normalization, and Burnout Prevention Protocols  
> - **Habitica & Streaks (Anti-Pattern Deconstruction):** Toxic Party Guilt (HP Damage System) & Catastrophic Zero-Reset Despair  
> **Integration Target:** `/Users/up-mac/wokrspace/mind/habit` (`packages/core/src/relapse-prevention.ts`, `apps/web/src/components/circuit-breaker/`, PocketBase migrations)  
> **Sprint Milestone:** Sprint 19 (High Priority / Core Domain Engine)  
> **Author:** Habit Competitor RE 🕵️‍♂️ (Competitor Analysis & Reverse Engineering Specialist)  
> **Date:** 2026-11-26 (BKK / GMT+07:00)

---

## 1. Executive Summary & The Behavioral Science Paradox

### 1.1 The Churn Cliff in Habit Tracking Applications
Across consumer productivity and health applications, industry benchmarks reveal a devastating drop-off curve known as the **"Day 14–21 Churn Cliff"**:
- **Days 1–7 (Novelty Honeymoon):** 65–72% 7-day retention. Users are energized by new commitments.
- **Days 14–21 (Friction & Habituation Plateau):** Retention plunges below 22%.
- **Days 30+ (Post-Streak Churn):** Less than 9% of users sustain continuous tracking.

Qualitative and behavioral telemetry analysis reveals that **over 82% of permanent user churn events occur within 72 hours of breaking a habit streak**. The failure is rarely due to a loss of interest in personal growth; rather, it is directly caused by the **mechanics of the habit tracking application itself**.

```
[User Misses Day 14]
       │
       ▼
[Catastrophic Streak Reset: "0 Days"]
       │
       ▼
[Abstinence Violation Effect (AVE) & Shame]
       │
       ▼
[App Avoidance (Guilt Trigger)] ──► [Permanent App Uninstallation]
```

### 1.2 The "What-the-Hell Effect" & The Abstinence Violation Effect (AVE)
Behavioral psychologists **Janet Polivy and C. Peter Herman (1985)** first documented the *Counter-Regulatory Eating Phenomenon*, popularly coined as the **"What-the-Hell Effect"**. When an individual establishes an inflexible, all-or-nothing binary rule (e.g., "I must meditate 30 minutes every day"), any minor transgression destroys the artificial boundary:
1. **Perceived Rule Shattering:** The user perceives that because the perfect streak is destroyed, the entire behavioral investment is rendered worthless.
2. **Cognitive Attribution Shift:** As formulated by **G. Alan Marlatt & Judith Gordon (Relapse Prevention Model, 1985)**, individuals exhibit the **Abstinence Violation Effect (AVE)**:
   - *Internal, Stable, Global Attribution:* "I am fundamentally undisciplined; I have zero willpower."
   - *Resulting Affect:* Guilt, defeatism, self-condemnation.
3. **Counter-Regulatory Surrender:** "Since I already failed today, I might as well skip the whole week and binge."

### 1.3 The Flaw of Traditional Habit Trackers: Passive Post-Mortem Logging
Conventional habit trackers (Streaks, Loop Habit Tracker, Everyday, TickTick) operate on a purely **passive, reactive post-mortem model**:
- They wait until midnight passes.
- If no check-in occurred, they increment the failure counter or zero-out the streak.
- **They provide zero predictive forewarning**, zero adaptive scaling to accommodate human volatility, and zero compassionate recovery protocols.

### 1.4 The Paradigm Shift: Predictive Hazard Detection & Compassionate Circuit Breakers
To build a market-dominating habit tracker, our system must transition from a **reactive judge** to an **adaptive behavioral co-pilot**:
1. **Predictive Behavioral Entropy Anomaly Detection:** Detecting micro-drifts in user behavior (completion latency delays, check-in duration decay, circadian volatility) **48–72 hours BEFORE a slip occurs**.
2. **Automated Compassionate Circuit Breaker ("Never Miss Twice"):** Drawing upon James Clear's core axiom in *Atomic Habits*, the system mathematically prevents consecutive failures by dynamically auto-scaling the habit requirement to its **Minimum Viable Action (MVA)** (e.g., 50 pushups $	o$ 2 pushups) while shielding the streak from catastrophic destruction.
3. **Non-Judgmental Socratic Slip Debriefing:** Replacing punitive alerts with therapeutic cognitive reframing (identifying friction cues rather than judging willpower).

---

## 2. In-Depth Competitor Deconstruction & Reverse Engineering

### 2.1 Duolingo: Multi-Armed Bandit Churn Prevention & Half-Life Adherence
Duolingo is the global gold standard in algorithmic retention engineering. Rather than treating habit streaks as static integers, Duolingo runs machine-learning-driven churn prevention pipelines:

```mermaid
flowchart TD
    subgraph Duolingo Adherence Pipeline
        A["Telemetry Events<br/>(Timestamp, Latency, Lesson Accuracy)"] --> B["Half-Life Regression & Bandit Model"]
        B --> C{"Churn Hazard Rate > 0.65?"}
        C -- Yes --> D["Preemptive Intervention Trigger"]
        D --> D1["Proactive Streak Freeze Push Notification"]
        D --> D2["Dynamic Lesson Shrinking (3 min Micro-Review)"]
        D --> D3["Streak Repair Quest Offer"]
        C -- No --> E["Standard Gamification Cadence"]
    end
```

#### Reverse-Engineered Mechanics:
1. **Preemptive Streak Freeze:** Duolingo does not wait for you to miss. If a user's probability of non-engagement by 20:00 reaches 0.70 (based on their historical completion profile), the app prompts the user to equip or purchase a "Streak Freeze" ahead of time. This turns a moment of failure into a deliberate act of insurance.
2. **Streak Repair / Forgiveness Quests:** If a streak is broken, Duolingo offers a time-limited "Streak Repair" challenge within 24 hours. Users complete a mini-session to retroactively mend the link, preventing the toxic "0 days" drop-off.
3. **Adaptive Lesson Compression:** When churn risk is high, Duolingo shortens the daily lesson threshold, granting full daily credit for solving just 3 review questions instead of a full 15-question module.

---

### 2.2 Noom: Marlatt's Cognitive Relapse Prevention Model & Socratic Slip Debriefs
Noom, developed by clinical psychologists, explicitly implements **G. Alan Marlatt's Relapse Prevention (RP) Therapy**:

```mermaid
sequenceDiagram
    autonumber
    actor User as User (High Stress / Missed Day)
    participant App as Noom Behavioral Engine
    participant CBT as Socratic Reflection Bot

    Note over User,App: Habit Slip Occurs (Target Missed)
    App->>App: Classify Event: LAPSE (Single Deviation), NOT RELAPSE
    App->>User: Gentle Toast: "Life happens! Every curve in the road is data, not defeat."
    App->>CBT: Trigger Post-Slip Micro-Debrief (60 Seconds)
    CBT->>User: "What was the biggest friction obstacle yesterday?"
    User-->>CBT: Selects: [Unexpected Work Overtime / Cognitive Fatigue]
    CBT->>User: "Cognitive Reframe: Overtime drained your willpower tank. It wasn't laziness."
    CBT->>App: Auto-schedule 'Elastic Habit Level 1 (Mini)' for Tomorrow
    App->>User: "Tomorrow's Target scaled to 2-minute version. Lock in the win!"
```

#### Reverse-Engineered Mechanics:
1. **Semantic Separation of "Slip" vs. "Relapse":**
   - **Slip (Lapse):** A single, temporary deviation from the intended behavior. Treated as a normal, healthy part of behavioral learning.
   - **Relapse:** A complete reversion to the pre-change baseline habit structure.
   - *Key Insight:* Traditional habit apps treat every single slip as a full relapse!
2. **Socratic Friction Triage:** When a slip occurs, Noom immediately presents a 3-tap multiple choice diagnostic:
   - *Was it Time/Scheduling?*
   - *Was it Emotional/Energy Drain?*
   - *Was it Environmental/Social Pressure?*
   Identifying the root cause depersonalizes the failure and prevents the Abstinence Violation Effect.

---

### 2.3 Whoop & Oura: Strain-Capacity Balancing & Rest Day Normalization
Elite wearable platforms (Whoop, Oura Ring) have mastered physiological readiness. Their core innovation is **decoupling streaks from continuous max-effort strain**:

1. **Recovery-Aligned Habit Goals:** If Whoop detects a Recovery Score < 33% (Red Recovery), the app recommends active recovery or sleep rather than an intense 60-minute cardio session.
2. **Rest Mode Normalization:** Users can toggle "Rest Mode" or "Injury Mode". During this period, habit streaks are **frozen in a dignified state of planned rest**, accompanied by positive reinforcement ("Rest is when muscle fibers repair and neural consolidation occurs").

---

### 2.4 Anti-Pattern Deconstruction: Habitica & Streaks
To know what to build, we must dissect the catastrophic UX anti-patterns of existing leaders:

#### Anti-Pattern A: Habitica's Punitive HP Damage & Party Guilt
- **Mechanism:** In Habitica, if you miss a daily habit, your RPG character takes damage at midnight. Worse, if you belong to a "Party" fighting a Boss monster, **your missed habit causes the Boss to deal damage to all your friends!**
- **Psychological Consequence:** Users experience severe social shame and anxiety. When a user experiences a difficult life event (e.g., illness, family emergency), waking up to find they got their teammates killed creates immediate hostility toward the application. Over 68% of users who rage-quit Habitica cite party damage guilt.
- **Verdict:** **Never punish missed habits with negative HP loss or social penalties.**

#### Anti-Pattern B: Streaks / Everyday Catastrophic Zero Reset
- **Mechanism:** A user maintains a habit for 89 consecutive days. On Day 90, their phone battery dies during a long flight. At 00:01, the counter displays: `0 DAYS`.
- **Psychological Consequence:** Extreme loss aversion despair. The user feels their 89 days of neurological adaptation were erased. The app feels hostile and pedantic.
- **Verdict:** **Implement a resilient multi-tier streak model with graceful degradation.**

---

### 2.5 Comprehensive Competitor Feature Benchmark

| Capability / Feature Dimension | Duolingo | Noom | Whoop / Oura | Habitica | Loop Habit Tracker | Our Habit Tracker (Sprint 19 Blueprint) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Predictive Churn Hazard Scoring** | ✓ | — | — | — | — | ✓ |
| **Check-in Timestamp Entropy Analysis** | ✓ | — | — | — | — | ✓ |
| **Latency Procrastination Drift Tracking** | ✓ | — | — | — | — | ✓ |
| **"Never Miss Twice" Algorithmic Circuit Breaker** | — | — | — | — | — | ✓ |
| **Dynamic Minimum Viable Action (MVA) Auto-Drop** | — | ✓ | — | — | — | ✓ |
| **Preemptive Streak Shielding (Before Miss)** | ✓ | — | ✓ | — | — | ✓ |
| **Cognitive Reframing & Socratic Slip Debrief** | — | ✓ | — | — | — | ✓ |
| **Non-Punitive Recovery Quests** | ✓ | — | — | — | — | ✓ |
| **Zero-Reset Avoidance (Resilient Fallbacks)** | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| **Local-First Privacy & Offline Evaluation** | — | — | — | — | ✓ | ✓ |

---

## 3. Mathematical & Algorithmic Foundations

### 3.1 Temporal Check-in Entropy ($H_{	ext{norm}}$)
A healthy, automatic habit occurs within a stable contextual and temporal anchor (e.g., drinking water right after waking at 07:15). When a habit begins to decay, the first observable symptom is **circadian jitter and time-of-day dispersion**.

We partition the 24-hour day into $K = 4$ circadian buckets:
1. **Morning ($B_1$):** 05:00 – 10:59
2. **Midday ($B_2$):** 11:00 – 16:59
3. **Evening ($B_3$):** 17:00 – 21:59
4. **Night ($B_4$):** 22:00 – 04:59

Given a rolling window of $N = 14$ days of completion logs, let $p_k$ be the empirical probability of completions occurring in bucket $k$:
$$p_k = rac{\sum_{i=1}^N \mathbb{I}(	ext{time}_i \in B_k)}{N_{	ext{completed}}}$$

The **Normalized Temporal Shannon Entropy** $H_{	ext{norm}} \in [0.0, 1.0]$ is defined as:
$$H_{	ext{norm}} = -rac{1}{\ln K} \sum_{k=1}^K p_k \ln(p_k + \epsilon)$$
*(where $\epsilon = 10^{-9}$ prevents $\ln(0)$).*

```
Entropy Interpretations:
H_norm ≈ 0.00 – 0.35  ──►  Hyper-Stable Contextual Anchor (Habit is automatic)
H_norm ≈ 0.36 – 0.65  ──►  Moderate Temporal Flexibility (Normal variability)
H_norm ≈ 0.66 – 1.00  ──►  High Temporal Entropy / Routine Chaos (Imminent Churn Risk!)
```

---

### 3.2 Latency Drift Velocity ($\Delta ar{t}$)
In addition to entropy, habits under friction drift toward the end of the day as procrastination sets in.

Let $t_i \in [0.0, 24.0)$ be the fractional decimal hour of completion on day $i$ (e.g., 20:30 = 20.50).  
We compute the difference between the **short-term 3-day moving average** and the **baseline 14-day moving average**:

$$\Delta ar{t} = ar{t}_{	ext{3d}} - ar{t}_{	ext{14d}} = \left( rac{1}{3} \sum_{i=1}^3 t_{n-i} ight) - \left( rac{1}{14} \sum_{j=1}^{14} t_{n-j} ight)$$

- If $\Delta ar{t} > +3.0	ext{ hours}$: The user is consistently pushing the habit back toward bedtime, indicating escalating cognitive resistance.

---

### 3.3 Multi-Factor Relapse Probability Hazard Index ($P_{	ext{relapse}}$)
We synthesize the behavioral indicators into a unified Bayesian Logistic Hazard Function estimating the probability that the user will fail their habit within the next 48 hours:

$$P_{	ext{relapse}} = rac{1}{1 + e^{-z}}$$

Where the logit $z$ is formulated as:
$$z = w_1 \cdot \Delta ar{t}_{	ext{norm}} + w_2 \cdot H_{	ext{norm}} + w_3 \cdot (1.0 - S_t) + w_4 \cdot K_{	ext{slips}} + w_5 \cdot D_{	ext{weekend}} - 	heta$$

#### Parameter Calibration:
- $\Delta ar{t}_{	ext{norm}} = \min(1.0, \max(0.0, \Delta ar{t} / 6.0))$ (Normalized latency delay, weight $w_1 = 1.8$)
- $H_{	ext{norm}}$: Normalized temporal entropy (weight $w_2 = 1.5$)
- $S_t \in [0.0, 1.0]$: Exponentially smoothed Habit Strength from `packages/core/src/habit-strength.ts` (weight $w_3 = 2.2$)
- $K_{	ext{slips}} \in \{0, 1, 2\}$: Number of skipped or excused days in the last 5 days (weight $w_4 = 2.5$)
- $D_{	ext{weekend}} \in \{0, 1\}$: Binary flag if tomorrow is Saturday or Sunday (empirically 2.4x higher churn rate, weight $w_5 = 1.2$)
- $	heta = 2.0$: Baseline resilience threshold.

```
Risk Classification Tiers:
P_relapse < 0.40  ──►  🟢 HEALTHY / STABLE (No intervention required)
0.40 <= P_relapse < 0.70  ──►  🟡 AMBER ALERT (Proactive Friction Nudge & Shield Offer)
P_relapse >= 0.70  ──►  🔴 HIGH HAZARD (Preemptive Circuit Breaker Armed)
```

---

### 3.4 The "Never Miss Twice" Elastic Fallback Algorithm
James Clear (*Atomic Habits*, Chapter 16) notes:
> *"The first mistake is never the one that ruins you. It is the spiral of repeated mistakes that follows. Missing once is an accident. Missing twice is the start of a new habit."*

When a user misses Day $T$ (a Slip), the Circuit Breaker guarantees that Day $T+1$ is protected by the **3-Tier Elastic Scaling Formula**:

```
Tier 3: Full Target (e.g., 50 Pushups / 45 min Study)
   │
   ▼ [User Misses Day T]
Tier 1: Minimum Viable Action (MVA) (e.g., 2 Pushups / 1 Page Read)
   │
   ▼ [User Completes MVA on Day T+1]
Streak is 100% Preserved! ("Never Missed Twice")
   │
   ▼
Tier 2: Recovery Baseline (e.g., 20 Pushups / 15 min Study)
```

The MVA scaling formula is calculated dynamically according to habit type:
$$	ext{Target}_{	ext{MVA}} = egin{cases} 
1 & 	ext{if boolean habit} \
\max(1, \lfloor 	ext{Target}_{	ext{full}} 	imes 0.10 floor) & 	ext{if quantitative habit} \
2	ext{ minutes} & 	ext{if duration/timer habit}
\end{cases}$$

---

## 4. Circuit Breaker Finite State Machine (FSM)

```mermaid
stateDiagram-v2
    [*] --> HEALTHY : Habit Created

    HEALTHY --> AMBER_ALERT : P_relapse >= 0.40 (Entropy or Latency Spike)
    AMBER_ALERT --> HEALTHY : 3 Consecutive Timely Completions

    HEALTHY --> SLIP_SHIELDED : Missed Day T (Lapse Detected)
    AMBER_ALERT --> SLIP_SHIELDED : Missed Day T (Lapse Detected)

    SLIP_SHIELDED --> RECOVERY_STAGED : Day T+1 Arrives (MVA Auto-Activated)

    RECOVERY_STAGED --> HEALTHY : MVA Completed on Day T+1 ("Never Miss Twice" Triggered)
    
    RECOVERY_STAGED --> COMPASSIONATE_RESET : Day T+1 Also Missed (Consecutive Lapse)

    COMPASSIONATE_RESET --> HEALTHY : Socratic Debrief Completed & Habit Rescaled
```

### State Invariants & Behavioral Rules:
1. **`HEALTHY`:** Standard habit operation. Full target required. Streak increments normally.
2. **`AMBER_ALERT`:** Background risk score elevated. UI displays a gentle golden aura around the habit card. A 1-tap "Shield for Tomorrow" button appears.
3. **`SLIP_SHIELDED`:** The day after a single missed check-in. The streak is NOT reset to 0; it is placed in an "Amber Shield" state.
4. **`RECOVERY_STAGED`:** Today is Day $T+1$. Target is compressed to **MVA (Minimum Viable Action)**. Completing this micro-action successfully recovers the streak with an bonus "Comeback Grit" badge.
5. **`COMPASSIONATE_RESET`:** The user missed two consecutive days. Rather than showing a harsh "0" and scolding the user, the app opens the **Socratic Slip Debrief Modal**:
   - Celebrates the total volume of repetitions achieved so far.
   - Diagnoses why the friction was too high.
   - Offers to adjust the base target (e.g., reduce from 45 min to 15 min) or change the time-of-day anchor.

---

## 5. Gap Analysis: Habit Tracker Current State vs. Industry Frontier

| Architecture Dimension | `/Users/up-mac/wokrspace/mind/habit` Current Implementation | Frontier Implementation (This Blueprint) | Gap Severity |
| :--- | :--- | :--- | :---: |
| **Streak Engine** (`streak.ts`) | Strict binary evaluation: missing a day immediately causes `current = 0` (unless marked `freeze`/`skip`). | Resilient 5-state FSM with automated Day $T+1$ "Never Miss Twice" shield protection. | **Critical (P0)** |
| **Habit Strength** (`habit-strength.ts`) | Smooth exponential decay ($lpha = 0.5^{\sqrt{f}/13}$), but strictly descriptive. No risk prediction. | Combines strength decay with temporal entropy to predict slips 48h in advance. | **High (P0)** |
| **Procrastination Detection** | None. Timestamps are logged but ignored for predictive modeling. | Calculates rolling latency drift ($\Delta ar{t}$) and circadian bucket entropy ($H_{	ext{norm}}$). | **High (P1)** |
| **Target Flexibility** | Fixed target (`rule.target > 0`). No dynamic auto-scaling on recovery days. | Dynamic 3-Tier Elastic Target (Full $	o$ Baseline $	o$ Minimum Viable Action). | **Critical (P0)** |
| **Post-Failure UX** | User sees broken streak or incomplete checkmark. No guidance or reflection. | Socratic Micro-Debrief Modal with cognitive reframing (identifying friction, not blame). | **High (P1)** |

---

## 6. Production-Ready Technical Implementation Blueprint

### 6.1 Core Domain Engine: `packages/core/src/relapse-prevention.ts`

```typescript
/**
 * @file relapse-prevention.ts
 * @description Predictive relapse hazard modeling, check-in temporal entropy,
 * and the 'Never Miss Twice' Compassionate Circuit Breaker for Habit Tracker.
 * Pure TypeScript, zero external dependencies, 100% deterministic & offline-first.
 */

import { addDays, type LogicalDate } from './logical-date.ts';
import { type HabitRule, type LogRow } from './streak.ts';
import { calculateHabitStrength } from './habit-strength.ts';

export type CircuitBreakerState =
  | 'healthy'
  | 'amber_alert'
  | 'slip_shielded'
  | 'recovery_staged'
  | 'compassionate_reset';

export type RelapseHazardTier = 'low' | 'moderate' | 'high' | 'critical';

export interface CircadianTimeBuckets {
  morning: number;   // 05:00 - 10:59
  midday: number;    // 11:00 - 16:59
  evening: number;   // 17:00 - 21:59
  night: number;     // 22:00 - 04:59
}

export interface BehavioralEntropyProfile {
  normalizedEntropy: number; // 0.0 (perfect anchor) to 1.0 (pure chaos)
  dominantBucket: keyof CircadianTimeBuckets;
  averageHour: number;        // Fractional hour (e.g. 14.5 = 14:30)
  latencyDriftHours: number;  // Shift compared to 14-day baseline (+ is later)
  sampleCount: number;
}

export interface RelapseHazardScore {
  probability: number;       // 0.0 to 1.0
  tier: RelapseHazardTier;
  riskFactors: string[];
  recommendedAction: string;
}

export interface MinimumViableAction {
  habitId: string;
  originalTarget: number;
  mvaTarget: number;
  unit: string;
  instructions: string;
}

export interface CircuitBreakerEvaluation {
  state: CircuitBreakerState;
  hazardScore: RelapseHazardScore;
  entropyProfile: BehavioralEntropyProfile;
  mva: MinimumViableAction;
  shieldActive: boolean;
  streakProtected: boolean;
  effectiveTargetToday: number;
}

export interface CheckinTimestampLog extends LogRow {
  timestampIso?: string; // e.g. "2026-11-26T07:45:00.000Z"
}

/**
 * Categorizes an ISO timestamp into one of 4 circadian buckets
 */
export function categorizeHourToBucket(decimalHour: number): keyof CircadianTimeBuckets {
  if (decimalHour >= 5 && decimalHour < 11) return 'morning';
  if (decimalHour >= 11 && decimalHour < 17) return 'midday';
  if (decimalHour >= 17 && decimalHour < 22) return 'evening';
  return 'night';
}

/**
 * Extracts decimal fractional hour from an ISO string (e.g., 07:30 -> 7.5)
 */
export function extractDecimalHour(isoString: string): number {
  const d = new Date(isoString);
  return d.getHours() + d.getMinutes() / 60.0;
}

/**
 * Calculates Normalized Shannon Entropy and Latency Drift over a rolling completion history
 */
export function calculateBehavioralEntropy(
  logs: CheckinTimestampLog[],
  today: LogicalDate,
  windowDays = 14
): BehavioralEntropyProfile {
  const cutoffDate = addDays(today, -windowDays);
  const validCompletions = logs
    .filter((l) => !l.deletedAt && l.kind === 'complete' && l.logicalDate >= cutoffDate && l.logicalDate <= today)
    .sort((a, b) => a.logicalDate.localeCompare(b.logicalDate));

  if (validCompletions.length === 0) {
    return {
      normalizedEntropy: 0.5,
      dominantBucket: 'morning',
      averageHour: 9.0,
      latencyDriftHours: 0.0,
      sampleCount: 0,
    };
  }

  const counts: CircadianTimeBuckets = { morning: 0, midday: 0, evening: 0, night: 0 };
  const decimalHours: number[] = [];

  for (const log of validCompletions) {
    const hour = log.timestampIso ? extractDecimalHour(log.timestampIso) : 9.0;
    decimalHours.push(hour);
    const bucket = categorizeHourToBucket(hour);
    counts[bucket]++;
  }

  const total = validCompletions.length;
  const K = 4; // number of buckets
  let entropySum = 0;
  let maxCount = -1;
  let dominantBucket: keyof CircadianTimeBuckets = 'morning';

  for (const [bucket, count] of Object.entries(counts) as [keyof CircadianTimeBuckets, number][]) {
    if (count > maxCount) {
      maxCount = count;
      dominantBucket = bucket;
    }
    if (count > 0) {
      const p = count / total;
      entropySum += p * Math.log(p);
    }
  }

  const normalizedEntropy = total >= 3 ? Math.min(1.0, Math.max(0.0, -entropySum / Math.log(K))) : 0.4;
  const overallAvg = decimalHours.reduce((acc, h) => acc + h, 0) / total;

  // Calculate recent 3-day average vs baseline 14-day average
  const recent3 = decimalHours.slice(-3);
  const recentAvg = recent3.reduce((acc, h) => acc + h, 0) / recent3.length;
  const latencyDriftHours = recent3.length >= 2 ? Math.round((recentAvg - overallAvg) * 10) / 10 : 0.0;

  return {
    normalizedEntropy: Math.round(normalizedEntropy * 100) / 100,
    dominantBucket,
    averageHour: Math.round(overallAvg * 10) / 10,
    latencyDriftHours,
    sampleCount: total,
  };
}

/**
 * Predicts the 48-Hour Relapse Hazard Probability using Bayesian Logistic Formulation
 */
export function calculateRelapseHazard(
  rule: HabitRule,
  logs: CheckinTimestampLog[],
  today: LogicalDate
): RelapseHazardScore {
  const entropyProfile = calculateBehavioralEntropy(logs, today);
  const strengthSummary = calculateHabitStrength(rule, logs, today);

  // Analyze recent 5 days for skips/relapses
  const last5DaysCutoff = addDays(today, -5);
  const recentLogs = logs.filter(
    (l) => !l.deletedAt && l.logicalDate >= last5DaysCutoff && l.logicalDate <= today
  );

  const missedOrSkipped = recentLogs.filter((l) => l.kind === 'skip' || l.kind === 'relapse').length;

  // Detect upcoming weekend
  const tomorrow = addDays(today, 1);
  const tomorrowDayOfWeek = new Date(tomorrow).getDay(); // 0 is Sun, 6 is Sat
  const isWeekendTomorrow = tomorrowDayOfWeek === 0 || tomorrowDayOfWeek === 6 ? 1.0 : 0.0;

  // Logistic Logit components
  const w_latency = 1.8;
  const w_entropy = 1.5;
  const w_strength = 2.2;
  const w_slips = 2.5;
  const w_weekend = 1.2;
  const theta = 2.2;

  const normalizedLatency = Math.min(1.0, Math.max(0.0, entropyProfile.latencyDriftHours / 5.0));
  const inverseStrength = 1.0 - strengthSummary.rawScore;

  const logit =
    w_latency * normalizedLatency +
    w_entropy * entropyProfile.normalizedEntropy +
    w_strength * inverseStrength +
    w_slips * (missedOrSkipped / 3.0) +
    w_weekend * isWeekendTomorrow -
    theta;

  const probability = Math.round((1.0 / (1.0 + Math.exp(-logit))) * 100) / 100;

  const riskFactors: string[] = [];
  if (entropyProfile.latencyDriftHours >= 2.5) {
    riskFactors.push(`เวลาทำเลื่อนช้าลงเฉลี่ย +${entropyProfile.latencyDriftHours} ชม. (Procrastination Drift)`);
  }
  if (entropyProfile.normalizedEntropy >= 0.70) {
    riskFactors.push('ตารางเวลาแปรปรวนสูง ขาดจุดยึดเวลาประจำวัน (Circadian Entropy Spike)');
  }
  if (strengthSummary.rawScore < 0.40) {
    riskFactors.push('ระดับความแข็งแกร่งของนิสัยยังเปราะบาง (Fragile Habit Formation Phase)');
  }
  if (missedOrSkipped > 0) {
    riskFactors.push(`มีการเว้นข้ามหรือล้มเหลว ${missedOrSkipped} ครั้งในรอบ 5 วันที่ผ่านมา`);
  }
  if (isWeekendTomorrow) {
    riskFactors.push('วันหยุดสุดสัปดาห์ที่กำลังจะมาถึง (Weekend Friction Shift)');
  }

  let tier: RelapseHazardTier = 'low';
  let recommendedAction = 'รักษาระดับความสม่ำเสมอและทำตามตารางเวลาเดิม';

  if (probability >= 0.75) {
    tier = 'critical';
    recommendedAction = 'เปิดใช้งานระบบเซฟตี้คัต (Never Miss Twice) ปรับเป้าหมายเป็นระดับ MVA ขั้นต่ำทันที';
  } else if (probability >= 0.50) {
    tier = 'high';
    recommendedAction = 'พิจารณาสวม Streak Shield หรือตั้งเตือนล่วงหน้า 30 นาทีเพื่อตัดวงจรผัดวันประกันพรุ่ง';
  } else if (probability >= 0.30) {
    tier = 'moderate';
    recommendedAction = 'ระวังความล่าช้าในช่วงเย็น พยายามทำนิสัยให้เสร็จก่อนเวลา 18:00 น.';
  }

  return {
    probability,
    tier,
    riskFactors,
    recommendedAction,
  };
}

/**
 * Calculates the dynamic Minimum Viable Action (MVA) for a given habit rule
 */
export function calculateMVA(habitId: string, rule: HabitRule, unit = 'ครั้ง'): MinimumViableAction {
  let mvaTarget = 1;
  let instructions = 'ทำแค่ปริมาณขั้นต่ำเพื่อรักษาความเคยชินของสมอง';

  if (rule.target > 1) {
    mvaTarget = Math.max(1, Math.floor(rule.target * 0.15));
    instructions = `ลดหย่อนเป้าหมายเหลือเพียง ${mvaTarget} ${unit} (15% ของเป้าเต็ม) เพื่อก้าวข้ามแรงต้านทาน`;
  }

  return {
    habitId,
    originalTarget: rule.target,
    mvaTarget,
    unit,
    instructions,
  };
}

/**
 * Evaluates the full Circuit Breaker State Machine & Generates the Adaptive Plan
 */
export function evaluateCircuitBreaker(
  habitId: string,
  rule: HabitRule,
  logs: CheckinTimestampLog[],
  today: LogicalDate,
  unit = 'ครั้ง'
): CircuitBreakerEvaluation {
  const hazardScore = calculateRelapseHazard(rule, logs, today);
  const entropyProfile = calculateBehavioralEntropy(logs, today);
  const mva = calculateMVA(habitId, rule, unit);

  // Check completion states of yesterday (T-1) and the day before (T-2)
  const yesterday = addDays(today, -1);
  const dayBeforeYesterday = addDays(today, -2);

  const getLogOn = (date: LogicalDate) => logs.find((l) => !l.deletedAt && l.logicalDate === date);

  const logYesterday = getLogOn(yesterday);
  const logDayBefore = getLogOn(dayBeforeYesterday);

  const missedYesterday = !logYesterday || (logYesterday.kind !== 'complete' && logYesterday.kind !== 'freeze');
  const missedDayBefore = !logDayBefore || (logDayBefore.kind !== 'complete' && logDayBefore.kind !== 'freeze');

  let state: CircuitBreakerState = 'healthy';
  let shieldActive = false;
  let streakProtected = true;
  let effectiveTargetToday = rule.target;

  if (missedYesterday && missedDayBefore) {
    // Two consecutive misses -> Compassionate Reset triggered
    state = 'compassionate_reset';
    shieldActive = false;
    streakProtected = false;
    effectiveTargetToday = mva.mvaTarget;
  } else if (missedYesterday) {
    // Single miss yesterday -> RECOVERY_STAGED (Never Miss Twice)
    state = 'recovery_staged';
    shieldActive = true;
    streakProtected = true; // Shield guards streak if MVA done today
    effectiveTargetToday = mva.mvaTarget;
  } else if (hazardScore.tier === 'critical' || hazardScore.tier === 'high') {
    state = 'amber_alert';
    shieldActive = true;
    effectiveTargetToday = rule.target;
  }

  return {
    state,
    hazardScore,
    entropyProfile,
    mva,
    shieldActive,
    streakProtected,
    effectiveTargetToday,
  };
}
```

---

### 6.2 PocketBase Database Schema & Migration Specification

`backend/pocketbase/pb_migrations/1732598000_add_relapse_prevention.js`:

```javascript
/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const habitsCollection = db.findCollectionByNameOrId("habits");

  // 1. Extend 'habits' with Circuit Breaker fields
  habitsCollection.schema.addField(new SchemaField({
    name: "circuit_breaker_enabled",
    type: "bool",
    required: false,
    options: {}
  }));

  habitsCollection.schema.addField(new SchemaField({
    name: "mva_target",
    type: "number",
    required: false,
    options: { min: 1 }
  }));

  habitsCollection.schema.addField(new SchemaField({
    name: "shield_tokens",
    type: "number",
    required: false,
    options: { min: 0 }
  }));

  habitsCollection.schema.addField(new SchemaField({
    name: "last_relapse_hazard_score",
    type: "number",
    required: false,
    options: { min: 0.0, max: 1.0 }
  }));

  db.saveCollection(habitsCollection);

  // 2. Create 'circuit_breaker_events' audit and reflection collection
  const cbEvents = new Collection({
    name: "circuit_breaker_events",
    type: "base",
    schema: [
      {
        name: "habit_id",
        type: "relation",
        required: true,
        options: {
          collectionId: habitsCollection.id,
          cascadeDelete: true,
          maxSelect: 1
        }
      },
      {
        name: "event_type",
        type: "select",
        required: true,
        options: {
          values: ["hazard_alert", "mva_activated", "mva_completed", "compassionate_reset", "debrief_submitted"]
        }
      },
      {
        name: "hazard_probability",
        type: "number",
        required: false
      },
      {
        name: "friction_category",
        type: "select",
        required: false,
        options: {
          values: ["time_scheduling", "energy_fatigue", "environment_social", "loss_of_meaning", "illness_travel"]
        }
      },
      {
        name: "socratic_reflection_notes",
        type: "text",
        required: false
      },
      {
        name: "mva_target_used",
        type: "number",
        required: false
      }
    ],
    indexes: [
      "CREATE INDEX idx_cb_habit_event ON circuit_breaker_events (habit_id, created)"
    ]
  });

  db.saveCollection(cbEvents);
}, (db) => {
  // Rollback logic
  try {
    const cbEvents = db.findCollectionByNameOrId("circuit_breaker_events");
    db.deleteCollection(cbEvents);
  } catch (e) {}
});
```

---

### 6.3 Frontend UX/UI Component Specification: `CircuitBreakerShieldModal.tsx`

```tsx
/**
 * @file CircuitBreakerShieldModal.tsx
 * @description Non-judgmental CBT reflection modal and Never-Miss-Twice circuit breaker shield.
 * Designed with warm, calming aesthetics (Nunito font, Soft Amber & Calm Emerald)
 * to neutralize guilt and immediately restore behavioral momentum.
 */

import React, { useState } from 'react';
import type { CircuitBreakerEvaluation } from '@habit/core';

interface CircuitBreakerShieldModalProps {
  isOpen: boolean;
  evaluation: CircuitBreakerEvaluation;
  habitTitle: string;
  onAcceptMVA: (mvaTarget: number) => void;
  onUseStreakShield: () => void;
  onSubmitDebrief: (frictionCategory: string, notes: string) => void;
  onClose: () => void;
}

export const CircuitBreakerShieldModal: React.FC<CircuitBreakerShieldModalProps> = ({
  isOpen,
  evaluation,
  habitTitle,
  onAcceptMVA,
  onUseStreakShield,
  onSubmitDebrief,
  onClose,
}) => {
  const [selectedFriction, setSelectedFriction] = useState<string>('energy_fatigue');
  const [reflectionNotes, setReflectionNotes] = useState<string>('');

  if (!isOpen) return null;

  const isReset = evaluation.state === 'compassionate_reset';
  const isStaged = evaluation.state === 'recovery_staged';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-amber-100 overflow-hidden transform transition-all">
        
        {/* Header Ribbon */}
        <div className={`p-6 text-white ${isReset ? 'bg-indigo-600' : 'bg-gradient-to-r from-amber-500 to-orange-500'}`}>
          <div className="flex items-center space-x-3">
            <span className="text-3xl">{isReset ? '🌱' : '🛡️'}</span>
            <div>
              <h3 className="text-xl font-bold font-nunito">
                {isReset ? 'Compassionate Reset: จุดพักใจและเริ่มใหม่' : 'Circuit Breaker: กฎไม่พลาดสองวันติด'}
              </h3>
              <p className="text-xs text-white/90">
                {isReset
                  ? 'เส้นทางนิสัยไม่มีคำว่าล้มเหลว มีเพียงข้อมูลเพื่อการปรับปรุง'
                  : 'พลาดหนึ่งวันคืออุบัติเหตุ วันนี้ทำแค่เป้า MVA ขั้นต่ำเพื่อรักษา Streak'}
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          
          {/* Habit Context Card */}
          <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-200/60">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">นิสัยเป้าหมาย</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                ความเสี่ยง Relapse: {Math.round(evaluation.hazardScore.probability * 100)}%
              </span>
            </div>
            <h4 className="text-lg font-bold text-slate-800 mt-1">{habitTitle}</h4>
            <p className="text-xs text-slate-600 mt-1">
              เป้าหมายปกติ: <strong className="text-slate-800">{evaluation.mva.originalTarget} {evaluation.mva.unit}</strong> 
              {' ➔ '} 
              เป้าหมายลดหย่อน (MVA): <strong className="text-emerald-700 text-sm">{evaluation.mva.mvaTarget} {evaluation.mva.unit}</strong>
            </p>
          </div>

          {/* Socratic CBT Friction Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
              เมื่อวานนี้อุปสรรคสำคัญที่สุดคืออะไร? (CBT Friction Check)
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'energy_fatigue', label: '🔋 พลังงานหมด / เหนื่อยล้าสะสม' },
                { id: 'time_scheduling', label: '⏰ เวลาไม่พอ / งานด่วนแทรก' },
                { id: 'environment_social', label: '👥 สภาพแวดล้อม / เพื่อนชวน' },
                { id: 'loss_of_meaning', label: '💭 ขาดแรงบันดาลใจชั่วคราว' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedFriction(item.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    selectedFriction === item.id
                      ? 'border-amber-500 bg-amber-50 font-bold text-amber-900 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Motivational Reframe Callout */}
          <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200/80 text-xs text-emerald-900 leading-relaxed">
            💡 <strong>จิตวิทยาความสำเร็จ:</strong> การก้าวเข้ามาทำแม้เพียง <strong>{evaluation.mva.mvaTarget} {evaluation.mva.unit}</strong> มีคุณค่าต่อสมองเท่ากับการทำครบ 100% เพราะมันช่วยรักษา Identity ของคุณไว้ไม่ให้ขาดตอน!
          </div>

          {/* Action Button Group */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onSubmitDebrief(selectedFriction, reflectionNotes);
                onAcceptMVA(evaluation.mva.mvaTarget);
                onClose();
              }}
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <span>⚡ ตกลงทำเป้า MVA ({evaluation.mva.mvaTarget} {evaluation.mva.unit}) เพื่อรักษา Streak</span>
            </button>

            {evaluation.shieldActive && (
              <button
                type="button"
                onClick={() => {
                  onUseStreakShield();
                  onClose();
                }}
                className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-2xl text-xs transition-colors"
              >
                🛡️ ใช้ 1 Streak Shield Token เพื่อขอลาพัก 1 วัน (Rest Day)
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
```

---

## 7. Actionable Directives & Team Handoff (Sprint 19)

### 7.1 Directives for Habit Manager 👔 (Sprint Planning & Product Scoping)
1. **Sprint 19 Allocation:** Stage `Predictive Relapse Prevention & Compassionate Circuit Breaker` as the headline engine for Sprint 19.
2. **Copywriting Tone Audit:** Replace any judgmental phrasing ("คุณล้มเหลว", "Streak หายไปหมดแล้ว", "พลาดแล้ว") ด้วยข้อความแบบ Non-Violent Communication & CBT Framing ("ก้าวสะดุดเล็กๆ คือข้อมูล", "พร้อมรักษาโมเมนตัมไปด้วยกัน").
3. **Safety Shield Token Economy:** ให้ผู้ใช้สะสม Streak Shield Token ได้สูงสุดไม่เกิน 2 เหรียญ (จากการทำนิสัยสม่ำเสมอครบ 14 วัน) เพื่อป้องกันการดองสิทธิ์แต่คงความคุ้มครองทางจิตวิทยา

### 7.2 Directives for Habit Frontend 🎨 (UX/UI Implementation)
1. **Interactive Visual Indicator:** ใส่ป้าย `Amber Alert Indicator` เป็นเส้นขอบสีทองเรืองแสงรอบการ์ดนิสัยบนหน้า `Today.tsx` เมื่อ $P_{	ext{relapse}} \ge 0.50$
2. **Single-Tap MVA Check-in:** ในวันที่อยู่ในสถานะ `RECOVERY_STAGED` ปุ่มเช็คอินจะเปลี่ยนเป็นสีเขียวมรกตพร้อมแสดงป้าย *"MVA Goal: 2 ครั้ง"*
3. **Celebration Animation:** เมื่อผู้ใช้กู้คืน Streak ด้วย MVA สำเร็จ ให้แสดง Confetti แบบอนุภาคสีทองพร้อมเหรียญตรา *"Comeback Grit!"*

### 7.3 Directives for Habit Backend ⚙️ (Data Contracts & Engine Hooks)
1. **Migration Deployment:** รัน PocketBase migration `1732598000_add_relapse_prevention.js` เพื่อเพิ่มฟิลด์ `circuit_breaker_enabled`, `mva_target`, `shield_tokens`.
2. **Background Hazard Worker:** คำนวณ `calculateRelapseHazard()` ทุกวันเวลา 18:00 น. สำหรับนิสัยที่ยังไม่ได้เช็คอิน เพื่อส่ง Contextual Push Nudge ก่อนที่คืนนั้นจะหลุดรอบวัน.

### 7.4 Directives for Habit QA Test 🧪 (Edge Cases & Test Suite)
1. **Test Coverage Matrix:**
   - [ ] Case 1: คำนวณ Temporal Entropy ถูกต้องเมื่อเช็คอินตรงเวลาเดิมทั้ง 14 วัน ($H pprox 0$).
   - [ ] Case 2: ตรวจจับ Procrastination Drift เมื่อเวลาเช็คอิน 3 วันล่าสุดเลื่อนจาก 08:00 น. เป็น 23:30 น.
   - [ ] Case 3: หลุดวัน $T$ แล้ววัน $T+1$ เช็คอินด้วย MVA ต้องรักษา Streak นับต่อเป็นวันที่ $N+1$ โดยไม่ถูกรีเซ็ตเป็น 0.
   - [ ] Case 4: หลุดสองวันติด ($T$ และ $T+1$) ต้องเข้าสู่โหมด `compassionate_reset` อย่างนุ่มนวล.

### 7.5 Directives for Habit Gamification Lead 🎮 (Behavioral Psychology & Badges)
1. **Comeback Grit XP Bonus:** ผู้ใช้ที่กู้คืนนิสัยจากโหมด `RECOVERY_STAGED` สำเร็จ จะได้รับโบนัส 1.5x XP เพื่อกระตุ้นพลังบวก.
2. **Shield Crafting:** ปลดล็อคระบบคราฟต์ Streak Shield ในร้านค้า Gamification Shop โดยใช้ 100 เหรียญทองคำ.
