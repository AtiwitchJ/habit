# 🕵️‍♂️ Competitor Reverse Engineering & Feature Benchmark
## Epic: Adaptive Progressive Overload, Dynamic Difficulty Adjustment (DDA) & Habit Periodization Engine (The "Flow State Habit Calibrator")
### Reverse-Engineering Mihaly Csikszentmihalyi's Flow Channel, Yerkes-Dodson Law, TrainerRoad Adaptive Training (AT), Duolingo's BirdBrain Item Response Theory (IRT), and Eradicating the "Static Target Trap" in Loop, Habitica & Streaks

> **Document Type:** Reverse Engineering, Behavioral Science Analysis & Architectural Blueprint  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Sprint Target:** Sprint 22  
> **Lead Author:** Habit Competitor RE 🕵️‍♂️ (Competitor Analysis & Reverse Engineering Specialist)  
> **Cross-Functional Stakeholders:** Habit Manager 👔 (Sprint Prioritization), Habit Frontend / UXUI 🎨 (Component Implementation), Habit Backend ⚙️ (Data Schema & Migrations), Habit QA Test 🧪 (Edge Cases & Invariants), Habit Platform Lead 📋 (Architecture & SDK)  
> **Date:** November 26, 2026  
> **Status:** Sprint Backlog Approved & Architectural Contract Defined  

---

## 1. Executive Summary & Problem Space

### 1.1 The "Static Target Trap" in Traditional Habit Trackers
In existing habit tracking software (such as **Loop Habit Tracker (uHabits), Habitica, Streaks, TickTick, Everyday.app, and Fabulous**), habits are modeled as **immutable, static target constants**:
* *"Drink 2,000 ml of water every day"*
* *"Meditate for 15 minutes"*
* *"Read 30 pages"*
* *"Do 50 pushups"*
* *"Walk 10,000 steps"*

While setting a clear quantitative benchmark is helpful on Day 1, behavioral psychology and athletic physiology reveal that **rigid static targets guarantee behavioral failure** through two distinct structural traps:

```
                            THE FLOW CHANNEL IN HABIT FORMATION
         ▲
         │       / / / / / / / / / / / / / / / / / / / / / / / / /
HABIT    │      / / / / / /  ANXIETY & BURNOUT ZONE  / / / / / / /
DEMAND   │     / / / / / /  (Demand >> Capability)  / / / / / / /
(β)      │    / / / / / /  [All-or-Nothing Avoidance & Guilt]  / /
         │   /---------------------------------------------------
         │  /                                                   /
         │ /   ★ FLOW SWEET SPOT (Optimal Zone of Engagement)  /
         │/    Target dynamically calibrates to Latent Ability/
         /---------------------------------------------------/
        / / / / / / / / / / / / / / / / / / / / / / / / / / /
       / / / / / /   BOREDOM & ATROPHY ZONE    / / / / / / /
      / / / / / /   (Demand << Capability)    / / / / / / /
     / / / / / /   [Automaticity Decay & Monotony] / / / /
  0  └─────────────────────────────────────────────────────────►
     0                                                         10
               USER LATENT CAPABILITY & ENERGY STATE (θ)
```

#### Trap A: The Automaticity Plateau & Boredom Decay (Demand $\ll$ Capability)
As documented by Dr. Phillippa Lally (2010), once a habit's automaticity plateaus, performing the exact same fixed volume delivers diminishing dopamine and neurological stimulation. What was once a triumph becomes a tedious, rote chore. Without structured progressive overload, the user experiences **Hedonic Habituation**: they lose psychological engagement, feel no sense of mastery or progression, and eventually abandon the app out of apathy.

#### Trap B: The Cognitive Overload & Burnout Collapse (Demand $\gg$ Capability)
Human cognitive bandwidth, emotional resilience, and physical energy are non-linear. They fluctuate based on life stressors, circadian sleep debt, acute illness, travel, and workload.
* When a user encounters a high-stress week, a static goal of "50 pushups" or "1 hour of deep study" suddenly transforms into a psychological mountain.
* Facing this daunting barrier, the user experiences acute friction, procrastinates, misses the habit, and falls victim to **The What-the-Hell Effect (Cochran & Tesser, 1996)**.
* Because the app offers no dynamic scaling, the user perceives themselves as having "failed," spiraling into demoralization and churn.

---

### 1.2 The Missing Science: Periodization & Deloading
In elite sports science (pioneered by Tudor Bompa and Vladimir Zatsiorsky), no athlete trains at 100% volume and maximum intensity 365 days a year without structured **Periodization (Macrocycles, Mesocycles, and Microcycles)** and **Deload Phases**. 
* Continuous linear strain without recovery induces **Overtraining Syndrome (OTS)**, physiological breakdown, and nervous system exhaustion.
* In habit trackers, expecting a user to maintain peak performance every single day without deliberate rest weeks creates behavioral exhaustion.
* Competitors completely lack the concept of a **Deload Week (Consolidation Sabbath)**: a planned, guilt-free reduction in habit demand (e.g., 60-70% of peak target) designed specifically to solidify neural pathways, restore cognitive reserves, and prepare the mind for the next cycle of progression.

---

## 2. In-Depth Reverse Engineering of Competitor Architectures

### 2.1 Loop Habit Tracker (uHabits)
**Mechanism Analysis:**
* Loop models quantitative habits via a `NumericalHabit` entity with a static `target_value` (`Double`) and `unit` (`String`).
* The completion fraction is evaluated linearly: $V_t = \min\left(\frac{\text{sum}}{\text{target}}, 1.0\right)$.
* **The Fatal Flaw:** If a user edits their target (e.g., increasing reading from 20 minutes to 30 minutes), Loop updates the column globally in the SQLite database without temporal versioning. Consequently, past logs that met the previous 20-minute target are retroactively re-evaluated against 30 minutes, causing historical completion percentages and streak strengths to retroactively drop! Loop has zero awareness of adaptive progression, difficulty curves, or periodization.

---

### 2.2 Habitica
**Mechanism Analysis:**
* Habitica assigns difficulty tiers to habits: `Trivial` (multiplier $0.1$), `Easy` ($1.0$), `Medium` ($1.5$), and `Hard` ($2.0$).
* These difficulty multipliers determine the XP, Gold, and damage dealt to the user or World Bosses.
* **The Fatal Flaw:** Difficulty is manually selected by the user upon habit creation and remains permanently static. As a player levels from Level 1 to Level 100, a "Hard" task that was challenging on Day 1 becomes second nature, yet continues to reward outsized XP. Conversely, the game never adjusts difficulty downward during crises. The entire leveling curve suffers from hyperinflation and static chore fatigue.

---

### 2.3 Streaks & TickTick
**Mechanism Analysis:**
* Streaks allows tasks with numeric targets (e.g., 10,000 steps, 30 minutes timer).
* While Streaks integrates with Apple Health to automatically fulfill step or workout counts, the target is completely static.
* **The Fatal Flaw:** Streaks enforces a rigid "Don't Break the Chain" philosophy. If you are bedridden with a 39°C fever, Streaks demands your 10,000 steps or breaks your streak. The only workaround is to manually pause the habit, which feels like an administrative burden. There is no automated deload or dynamic capacity throttling.

---

### 2.4 TrainerRoad (Adaptive Training - AT) — The Benchmark in Athletic DDA
**Mechanism Analysis:**
TrainerRoad revolutionized endurance cycling through **Adaptive Training (AT)**:
1. **Progression Levels ($1.0 - 10.0$):** Every workout and training zone (Sweet Spot, Threshold, VO2 Max) is mapped to a continuous progression score.
2. **Post-Workout 1-Tap RPE Survey:** Immediately upon completing a workout, the athlete is prompted with a 5-point subjective exertion survey:
   - `1: Easy`
   - `2: Moderate`
   - `3: Hard`
   - `4: Very Hard`
   - `5: All Out`
3. **Dynamic Closed-Loop Adaptation:**
   - If an athlete rates a Level 4.5 workout as `Easy` or `Moderate`, the AT engine detects that their latent fitness exceeds current prescription. Future workouts in that training zone are immediately adapted upward (e.g., stepping up to Level 5.2).
   - If an athlete fails a workout or rates it `All Out` with high struggle, the engine automatically issues an adaptation proposal, dialing down upcoming sessions to prevent overtraining.
   - Every 4th week is automatically prescribed as a **Recovery / Deload Week**, dropping intensity and volume by 40% while preserving training cadence.

---

### 2.5 Duolingo (BirdBrain Item Response Theory - IRT) — The Benchmark in Cognitive DDA
**Mechanism Analysis:**
Duolingo utilizes an internal machine learning service named **BirdBrain** to calibrate exercise difficulty:
1. **Latent Trait Modeling:** The learner's proficiency is modeled as a latent variable $\theta \in \mathbb{R}$, and each exercise's difficulty is modeled as $\beta \in \mathbb{R}$.
2. **2-Parameter Logistic (2PL) Probability Function:**
   $$P(\text{Correct} \mid \theta, \beta, a) = \frac{1}{1 + \exp\left(-a(\theta - \beta)\right)}$$
   where $a$ is the discrimination parameter.
3. **The 85% Sweet Spot (Wilson et al., 2019):** BirdBrain dynamically queues exercises where the expected success probability $P \approx 0.80 - 0.85$. Cognitive science proves that an 85% success rate represents the optimal frontier of learning (The Eighty-Five Percent Rule for Optimal Learning): high enough to build self-efficacy and prevent frustration, yet difficult enough to stimulate neuroplasticity.

---

## 3. Mathematical Foundations & Closed-Loop Control Algorithms

Our **Adaptive Progressive Overload & Periodization Engine** synthesizes the best aspects of TrainerRoad's Progression Levels, Duolingo's IRT calibration, and sports science periodization into a unified, local-first mathematical framework.

```
                  CLOSED-LOOP ADAPTIVE PROGRESSION ARCHITECTURE
   ┌────────────────────────────────────────────────────────────────────────┐
   │                                                                        │
   ▼                                                                        │
┌─────────────────────────┐     ┌────────────────────────┐                  │
│   Active Habit Demand   │────►│  User Check-In Action  │                  │
│     (Target β_t)        │     │ (Value V_t / Ratio R)  │                  │
└─────────────────────────┘     └───────────┬────────────┘                  │
             ▲                              │                               │
             │                              ▼                               │
             │                  ┌────────────────────────┐                  │
             │                  │ 1-Tap Flow State Check │                  │
             │                  │ (r_t: Bored/Flow/Hard) │                  │
             │                  └───────────┬────────────┘                  │
             │                              │                               │
             │                              ▼                               │
┌─────────────────────────┐     ┌────────────────────────┐                  │
│ Periodization Governor  │◄────│ Latent Ability Engine  │                  │
│  (3:1 Mesocycle Wave)   │     │ (θ_t Bayesian Update)  │                  │
└─────────────────────────┘     └────────────────────────┘                  │
             ▲                                                              │
             │                                                              │
             └──────────────────────────────────────────────────────────────┘
```

### 3.1 Mathematical Definitions
Let a quantitative or scalable habit $h$ on logical date $t$ have:
* Base Anchor Target: $T_{\text{base}} \in \mathbb{R}^+$ (The initial baseline established at creation)
* Current Active Target: $T_t \in \mathbb{R}^+$
* Target Floor (Minimum Viable Action / MVA): $T_{\min} \in \mathbb{R}^+$
* Target Ceiling (Safety Cap): $T_{\max} \in \mathbb{R}^+$
* Step Quantum (Atomic increment): $\Delta_q \in \mathbb{R}^+$ (e.g., $5$ mins, $250$ ml, $2$ reps)
* User Latent Capability: $\theta_t \in [0.0, 10.0]$
* Habit Difficulty Demand: $\beta_t \in [0.0, 10.0]$

---

### 3.2 Subjective Exertion Rating (Flow Check)
Upon check-in, the user has the option to provide an instantaneous, 1-tap micro-reaction:
$$r_t \in \{1, 2, 3\}$$
* $r_t = 1$ (**Bored / Effortless**): RPE $\le 2/10$. Habit felt completely trivial or under-stimulating.
* $r_t = 2$ (**Flow / Optimal**): RPE $4-6/10$. Perfect balance of engagement and demand.
* $r_t = 3$ (**Overwhelmed / Exhausting**): RPE $\ge 8/10$. Severe struggle, near failure, or high emotional friction.

If the user skips the 1-tap rating, $r_t$ defaults to neutral ($2$).

---

### 3.3 Latent Capability ($\theta$) Bayesian Update
We update the estimated latent ability $\theta_{t+1}$ using a closed-loop learning rule:
$$\theta_{t+1} = \text{clamp}_{0}^{10}\left( \theta_t + \eta \cdot \left( \frac{V_t}{T_t} - P(\text{Success} \mid \theta_t, \beta_t) \right) + \kappa \cdot (2 - r_t) \right)$$
where:
* $\frac{V_t}{T_t}$ is the empirical completion ratio (clamped to $[0.0, 1.2]$).
* $P(\text{Success} \mid \theta_t, \beta_t) = \frac{1}{1 + \exp\left(-0.8 \cdot (\theta_t - \beta_t)\right)}$ is the logistic completion expectation.
* $\eta = 0.15$ is the empirical performance learning rate.
* $\kappa = 0.20$ is the subjective exertion feedback weight.
* Notice that if $r_t = 1$ (Bored), $(2 - 1) = +1$, boosting $\theta_{t+1}$. If $r_t = 3$ (Overwhelmed), $(2 - 3) = -1$, softening $\theta_{t+1}$.

---

### 3.4 Progression Mode Algorithms

#### Mode 1: Linear Progressive Overload with Micro-Steps
Suitable for strength building, reading endurance, meditation duration, and hydration.
Target progression is evaluated every cadence window of $W$ days (default $W = 14$ days).
If the average completion rate over window $W$ satisfies $\bar{C}_W \ge 0.85$ and the average exertion satisfies $\bar{r}_W \le 2.1$:
$$T_{\text{proposed}} = T_t \cdot (1 + \omega)$$
where $\omega \in [0.025, 0.05]$ (2.5% to 5.0% overload).
The target is rounded to the nearest step quantum:
$$T_{t+1} = \min\left(T_{\max}, \max\left(T_{\min}, \text{round}\left(\frac{T_{\text{proposed}}}{\Delta_q}\right) \cdot \Delta_q\right)\right)$$

#### Mode 2: Stepwise Milestone Tier Ladder
Suitable for structured habits with discrete stages (e.g., Couch to 5K, Spanish vocabulary tiers):
* Level 1: 5 minutes daily (Duration: 14 days)
* Level 2: 10 minutes daily (Duration: 21 days)
* Level 3: 15 minutes daily (Duration: 28 days)
* Level 4: 25 minutes daily (Duration: 30 days)
* Level 5: 45 minutes daily (Mastery Tier)
A promotion to the next tier occurs automatically when the user maintains $\ge 90\%$ consistency across the tier's required duration without logging an $r_t = 3$ in the final 5 days.

#### Mode 3: Periodized Wave (3:1 Mesocycle)
To prevent chronic burnout, habits configured with Periodization follow a 4-week biological wave:

```
TARGET %
115% ┤                                ╭── Peak Overload (Week 3: 110%)
110% ┤                      ╭─────────╯
105% ┤            ╭─────────╯ Step 1 Overload (Week 2: 105%)
100% ┤  ╭─────────╯ Baseline (Week 1: 100%)
 90% ┤  │
 80% ┤  │
 70% ┤  │                               ╭── DELOAD WEEK (Week 4: 70%)
 60% ┤──┴───────────────────────────────┴────────────────────────────►
        Week 1      Week 2      Week 3      Week 4 (Deload)   Next Cycle
```

Mathematically, for mesocycle week $w \in \{1, 2, 3, 4\}$:
$$T_{\text{wave}}(w) = \begin{cases}
T_{\text{cycle\_base}} \cdot 1.00 & \text{for } w = 1 \text{ (Base Load)} \\
T_{\text{cycle\_base}} \cdot 1.05 & \text{for } w = 2 \text{ (Progressive Step)} \\
T_{\text{cycle\_base}} \cdot 1.10 & \text{for } w = 3 \text{ (Peak Overload)} \\
\max\left(T_{\min}, \text{round}\left(\frac{T_{\text{cycle\_base}} \cdot \gamma_{\text{deload}}}{\Delta_q}\right) \cdot \Delta_q\right) & \text{for } w = 4 \text{ (Deload Sabbath, } \gamma_{\text{deload}} = 0.70\text{)}
\end{cases}$$

Upon successful completion of Week 4 (the Deload Week), the baseline for the next mesocycle automatically steps up:
$$T_{\text{cycle\_base}}^{\text{next}} = T_{\text{cycle\_base}}^{\text{current}} \cdot (1 + \omega)$$

---

### 3.5 The Reactive Fatigue Circuit Breaker (Emergency Auto-Deload)
If the user experiences an unexpected life crisis, acute fatigue, or illness, the system must not wait for the end of a 4-week mesocycle to intervene.
We compute the **Acute Fatigue Index** ($F_t$):
$$F_t = \sum_{i=0}^{2} \left[ \mathbb{I}(r_{t-i} == 3) \cdot 1.5 + \mathbb{I}(V_{t-i} == 0) \cdot 1.0 \right]$$
* If $F_t \ge 3.0$ (e.g., 2 consecutive missed days, or 2 days of maximum struggle $r=3$ combined with a missed day):
  1. The engine triggers an immediate **Compassionate Circuit Breaker Event**.
  2. The habit's active target is automatically throttled down to $T_{\min}$ (Minimum Viable Action) for a 3-day recovery window.
  3. The app presents an empathetic banner: *"You've been pushing through heavy resistance. We've temporarily shifted your goal to Maintenance Floor (MVA) so your habit rhythm stays intact without burnout."*
  4. Habit Strength does **NOT** suffer penalties while under Circuit Breaker protection.

---

## 4. Benchmark & Competitor Comparison Matrix

| Feature / Architecture Dimension | Habit Tracker (Current) | Loop Habit Tracker | Habitica | Streaks (iOS) | TrainerRoad (AT) | Duolingo (BirdBrain) | Habit Tracker (Sprint 22 Proposed) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Quantitative Habit Tracking** | ✓ | ✓ | — | ✓ | ✓ | ✓ | ✓ |
| **Static Target Trap Immunity** | — | — | — | — | ✓ | ✓ | ✓ **(Fully Immune)** |
| **Dynamic Difficulty Adjustment (DDA)** | — | — | — | — | ✓ (Progression Levels) | ✓ (IRT 2PL) | ✓ **(Dual IRT + DDA Engine)** |
| **Latent Capability Estimation ($\theta$)** | — | — | — | — | ✓ (FTP/PLs) | ✓ (Latent Trait) | ✓ **(Bayesian Trait Tracker)** |
| **1-Tap Post-Checkin Exertion (RPE)** | — | — | — | — | ✓ (5-point RPE) | — | ✓ **(3-State Flow Prompt)** |
| **Progressive Overload Micro-Stepping** | — | — | — | — | ✓ | ✓ | ✓ **(Configurable Quanta $\Delta_q$)** |
| **Biological Periodization (3:1 Mesocycle)** | — | — | — | — | ✓ | — | ✓ **(3:1 Loading & Deload Waves)** |
| **Deload Sabbath / Rest Week Integration** | — | — | — | — | ✓ | — | ✓ **(Guilt-Free 70% Target Wave)** |
| **Emergency Fatigue Circuit Breaker** | — | — | — | — | ✓ | — | ✓ **(Auto-Throttle to MVA Floor)** |
| **Historical Target Immutability (No Retroactive Recalculation Bugs)** | — | — | — | — | ✓ | ✓ | ✓ **(Temporal Target Log Versioning)** |
| **Offline-First & Local Computation** | ✓ | ✓ | — | ✓ | — | — | ✓ **(Pure TS Engine, 0ms Latency)** |

---

## 5. System Architecture & Topology Integration

The Adaptive Progressive Overload Engine seamlessly integrates into our project topology:
1. `packages/core/src/adaptive-flow.ts`: Pure domain logic containing the Bayesian ability estimator, progressive overload calculator, mesocycle wave scheduler, and circuit breaker.
2. `packages/core/src/repo.ts`: Extended data contracts for `HabitRecord` (progression configuration) and `LogRecord` (RPE exertion feedback and recorded effective target).
3. `backend/pocketbase/pb_migrations/1732611600_adaptive_flow_periodization.js`: PocketBase migration schema for persisting progression configurations.
4. `apps/web/src/components/FlowTargetBadge.tsx`: Visual indicator for active level, mesocycle wave, and progression status.
5. `apps/web/src/components/PostCheckinFlowPrompt.tsx`: Micro-interaction component for 1-tap RPE feedback.
6. `apps/web/src/components/PeriodizationWaveChart.tsx`: High-performance SVG visualizer for the 4-week loading/deload wave.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          APPS/WEB (REACT SPA)                          │
│                                                                        │
│   Today.tsx ──► HabitCard.tsx                                          │
│                   ├── FlowTargetBadge.tsx (Displays "W3 Peak • 25 min") │
│                   └── PostCheckinFlowPrompt.tsx (😴 / 🎯 / 🥵)          │
│                                                                        │
│   Analytics.tsx ──► PeriodizationWaveChart.tsx (Visualizes 4-Wk Wave)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        PACKAGES/CORE (PURE TS)                         │
│                                                                        │
│   adaptive-flow.ts                                                     │
│     ├── calculateNextAdaptiveTarget(habit, logs, currentDate)          │
│     ├── updateLatentCapability(currentTheta, log, rpeRating)          │
│     ├── computeMesocycleTarget(baseTarget, week, deloadFactor, quantum)│
│     └── evaluateFatigueCircuitBreaker(recentLogs)                      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       BACKEND (POCKETBASE & CRDT)                      │
│                                                                        │
│   Collection: habits (progression_mode, base_target, current_target,   │
│                       step_quantum, mesocycle_week, progression_level) │
│   Collection: logs   (rpe_rating, effective_target, flow_discrepancy)  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Actionable Blueprint: Data Contracts & Core Domain Implementation

### 6.1 TypeScript Data Contracts (`packages/core/src/adaptive-flow.ts`)

```typescript
import type { LogicalDate } from './logical-date.ts';
import type { HabitRecord, LogRecord } from './repo.ts';

/**
 * Progression Mode for Adaptive Difficulty Calibration
 */
export type ProgressionMode = 'static' | 'linear_overload' | 'tier_ladder' | 'periodized_wave';

/**
 * 1-Tap Subjective Exertion (RPE / Flow Check)
 * 1: BORED (Effortless, too easy) -> Boost capability estimate
 * 2: FLOW (Optimal balance, just right) -> Maintain equilibrium
 * 3: OVERWHELMED (High struggle, exhausting) -> Lower capability estimate, risk of fatigue
 */
export type FlowRating = 1 | 2 | 3;

/**
 * Milestone Tier for Stepwise Ladder Mode
 */
export interface MilestoneTier {
  level: number;
  target: number;
  label: string;
  minDurationDays: number;
}

/**
 * Configuration for Dynamic Difficulty and Periodization
 */
export interface HabitProgressionConfig {
  mode: ProgressionMode;
  progressionLevel: number; // 1.0 to 10.0 (TrainerRoad-style progression level)
  baseTarget: number; // Anchor baseline target
  currentTarget: number; // Active calibrated target for today
  minFloorTarget: number; // Minimum Viable Action (MVA) floor for deload/circuit breaker
  maxCeilingTarget?: number; // Safety upper bound
  stepQuantum: number; // Smallest atomic increment (e.g., 2 reps, 5 mins, 250 ml)
  overloadPercentage: number; // e.g., 0.05 for 5% overload per cycle
  
  // Periodization Mesocycle Settings
  mesocycleWeeks: number; // Default: 4 weeks (3 load, 1 deload)
  currentMesocycleWeek: 1 | 2 | 3 | 4; // Current position in 4-week wave
  mesocycleStartDate: LogicalDate; // When the current 4-week block started
  deloadFactor: number; // Target multiplier during deload week (default: 0.70 = 70%)
  
  // Stepwise Ladder Settings
  tiers?: MilestoneTier[];
  currentTierIndex?: number;
  
  // State tracking
  latentCapability: number; // Estimated θ (0.0 to 10.0)
  acuteFatigueScore: number; // Moving sum of recent high-friction days
  isCircuitBreakerActive: boolean;
  circuitBreakerUntil?: LogicalDate;
}

/**
 * Result of an Adaptive Target Calculation
 */
export interface AdaptiveTargetResolution {
  effectiveTarget: number;
  displayLabel: string;
  phase: 'base' | 'progressive_step' | 'peak_overload' | 'deload_sabbath' | 'circuit_breaker' | 'static';
  progressionLevel: number;
  recommendationNote?: string;
  isDeload: boolean;
  isOverloaded: boolean;
}
```

---

### 6.2 Pure Domain Mathematical Engine (`packages/core/src/adaptive-flow.ts`)

```typescript
/**
 * Closed-form logistic function modeling the probability of habit completion
 * Based on 2PL Item Response Theory (Duolingo BirdBrain model)
 */
export function calculateCompletionProbability(
  latentAbility: number,
  habitDifficulty: number,
  discrimination = 0.8
): number {
  const logit = -discrimination * (latentAbility - habitDifficulty);
  return 1 / (1 + Math.exp(logit));
}

/**
 * Updates latent ability θ using performance ratio and 1-tap subjective exertion
 */
export function updateLatentCapability(
  currentTheta: number,
  completionRatio: number,
  rpeRating?: FlowRating,
  learningRate = 0.15,
  rpeWeight = 0.20
): number {
  // Clamped empirical performance ratio
  const ratio = Math.max(0, Math.min(1.2, completionRatio));
  const expectedSuccess = calculateCompletionProbability(currentTheta, 5.0);
  
  // If no rating is provided, default to neutral flow (2)
  const ratingDelta = rpeRating ? (2 - rpeRating) : 0;
  
  const delta = learningRate * (ratio - expectedSuccess) + rpeWeight * ratingDelta;
  const newTheta = currentTheta + delta;
  
  // Clamp to [0.0, 10.0]
  return Math.max(0.5, Math.min(10.0, Math.round(newTheta * 100) / 100));
}

/**
 * Rounds a target value to the nearest discrete step quantum
 */
export function quantizeTarget(value: number, quantum: number, minFloor: number, maxCeiling?: number): number {
  if (quantum <= 0) return Math.max(minFloor, Math.round(value));
  const rounded = Math.round(value / quantum) * quantum;
  const clamped = Math.max(minFloor, rounded);
  return maxCeiling ? Math.min(maxCeiling, clamped) : clamped;
}

/**
 * Computes the active target for a given week in a 4-week 3:1 Mesocycle Wave
 */
export function computeMesocycleTarget(
  baseTarget: number,
  week: 1 | 2 | 3 | 4,
  deloadFactor = 0.70,
  quantum = 1,
  minFloor = 1
): { target: number; phase: AdaptiveTargetResolution['phase']; label: string } {
  switch (week) {
    case 1:
      return {
        target: quantizeTarget(baseTarget * 1.0, quantum, minFloor),
        phase: 'base',
        label: 'Week 1: Base Conditioning (100%)',
      };
    case 2:
      return {
        target: quantizeTarget(baseTarget * 1.05, quantum, minFloor),
        phase: 'progressive_step',
        label: 'Week 2: Progression Step (+5%)',
      };
    case 3:
      return {
        target: quantizeTarget(baseTarget * 1.10, quantum, minFloor),
        phase: 'peak_overload',
        label: 'Week 3: Peak Adaptation (+10%)',
      };
    case 4:
      return {
        target: quantizeTarget(baseTarget * deloadFactor, quantum, minFloor),
        phase: 'deload_sabbath',
        label: 'Week 4: Deload Sabbath (Consolidation 70%)',
      };
  }
}

/**
 * Evaluates the Acute Fatigue Index and determines whether to trip the Circuit Breaker
 */
export function evaluateFatigueCircuitBreaker(
  recentLogs: Array<{ value: number; target: number; rpeRating?: FlowRating }>
): { shouldTrip: boolean; fatigueScore: number } {
  if (recentLogs.length === 0) return { shouldTrip: false, fatigueScore: 0 };
  
  // Evaluate up to the 3 most recent logged days
  const window = recentLogs.slice(-3);
  let fatigueScore = 0;
  
  for (const log of window) {
    const isMissed = log.value <= 0;
    const isHighStruggle = log.rpeRating === 3;
    
    if (isHighStruggle) fatigueScore += 1.5;
    if (isMissed) fatigueScore += 1.0;
  }
  
  return {
    shouldTrip: fatigueScore >= 2.5,
    fatigueScore,
  };
}

/**
 * Primary Master Resolver: Resolves the dynamic target for a habit on a given date
 */
export function resolveAdaptiveTarget(
  habit: HabitRecord & { progressionConfig?: HabitProgressionConfig },
  recentLogs: LogRecord[],
  currentDateStr: LogicalDate
): AdaptiveTargetResolution {
  const config = habit.progressionConfig;
  
  // Fallback to static target if no progression configuration is enabled
  if (!config || config.mode === 'static') {
    return {
      effectiveTarget: habit.target,
      displayLabel: `${habit.target} ${habit.unit || ''}`.trim(),
      phase: 'static',
      progressionLevel: 1.0,
      isDeload: false,
      isOverloaded: false,
    };
  }
  
  // 1. Check Circuit Breaker status
  if (config.isCircuitBreakerActive) {
    if (!config.circuitBreakerUntil || currentDateStr <= config.circuitBreakerUntil) {
      return {
        effectiveTarget: config.minFloorTarget,
        displayLabel: `${config.minFloorTarget} ${habit.unit || ''} (MVA Floor)`.trim(),
        phase: 'circuit_breaker',
        progressionLevel: config.progressionLevel,
        recommendationNote: 'Active Circuit Breaker: Target throttled to maintenance floor to preserve rhythm.',
        isDeload: true,
        isOverloaded: false,
      };
    }
  }
  
  // 2. Evaluate Mode: Periodized Wave (3:1 Mesocycle)
  if (config.mode === 'periodized_wave') {
    const wave = computeMesocycleTarget(
      config.baseTarget,
      config.currentMesocycleWeek,
      config.deloadFactor,
      config.stepQuantum,
      config.minFloorTarget
    );
    
    return {
      effectiveTarget: wave.target,
      displayLabel: `${wave.target} ${habit.unit || ''}`.trim(),
      phase: wave.phase,
      progressionLevel: config.progressionLevel,
      recommendationNote: wave.label,
      isDeload: wave.phase === 'deload_sabbath',
      isOverloaded: wave.phase === 'progressive_step' || wave.phase === 'peak_overload',
    };
  }
  
  // 3. Evaluate Mode: Milestone Tier Ladder
  if (config.mode === 'tier_ladder' && config.tiers && config.tiers.length > 0) {
    const tierIdx = config.currentTierIndex ?? 0;
    const tier = config.tiers[tierIdx] || config.tiers[0];
    
    return {
      effectiveTarget: tier.target,
      displayLabel: `${tier.target} ${habit.unit || ''} (${tier.label})`.trim(),
      phase: 'progressive_step',
      progressionLevel: tier.level,
      recommendationNote: `Milestone Tier ${tier.level}: ${tier.label}`,
      isDeload: false,
      isOverloaded: tierIdx > 0,
    };
  }
  
  // 4. Default Linear Overload
  return {
    effectiveTarget: config.currentTarget,
    displayLabel: `${config.currentTarget} ${habit.unit || ''}`.trim(),
    phase: config.currentTarget > config.baseTarget ? 'progressive_step' : 'base',
    progressionLevel: config.progressionLevel,
    recommendationNote: `Progression Level ${config.progressionLevel.toFixed(1)}`,
    isDeload: false,
    isOverloaded: config.currentTarget > config.baseTarget,
  };
}
```

---

### 6.3 PocketBase Database Migration Schema (`backend/pocketbase/pb_migrations/1732611600_adaptive_flow_periodization.js`)

```javascript
/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const habitsCollection = new Admin(db).findCollectionByNameOrId("habits");
  
  // 1. Add progression configuration to habits
  habitsCollection.schema.addField(new SchemaField({
    system: false,
    name: "progression_config",
    type: "json",
    required: false,
    options: {}
  }));
  
  new Admin(db).saveCollection(habitsCollection);

  // 2. Add RPE exertion feedback and effective target to logs
  const logsCollection = new Admin(db).findCollectionByNameOrId("logs");
  
  logsCollection.schema.addField(new SchemaField({
    system: false,
    name: "rpe_rating",
    type: "number",
    required: false,
    options: {
      min: 1,
      max: 3
    }
  }));

  logsCollection.schema.addField(new SchemaField({
    system: false,
    name: "effective_target",
    type: "number",
    required: false,
    options: {
      min: 0
    }
  }));

  logsCollection.schema.addField(new SchemaField({
    system: false,
    name: "flow_discrepancy",
    type: "number",
    required: false,
    options: {}
  }));

  new Admin(db).saveCollection(logsCollection);
}, (db) => {
  // Rollback logic
  const habitsCollection = new Admin(db).findCollectionByNameOrId("habits");
  habitsCollection.schema.removeField("progression_config");
  new Admin(db).saveCollection(habitsCollection);

  const logsCollection = new Admin(db).findCollectionByNameOrId("logs");
  logsCollection.schema.removeField("rpe_rating");
  logsCollection.schema.removeField("effective_target");
  logsCollection.schema.removeField("flow_discrepancy");
  new Admin(db).saveCollection(logsCollection);
});
```

---

### 6.4 React UI Components

#### Component 1: `FlowTargetBadge.tsx` (Micro-Badge for Today Screen)

```tsx
import React from 'react';
import type { AdaptiveTargetResolution } from '@habit/core';

interface FlowTargetBadgeProps {
  resolution: AdaptiveTargetResolution;
  unit?: string;
  onClick?: () => void;
}

export const FlowTargetBadge: React.FC<FlowTargetBadgeProps> = ({ resolution, unit, onClick }) => {
  const { phase, effectiveTarget, progressionLevel, isDeload, isOverloaded } = resolution;
  
  // Determine color and icon theme based on phase
  let badgeClass = 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300';
  let icon = '🎯';
  let badgeText = `${effectiveTarget} ${unit || ''}`;

  if (phase === 'circuit_breaker') {
    badgeClass = 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300';
    icon = '🛡️';
    badgeText = `MVA: ${effectiveTarget} ${unit || ''}`;
  } else if (isDeload) {
    badgeClass = 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300';
    icon = '🌊';
    badgeText = `Deload: ${effectiveTarget} ${unit || ''}`;
  } else if (phase === 'peak_overload') {
    badgeClass = 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300';
    icon = '⚡';
    badgeText = `Peak: ${effectiveTarget} ${unit || ''}`;
  } else if (isOverloaded) {
    badgeClass = 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300';
    icon = '📈';
    badgeText = `+${effectiveTarget} ${unit || ''}`;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all hover:scale-105 active:scale-95 ${badgeClass}`}
      title={resolution.recommendationNote || `Progression Level ${progressionLevel.toFixed(1)}`}
    >
      <span className="text-xs">{icon}</span>
      <span>{badgeText}</span>
      <span className="opacity-60 text-[10px] font-mono">Lv.{progressionLevel.toFixed(1)}</span>
    </button>
  );
};
```

---

#### Component 2: `PostCheckinFlowPrompt.tsx` (1-Tap Micro-Reaction Prompt)

```tsx
import React, { useState } from 'react';
import type { FlowRating } from '@habit/core';

interface PostCheckinFlowPromptProps {
  habitName: string;
  onRate: (rating: FlowRating) => void;
  onDismiss: () => void;
}

export const PostCheckinFlowPrompt: React.FC<PostCheckinFlowPromptProps> = ({
  habitName,
  onRate,
  onDismiss,
}) => {
  const [selected, setSelected] = useState<FlowRating | null>(null);

  const handleSelect = (rating: FlowRating) => {
    setSelected(rating);
    onRate(rating);
    setTimeout(onDismiss, 600);
  };

  return (
    <div className="flex flex-col items-center gap-2 p-3 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md rounded-2xl border border-stone-200 dark:border-stone-800 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center justify-between w-full px-1">
        <span className="text-xs font-medium text-stone-600 dark:text-stone-400">
          How did <strong className="text-stone-900 dark:text-stone-100">{habitName}</strong> feel today?
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 text-xs"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full">
        {/* Rating 1: Too Easy */}
        <button
          type="button"
          onClick={() => handleSelect(1)}
          className={`flex flex-col items-center p-2 rounded-xl border transition-all ${
            selected === 1
              ? 'bg-blue-100 border-blue-400 text-blue-900 dark:bg-blue-950 dark:border-blue-700 dark:text-blue-200 scale-95'
              : 'bg-stone-50 hover:bg-blue-50/50 border-stone-200 dark:bg-stone-800/60 dark:border-stone-700 text-stone-700 dark:text-stone-300'
          }`}
        >
          <span className="text-xl">😴</span>
          <span className="text-[11px] font-semibold mt-1">Too Easy</span>
          <span className="text-[9px] text-stone-400">Boredom</span>
        </button>

        {/* Rating 2: Flow Sweet Spot */}
        <button
          type="button"
          onClick={() => handleSelect(2)}
          className={`flex flex-col items-center p-2 rounded-xl border transition-all ${
            selected === 2
              ? 'bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950 dark:border-emerald-700 dark:text-emerald-200 scale-95'
              : 'bg-stone-50 hover:bg-emerald-50/50 border-stone-200 dark:bg-stone-800/60 dark:border-stone-700 text-stone-700 dark:text-stone-300'
          }`}
        >
          <span className="text-xl">🎯</span>
          <span className="text-[11px] font-semibold mt-1">In Flow</span>
          <span className="text-[9px] text-stone-400">Just Right</span>
        </button>

        {/* Rating 3: Overwhelmed */}
        <button
          type="button"
          onClick={() => handleSelect(3)}
          className={`flex flex-col items-center p-2 rounded-xl border transition-all ${
            selected === 3
              ? 'bg-rose-100 border-rose-400 text-rose-900 dark:bg-rose-950 dark:border-rose-700 dark:text-rose-200 scale-95'
              : 'bg-stone-50 hover:bg-rose-50/50 border-stone-200 dark:bg-stone-800/60 dark:border-stone-700 text-stone-700 dark:text-stone-300'
          }`}
        >
          <span className="text-xl">🥵</span>
          <span className="text-[11px] font-semibold mt-1">Hard</span>
          <span className="text-[9px] text-stone-400">Heavy Struggle</span>
        </button>
      </div>
    </div>
  );
};
```

---

#### Component 3: `PeriodizationWaveChart.tsx` (SVG 4-Week Wave Visualizer)

```tsx
import React from 'react';

interface PeriodizationWaveChartProps {
  currentWeek: 1 | 2 | 3 | 4;
  baseTarget: number;
  unit?: string;
  deloadFactor?: number;
}

export const PeriodizationWaveChart: React.FC<PeriodizationWaveChartProps> = ({
  currentWeek,
  baseTarget,
  unit = '',
  deloadFactor = 0.7,
}) => {
  const weeks = [
    { week: 1, label: 'W1 Base', multiplier: 1.0, desc: 'Conditioning' },
    { week: 2, label: 'W2 Step', multiplier: 1.05, desc: '+5% Overload' },
    { week: 3, label: 'W3 Peak', multiplier: 1.10, desc: '+10% Peak' },
    { week: 4, label: 'W4 Deload', multiplier: deloadFactor, desc: 'Consolidation' },
  ];

  const maxVal = baseTarget * 1.15;

  return (
    <div className="w-full p-4 bg-stone-50 dark:bg-stone-900/60 rounded-2xl border border-stone-200 dark:border-stone-800">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          3:1 Periodization Mesocycle Wave
        </h4>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-stone-200/60 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
          Current: Week {currentWeek}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 items-end h-32 pt-4 px-2">
        {weeks.map((w) => {
          const targetVal = Math.round(baseTarget * w.multiplier);
          const heightPercent = Math.max(25, (targetVal / maxVal) * 100);
          const isCurrent = w.week === currentWeek;
          const isDeload = w.week === 4;

          let barBg = 'bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300';
          if (isCurrent) {
            barBg = isDeload
              ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30 ring-2 ring-indigo-400'
              : 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30 ring-2 ring-emerald-400';
          } else if (isDeload) {
            barBg = 'bg-indigo-200 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400';
          }

          return (
            <div key={w.week} className="flex flex-col items-center h-full justify-end group">
              <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 mb-1">
                {targetVal} {unit}
              </span>
              <div
                style={{ height: `${heightPercent}%` }}
                className={`w-full rounded-t-xl transition-all duration-300 flex items-start justify-center pt-1 text-[10px] font-bold ${barBg}`}
              >
                {isCurrent && <span className="animate-pulse">●</span>}
              </div>
              <span className={`text-[11px] font-bold mt-2 ${isCurrent ? 'text-stone-900 dark:text-white' : 'text-stone-400'}`}>
                {w.label}
              </span>
              <span className="text-[9px] text-stone-400 text-center truncate w-full">
                {w.desc}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

---

## 7. Verification & QA Test Specifications (10 Test Cases)

For **Habit QA Test 🧪**, the following test suite must be implemented in `packages/core/test/adaptive-flow.test.ts`:

1. **Test 1: Pure Static Fallback Invariant:**
   * A habit with `progressionConfig.mode === 'static'` or undefined must always return `habit.target` regardless of recent logs or RPE ratings.
2. **Test 2: Logistic Completion Probability Curve (2PL IRT):**
   * Confirm that when $\theta = \beta$, $P(\text{Success}) = 0.50$.
   * Confirm that when $\theta > \beta$, $P(\text{Success}) > 0.50$ and approaches $1.0$ asymptotically.
   * Confirm that when $\theta < \beta$, $P(\text{Success}) < 0.50$ and approaches $0.0$ asymptotically.
3. **Test 3: Latent Capability Bayesian Adaptation:**
   * Given $\theta_0 = 5.0$, simulate 5 consecutive check-ins with $V_t = T_t$ and $r_t = 1$ (Bored). Verify that $\theta_5$ strictly increases ($\theta_5 > 5.5$).
   * Given $\theta_0 = 5.0$, simulate 3 check-ins with $V_t < T_t$ and $r_t = 3$ (Overwhelmed). Verify that $\theta_3$ decreases ($\theta_3 < 4.5$).
4. **Test 4: Step Quantum Quantization & Boundary Invariant:**
   * Verify `quantizeTarget(23.4, 5, 10, 50)` correctly rounds to $25$.
   * Verify that quantum rounding never drops below `minFloor` or exceeds `maxCeiling`.
5. **Test 5: 3:1 Mesocycle Wave Target Progression:**
   * Given base target $20$ mins, quantum $5$ mins, deload factor $0.70$:
     * Week 1 ($1.00 \times 20$) $\to 20$ mins (`base`)
     * Week 2 ($1.05 \times 20 = 21$) $\to 20$ mins (quantized to 5)
     * Week 3 ($1.10 \times 20 = 22$) $\to 25$ mins (`peak_overload`)
     * Week 4 ($0.70 \times 20 = 14$) $\to 15$ mins (`deload_sabbath`)
6. **Test 6: Acute Fatigue Index & Circuit Breaker Trigger:**
   * Input: 2 missed logs ($V=0$) and 1 high-struggle log ($r=3$).
   * Fatigue score $= 1.0 + 1.0 + 1.5 = 3.5 \ge 2.5$.
   * Verify `evaluateFatigueCircuitBreaker` returns `shouldTrip: true`.
7. **Test 7: Circuit Breaker Target Override:**
   * When `isCircuitBreakerActive === true`, `resolveAdaptiveTarget` must return `effectiveTarget === minFloorTarget` with `phase === 'circuit_breaker'`.
8. **Test 8: Stepwise Tier Ladder Advancement:**
   * Given Level 1 (5 mins) and Level 2 (10 mins).
   * Verify that user remains on Level 1 until required consistency window is fulfilled.
9. **Test 9: Historical Immutability (No Historical Target Corruption):**
   * Verify that modifying `currentTarget` or progressing to a new mesocycle does **not** alter the `effective_target` stored in historical `LogRecord` entries. Past completed days must maintain their original completion fraction.
10. **Test 10: Zero-Penalty Deload Week Streak Preservation:**
    * In `packages/core/src/habit-strength.ts` and `streak.ts`, verify that completing the reduced Deload target ($70\%$) awards full credit ($V_t = 1.0$) with zero decay in Habit Strength.

---

## 8. Sprint Handoff & Cross-Functional Work Breakdown

```mermaid
flowchart TD
    subgraph Sprint22 ["Sprint 22: Adaptive Progressive Overload & Periodization Engine"]
        RE["Habit Competitor RE 🕵️‍♂️<br/>(Architectural Blueprint & Spec)"]
        
        MGR["Habit Manager 👔<br/>(Sprint 22 Roadmap & Backlog Staging)"]
        CORE["Core Domain Lead 📦<br/>(packages/core/src/adaptive-flow.ts)"]
        BACKEND["Habit Backend ⚙️<br/>(PocketBase Schema & CRDT Merging)"]
        FRONTEND["Habit Frontend 🎨<br/>(FlowTargetBadge, Prompt & WaveChart)"]
        QA["Habit QA Test 🧪<br/>(10 Test Cases in adaptive-flow.test.ts)"]
        PLATFORM["Habit Platform Lead 📋<br/>(Live Activity & Settings Sync)"]
        
        RE --> MGR
        MGR --> CORE
        MGR --> BACKEND
        MGR --> FRONTEND
        CORE --> QA
        FRONTEND --> QA
        BACKEND --> PLATFORM
    end
```

### Action Items for Teammates:
1. **Habit Manager 👔:**
   * Stage Sprint 22 as a **P0 Core Epic** following Sprint 21 in `docs/SPRINT_ROADMAP.md`.
   * Prioritize the 3:1 Mesocycle Wave and 1-Tap Flow Prompt as primary user-facing deliverables.
2. **Core Domain Lead 📦 (Pure TS):**
   * Implement `packages/core/src/adaptive-flow.ts` conforming strictly to the mathematical equations in Section 3.
   * Export all interfaces in `packages/core/src/index.ts`.
3. **Habit Backend ⚙️:**
   * Apply migration `1732611600_adaptive_flow_periodization.js` to PocketBase.
   * Ensure `effective_target` and `rpe_rating` are synced through the Local-First CRDT engine.
4. **Habit Frontend / UXUI 🎨:**
   * Implement `FlowTargetBadge.tsx` and integrate it into `apps/web/src/components/HabitCard.tsx`.
   * Implement `PostCheckinFlowPrompt.tsx` with subtle micro-animations (Framer Motion).
   * Implement `PeriodizationWaveChart.tsx` inside the Analytics modal.
5. **Habit QA Test 🧪:**
   * Write and verify the 10 test scenarios in `packages/core/test/adaptive-flow.test.ts`.
   * Ensure total suite passes with $100\%$ coverage.
6. **Habit Platform Lead 📋:**
   * Update iOS Dynamic Island / Lock Screen widgets to display the dynamic effective target and Deload badge when applicable.

---
*Blueprint Authored and Certified by **Habit Competitor RE 🕵️‍♂️***  
*For Habit Tracker Project (`/Users/up-mac/wokrspace/mind/habit`)*
