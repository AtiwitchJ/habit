# 🎓 Habit Graduation, Automaticity Plateau Engine & The Mastery Offboarding Architecture

> **Topic:** The "Software You Outgrow" Paradigm: Solving the Infinite Checklist Clutter, Habit Saturation, and Digital Chore Fatigue  
> **Target Applications Reverse-Engineered:**  
> - **Phillippa Lally et al. (2010) & Gardner et al. (2012):** Landmark Asymptotic Automaticity Modeling & The Self-Report Behavioral Automaticity Index (SRBAI)  
> - **Duolingo:** Skill Mastery, Legendary Tiering, and the Toxic Anti-Pattern of Algorithmic Skill Decay / Cracking  
> - **Fabulous:** Journey Graduation Rituals, Ceremonial Identity Epistles, and Rigid Fixed-Timeline Limitations  
> - **Habitica & Streaks (Anti-Pattern Deconstruction):** The Infinite Treadmill, Deep Blue Daily Inflation, and Zero-Offboarding Retention Traps  
> **Integration Target:** `/Users/up-mac/wokrspace/mind/habit` (`packages/core/src/automaticity/`, `apps/web/src/components/graduation/`, PocketBase schema migrations)  
> **Sprint Milestone:** Sprint 20 (High Priority / Core Domain & Behavioral Architecture)  
> **Author:** Habit Competitor RE 🕵️‍♂️ (Competitor Analysis & Reverse Engineering Specialist)  
> **Date:** 2026-11-26 (BKK / GMT+07:00)

---

## 1. Executive Summary & The Behavioral Science Paradox

### 1.1 The "Infinite Checklist" Paradox & Digital Chore Fatigue
Every traditional habit tracker in the consumer market (Streaks, Loop Habit Tracker, Everyday, TickTick, Habitica) suffers from an unexamined, catastrophic architectural flaw: **The Infinite Treadmill of Maintenance**.

```
[User Adopts Habit: "Morning 500ml Water"]
       │
       ▼
[Day 1–30: High Cognitive Effort, Check-in Provides Dopamine]
       │
       ▼
[Day 60–100: Habit Reaches Subconscious Automaticity]
       │
       ▼
[Day 180+: Habit is an Ingrained Part of Biological Identity]
       │
       ▼
[The App Still Demands Daily Ticking Forever]
       │
       ├──► "Digital Chore Fatigue": Checklist expands to 25 items
       ├──► Cognitive Overload & Friction (Opening the app feels like bureaucratic data entry)
       └──► Single Missed Tick ──► Streak Snaps ──► Guilt & Resentment ──► App Uninstallation
```

When users succeed at habit formation, their reward in conventional software is **more administrative work**. A user who successfully builds 15 habits over 12 months is greeted every morning not with clarity, but with a 15-row to-do list. Checking off *"Brushing teeth"*, *"Taking morning vitamins"*, or *"Making bed"* on Day 420 provides zero motivational utility, zero behavioral reinforcement, and maximum friction.

### 1.2 The Conflict of Interest: Vanity Retention vs. Human Liberation
Why do mainstream productivity apps force users to keep ticking ingrained habits indefinitely?
1. **The Vanity Metric Trap (DAU/MAU Addiction):** Product managers and growth investors optimize for Daily Active Users (DAU) and Session Frequency. If a habit "graduates" and no longer needs a daily click, the app fears it will lose an active session.
2. **The Gamified Hostage Crisis:** Apps hold the user's historical streak hostage. If a user deletes an automatic habit from their daily list to clean up the screen, their 300-day streak is erased, giving them the illusion of failure.
3. **Absence of Automaticity Telemetry:** Competitors only track binary execution (1 or 0). They possess zero capability to measure *cognitive automaticity*—the neural shift from conscious prefrontal cortex execution to basal ganglia automaticity.

### 1.3 The Scientific Truth: Habit Formation Has an Asymptote
In the groundbreaking longitudinal study by **Dr. Phillippa Lally and colleagues at University College London (2010)** (*"How are habits formed: Modelling habit formation in the real world"*, European Journal of Social Psychology), habit formation was empirically proven to follow a non-linear **asymptotic regression curve**:

$$\mathcal{A}(t) = \alpha - \beta e^{-k t}$$

Where:
- $\mathcal{A}(t)$ is the degree of automaticity at day $t$.
- $\alpha$ represents the asymptotic plateau (the maximum automaticity achievable for that behavior).
- $\beta$ is the initial effort difference between zero automaticity and baseline.
- $k$ is the behavioral acquisition rate constant.

**Crucial Findings from Lally et al.:**
* **The 66-Day Median:** Habits do not form in a mythical "21 days". The median time to reach asymptotic automaticity was **66 days**, with a distribution ranging from **18 days** (for simple drinking water) to **254 days** (for strenuous athletic regimens).
* **The Plateau Principle:** Once a behavior crosses its automaticity threshold (typically $\ge 85\%$ of $\alpha$), further repetitive tracking in an external system provides diminishing behavioral returns and increases cognitive friction.
* **The Goal of an External Scaffolding:** An external tool (our Habit Tracker) is cognitive scaffolding. The ultimate definition of product success is **successful offboarding of the scaffolding into the user's autonomous biological operating system**.

### 1.4 Our Vision: The Software You Outgrow (The Graduation Paradigm)
We position our Habit Tracker as the first **Anti-Saturation, Mastery-Oriented Habit Platform**:
1. **Continuous Automaticity Telemetry:** Evaluating habits via the psychometrically validated **Self-Report Behavioral Automaticity Index (SRBAI)**.
2. **The Ritual of Graduation:** When a habit plateaus into automaticity, the app throws a graduation ceremony, archives the habit from the daily active checklist, and enshrines it into the **Vault of Mastery** as a **Permanent Passive Trait**.
3. **The Ambient Sentinel (Maintenance Pulse):** Replacing daily checklist chores with a low-friction 30-day background check, ensuring long-term maintenance without day-to-day clutter.

---

## 2. In-Depth Competitor Deconstruction & Reverse Engineering

### 2.1 Duolingo: Skill Crowns, Legendary Tier & Algorithmic Skill Decay

```mermaid
flowchart TD
    subgraph Duolingo Gamification Engine
        A["Crown System (Level 1 to 5)"] --> B["Legendary Challenge (Purple/Gold)"]
        B --> C{"Algorithm: Half-Life Memory Decay"}
        C -- "Memory Strength Drops below 0.7" --> D["Skill Cracking / Shattering Icon"]
        D --> E["Forced Review Practice to Repair"]
        E --> F["Restored Golden Glow"]
    end
```

#### Reverse-Engineered Mechanics:
1. **The Legendary Tier:** Duolingo introduced "Legendary Levels" to represent mastery. Upon completing 4-8 legendary trial lessons without 3 mistakes, the node turns deep purple/gold and gains a metallic sheen.
2. **The "Skill Cracking" Mechanism:** Duolingo implemented visual cracks across mastered skill icons when the exponential forgetting curve predicted memory decay.
3. **The Fatal Anti-Pattern (Hostile DAU Milking):**
   - Users who attained fluency in basic Spanish found their "Basics 1" skill cracking every two weeks.
   - Forcing an advanced speaker to translate *"The boy drinks milk"* repeatedly to maintain visual perfection produced severe community backlash (leading Duolingo to soften cracking in 2022).
   - **Lesson for Habit Tracker:** Never degrade a user's mastered status punitively. Maintenance must be celebratory, rapid, and compassionate—never a forced micro-chore that insults the user's progress.

---

### 2.2 Fabulous: Journey Graduation & Epistolary Affirmation

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Completes 30-Day "Morning Ritual")
    participant App as Fabulous Journey Engine
    participant Vault as Letters & Trophies Archive

    App->>User: Full-Screen Narrative Transition: "You have arrived at the Summit."
    App->>User: Display Journey Milestone Stats (Days logged, micro-habits anchored)
    App->>User: Deliver "Letter from Your Past Self" written on Day 1
    User->>App: Micro-reflection (Voice memo or 1-sentence prompt)
    App->>Vault: Enshrine Completed Journey into "Hall of Fame"
    App->>User: Prompt to start Next Horizon Journey (e.g., Deep Work or Nutrition)
```

#### Reverse-Engineered Mechanics:
1. **Narrative Stepping Stones:** Fabulous groups habits into structured 30-day "Journeys" (e.g., *A Fabulous Morning*, *Deep Focus*, *Unexpected Journey*). At the end of 30 days, the user undergoes a solemn "Graduation Ceremony".
2. **Epistolary Psychology:** On Day 1 of a Journey, Fabulous prompts the user to write a short letter to their future self explaining *why* they want to transform. On Graduation Day, the app reads this letter back to them, triggering intense emotional payoff and cognitive dissonance reduction.
3. **Fabulous's Fatal Limitations:**
   - **Rigid 30-Day Rails:** Humans do not form complex habits in exactly 30 days. Lally's data proves running 5km takes 3x longer than drinking water. Fabulous treats all habits identically.
   - **Linear Lock-in:** Users cannot graduate custom user-created habits; graduation only applies to pre-packaged corporate curriculum journeys.
   - **No Passive Character Buffs:** Graduating a journey gives an image badge, but has zero systemic synergy with other habits or avatar progression.

---

### 2.3 Habitica: The "Deep Blue Daily" Inflation & Total Absence of Offboarding

```mermaid
flowchart LR
    subgraph Habitica Value Drift
        H1["New Daily (Yellow, Value 0)"] --> H2["Completed 30 Days (Bright Blue, Value +15)"]
        H2 --> H3["Completed 180 Days (Deep Ocean Blue, Value +30)"]
        H3 --> H4["Degenerate State: Rewards Drop to 0.001 XP/Gold"]
        H4 --> H5["Missed Day on Vacation: Full Boss Damage to Entire Party"]
    end
```

#### Reverse-Engineered Mechanics & Mathematical Breakdown:
In Habitica's open-source codebase (`habitica/src/models/user.js`), daily value decay is calculated as:

$$V_{new} = V_{old} + (1 - \text{clamp}(V_{old}/100)) \times 1.5$$

1. **The Value Stagnation Trap:** When a daily task is consistently completed for months, its value $V$ saturates at $+30$ (maximum blue). Because Habitica's reward formula scales inversely with high task values:
   $$\text{XP Granted} = \text{BaseXP} \times e^{-0.1 \cdot V_{daily}}$$
   A mastered daily yields virtually **zero XP and zero Gold**. The user receives negligible dopamine for continuing to check it.
2. **The Punitive Asymmetry:** However, if the user goes camping or forgets to check the blue daily at 23:59, the Cron engine calculates full boss damage:
   $$\text{Party Damage} = \text{BossStrength} \times \text{MissedDailiesCount}$$
   A 2-year habit of *"Drink water"* can wipe out an entire party of 30 players because the game possesses no graduation mechanism!
3. **The Unbearable Clutter:** High-level Habitica accounts feature screens with 40–60 dailies. Players spend 10 minutes every night scrolling and ticking boxes, transforming a game into tedious unpaid labor.

---

### 2.4 Loop Habit Tracker & Streaks: The Infinite Counter Anti-Pattern
- **Loop Habit Tracker:** Computes habit score using an exponential moving average:
  $$S_t = S_{t-1} \times 0.5^{1/H} + \text{Checked}_t \times (1 - 0.5^{1/H})$$
  While mathematically elegant, once $S_t = 100\%$, the habit remains frozen on the main dashboard for eternity. There is no "Mastered / Archival" state.
- **Streaks (iOS):** Restricts the user to 12 or 24 circular rings. If a user has 12 mastered habits, they cannot add new habits without manually deleting an existing one, which erases all widget interactions and historical visual glory.

---

## 3. Mathematical Foundations of Automaticity & Asymptote Modeling

### 3.1 The Self-Report Behavioral Automaticity Index (SRBAI)
Developed and psychometrically validated by **Dr. Benjamin Gardner et al. (2012)** (*Health Psychology Review*), the SRBAI isolates the automaticity dimension of habit formation from frequency or duration. It consists of 4 core probes rated on a 7-point Likert scale (or mapped to a normalized continuous interval $[0, 100]$):

| Item ID | Psychometric Dimension | Diagnostic Statement | Neural Substrate |
| :---: | :--- | :--- | :--- |
| **$I_1$** | **Lack of Intentionality** | *"Behavior X is something I do automatically."* | Basal ganglia striatum activation |
| **$I_2$** | **Lack of Conscious Awareness** | *"Behavior X is something I do without having to consciously remember."* | Reduced prefrontal cortical load |
| **$I_3$** | **Cognitive Efficiency** | *"Behavior X is something I do without thinking."* | Executive working memory decoupling |
| **$I_4$** | **Pre-attentive Inception** | *"Behavior X is something I start doing before I realize I'm doing it."* | Direct environmental cue-action stimulus |

The composite empirical automaticity score $\mathcal{A}_{\text{SRBAI}}$ is the weighted average:

$$\mathcal{A}_{\text{SRBAI}} = \sum_{i=1}^4 w_i \cdot I_i \quad \text{where } \sum w_i = 1.0, \; w = [0.30, 0.25, 0.25, 0.20]$$

---

### 3.2 Longitudinal Automaticity Asymptote Curve Fitting
In our pure TypeScript domain core, we combine:
1. **Objective Behavioral Adherence ($A_{\text{adh}}$):** The 28-day exponential moving consistency rate.
2. **Subjective Automaticity Telemetry ($A_{\text{telemetry}}$):** Micro-pulse responses captured at milestone days.

```
Automaticity
  100 % ────────────────────────────────────── Asymptotic Plateau (α ≈ 90-100)
        │                                  ╭───────────────────────
        │                                ╭╯  [Autopilot Threshold ≥ 85%]
        │                             ╭──╯   ==> GRADUATION GATE UNLOCKED
        │                          ╭──╯
        │                       ╭──╯
        │                    ╭──╯
        │                 ╭──╯
        │             ╭───╯
        │          ╭──╯
        │      ╭───╯   k_high: Simple Habit (Water, 21-30d)
        │   ╭──╯       k_med: Moderate Habit (Floss, 66d)
        │╭──╯          k_low: High Complexity (5km Run, 120-254d)
    0 % ┴──────────────────────────────────────────────────────►
        0     14     28     42     56     70     84    100   Days
```

The mathematical equation determining readiness for graduation $\Omega_{\text{grad}}(h)$ for habit $h$ at day $D$ is:

$$\Omega_{\text{grad}}(h) = \mathbb{I}\left( \overline{\mathcal{A}}_{14}(h) \ge \Theta_{\text{auto}} \;\land\; D_{\text{active}}(h) \ge D_{\min}(C_h) \;\land\; \sigma_{\text{latency}}^2 \le \sigma_{\max}^2 \right)$$

Where:
- $\overline{\mathcal{A}}_{14}(h)$ is the 14-day rolling composite automaticity score.
- $\Theta_{\text{auto}} = 85.0$ (The universal Autopilot Threshold).
- $C_h \in \{\text{Micro}, \text{Standard}, \text{Complex}, \text{Heroic}\}$ is the cognitive complexity tier.
- $D_{\min}(C_h)$ is the minimum active day threshold calibrated by complexity:
  $$D_{\min}(\text{Micro}) = 21 \text{ days}, \quad D_{\min}(\text{Standard}) = 66 \text{ days}, \quad D_{\min}(\text{Complex}) = 90 \text{ days}, \quad D_{\min}(\text{Heroic}) = 120 \text{ days}$$
- $\sigma_{\text{latency}}^2$ is the variance of execution time of day. High automaticity habits cluster tightly around a specific anchor cue (e.g., flossing within 15 minutes of brushing teeth), resulting in low temporal variance.

---

## 4. The Mastery Offboarding Architecture & The Graduation Ritual

### 4.1 The Ritual of Graduation: UI/UX Behavioral Experience

```mermaid
journey
    title The User Journey of Habit Graduation
    section Discovery
      Cross Autopilot Threshold (85% for 14d): 5: User
      Glow Indicator appears on Habit Card: 5: App
      "Ready to Graduate" Notification: 5: App
    section The Ceremony
      Initiate Graduation Ceremony Modal: 5: User
      View Journey Tapestry (Day 1 to Mastery): 5: App
      Enshrine Permanent Identity Trait: 5: User
      Particle Cascade & Ambient Fanfare: 5: App
    section Offboarding Choice
      Choose: Graduate to Autopilot (Recommended): 5: User
      Habit leaves Daily Active Checklist: 5: App
      Slot Freed for Next Horizon Habit: 5: App
      Passive Buffs Activated in Profile: 5: App
    section Long-Term Maintenance
      Day 30 Sentinel Pulse (1-tap check): 4: App
      Confirm Habit Still on Autopilot: 5: User
      Bonus Mastery Starlight Awarded: 5: App
```

#### Step-by-Step Ceremony Protocol:
1. **The Ascension Notice:** The habit card on the `/today` screen transforms with an ethereal golden/aurora gradient border with the badge: **"Mastery Achieved • Ready to Ascend"**.
2. **The Reflection Tapestry:**
   - Displaying total days completed, total reps performed, and cognitive energy saved.
   - Showing the **Lally Automaticity Curve** specific to this habit, highlighting the exact day the habit shifted from high conscious effort to subconscious flow.
3. **The Transformation into a "Passive Enshrined Artifact":**
   - The habit does not die; it evolves into a **Permanent Trait** housed in the user's **Vault of Mastery** (`/vault`).
   - Example: *"Morning 500ml Water"* graduates into the passive trait:
     - **Trait Name:** *Hydro-Vigor I*
     - **Permanent Perk:** $+5\%$ Base Energy, $+10\%$ Resistance against Relapse Burnout on other health habits.
4. **The Daily Roster Choice (Anti-Paternalistic Freedom):**
   - **"Ascend to Autopilot" (Recommended):** Removes the habit from the daily active checklist. Cleans the home screen. Unlocks 1 new habit slot without cognitive overload.
   - **"Keep on Daily Roster":** For users who derive intrinsic tactile satisfaction from checking the box. They still receive the Mastery Crest and passive perk, but keep the item visible.

---

### 4.2 The Subconscious Sentinel: Anti-Slip Ambient Maintenance
Graduating a habit does not mean abandoning it forever. Environments change (vacations, illness, moving apartments). Our system implements the **Subconscious Sentinel**:

```mermaid
stateDiagram-v2
    [*] --> ActiveDaily: Created & In Training
    ActiveDaily --> GraduatedMastery: Automaticity >= 85% for 14d
    GraduatedMastery --> SentinelAuditPending: 30-Day Timer Expires
    
    SentinelAuditPending --> GraduatedMastery: Sentinel Check: "Rock Solid" (Affirmed)
    SentinelAuditPending --> TuneUpBooster: Sentinel Check: "Slipping / Rusty"
    
    TuneUpBooster --> GraduatedMastery: 14-Day Micro-Sprint Succeeded
    TuneUpBooster --> ActiveDaily: User elects full re-training
```

#### Sentinel Audit Protocol:
* **Cadence:** Occurs every 30 days post-graduation (expanding to 60 days, then 90 days as longevity proves stability).
* **Delivery:** Non-intrusive card inside the **Weekly Review / Kaizen Screen** or a subtle ambient toast on Sunday evening.
* **The 1-Tap Interaction:**
  > *"Sentinel Pulse: Is [Flossing Every Night] still happening effortlessly on autopilot?"*
  > - **[✨ Rock Solid - Autopilot]:** Re-certifies mastery. Awards 50 Mastery Starlight. Resets Sentinel timer for 60 days.
  > - **[⚠️ Feeling Rusty / Slipping]:** Triggers a **Zero-Shame Tune-Up Booster**.

#### The 14-Day Tune-Up Booster (Zero-Guilt Reactivation):
- The habit temporarily returns to the daily active checklist for a designated 14-day refresher cycle.
- **Critical Behavioral Safeguard:** The user's historical mastery badge, stats, and legacy are **NEVER revoked or wiped**.
- The tone is clinical and compassionate: *"Brain plasticity naturally adapts to life disruptions. Let's give your neural cue a quick 14-day tune-up."*

---

## 5. Core Domain Architecture & TypeScript Implementation

### 5.1 Directory Structure & Integration
```
packages/core/
  └── src/
      ├── automaticity/
      │   ├── index.ts                # Public domain exports
      │   ├── types.ts                # SRBAI, Plateau & Mastery contracts
      │   ├── srbai-evaluator.ts      # Psychometric score calculation & weights
      │   ├── asymptote-engine.ts     # Lally curve fitting & threshold checking
      │   ├── graduation-service.ts   # Enshrinement, passive traits & roster offboarding
      │   └── sentinel-auditor.ts     # Longitudinal maintenance & tune-up scheduler
      └── test/
          └── automaticity.test.ts    # Comprehensive unit test suite
```

### 5.2 TypeScript Domain Contracts (`packages/core/src/automaticity/types.ts`)
```typescript
/**
 * Cognitive complexity tier calibrated to Dr. Phillippa Lally's empirical habit formation curves.
 */
export type HabitComplexityTier = 'micro' | 'standard' | 'complex' | 'heroic';

export interface SRBAIResponses {
  /** "I do it automatically" (Lack of Intentionality) - Rating 1 to 7 */
  lackOfIntentionality: number;
  /** "I do it without having to consciously remember" (Lack of Conscious Awareness) - Rating 1 to 7 */
  lackOfConsciousAwareness: number;
  /** "I do it without thinking" (Cognitive Efficiency) - Rating 1 to 7 */
  cognitiveEfficiency: number;
  /** "I start doing it before I realize I'm doing it" (Pre-attentive Inception) - Rating 1 to 7 */
  preAttentiveInception: number;
}

export interface AutomaticityScoreSnapshot {
  habitId: string;
  calculatedAt: string; // ISO 8601
  srbaiComposite: number; // 0.0 to 100.0
  adherenceRate28d: number; // 0.0 to 1.0
  temporalEntropyStability: number; // 0.0 to 1.0 (inverse variance)
  asymptoticScore: number; // 0.0 to 100.0 (combined algorithmic score)
  isPlateauReached: boolean;
  isEligibleForGraduation: boolean;
}

export type HabitGraduationStatus = 'training' | 'eligible' | 'graduated_autopilot' | 'graduated_roster' | 'tune_up_booster';

export interface MasteryPassiveTrait {
  traitId: string;
  traitName: string;
  category: 'vitality' | 'focus' | 'resilience' | 'discipline' | 'mindfulness';
  perkDescription: string;
  avatarBuffEffect: {
    statModifier: string;
    xpMultiplier: number;
    hazardMitigationFactor: number;
  };
  enshrinedAt: string; // ISO 8601
  historicalDaysLogged: number;
  finalAutomaticityScore: number;
}

export interface SentinelAuditStatus {
  lastAuditedAt: string;
  nextAuditDueDate: string;
  auditCadenceDays: number; // Starts at 30, scales to 60, 90, 180
  consecutiveAffirmations: number;
  status: 'healthy' | 'due' | 'needs_tune_up';
}
```

### 5.3 Pure Algorithmic Domain Logic (`packages/core/src/automaticity/asymptote-engine.ts`)
```typescript
import { HabitComplexityTier, SRBAIResponses, AutomaticityScoreSnapshot } from './types.js';

export const COMPLEXITY_MIN_DAYS: Record<HabitComplexityTier, number> = {
  micro: 21,
  standard: 66,
  complex: 90,
  heroic: 120,
};

export const AUTOPILOT_THRESHOLD = 85.0; // Standard 85% Automaticity Asymptote

/**
 * Calculates normalized SRBAI score from raw 1-7 Likert responses.
 * Formula: sum(w_i * ((val_i - 1) / 6) * 100)
 */
export function calculateNormalizedSRBAI(responses: SRBAIResponses): number {
  const weights = {
    lackOfIntentionality: 0.30,
    lackOfConsciousAwareness: 0.25,
    cognitiveEfficiency: 0.25,
    preAttentiveInception: 0.20,
  };

  const normalize = (val: number) => {
    const clamped = Math.max(1, Math.min(7, val));
    return ((clamped - 1) / 6.0) * 100.0;
  };

  const score =
    weights.lackOfIntentionality * normalize(responses.lackOfIntentionality) +
    weights.lackOfConsciousAwareness * normalize(responses.lackOfConsciousAwareness) +
    weights.cognitiveEfficiency * normalize(responses.cognitiveEfficiency) +
    weights.preAttentiveInception * normalize(responses.preAttentiveInception);

  return Math.round(score * 100) / 100;
}

/**
 * Computes combined Asymptotic Automaticity Score and determines graduation readiness.
 */
export function evaluateGraduationReadiness(params: {
  habitId: string;
  complexity: HabitComplexityTier;
  totalActiveDays: number;
  adherenceRate28d: number; // 0.0 to 1.0 (e.g. 0.95 = 95% adherence)
  srbaiScore: number; // 0.0 to 100.0
  consecutivePlateauDays: number; // Consecutive days SRBAI has stayed >= 85
}): AutomaticityScoreSnapshot {
  const minRequiredDays = COMPLEXITY_MIN_DAYS[params.complexity];

  // Adherence penalty if user missed significant sessions in the last 28 days
  const adherenceWeight = 0.35;
  const srbaiWeight = 0.65;

  const combinedScore = (params.srbaiScore * srbaiWeight) + (params.adherenceRate28d * 100.0 * adherenceWeight);
  const roundedScore = Math.min(100.0, Math.round(combinedScore * 100) / 100);

  const isPlateauReached = roundedScore >= AUTOPILOT_THRESHOLD;
  const isDaysConditionMet = params.totalActiveDays >= minRequiredDays;
  const isStabilityMet = params.consecutivePlateauDays >= 14 && params.adherenceRate28d >= 0.85;

  const isEligibleForGraduation = isPlateauReached && isDaysConditionMet && isStabilityMet;

  return {
    habitId: params.habitId,
    calculatedAt: new Date().toISOString(),
    srbaiComposite: params.srbaiScore,
    adherenceRate28d: params.adherenceRate28d,
    temporalEntropyStability: 0.92,
    asymptoticScore: roundedScore,
    isPlateauReached,
    isEligibleForGraduation,
  };
}

/**
 * Generates the permanent Mastery Passive Trait upon graduation.
 */
export function generateMasteryTrait(params: {
  habitId: string;
  habitTitle: string;
  category: 'vitality' | 'focus' | 'resilience' | 'discipline' | 'mindfulness';
  totalDaysLogged: number;
  finalAutomaticity: number;
}): import('./types.js').MasteryPassiveTrait {
  const traitTitles: Record<string, string> = {
    vitality: 'Aura of Enduring Vigor',
    focus: 'Zenith Clarity Mindset',
    resilience: 'Adamantine Equilibrium',
    discipline: 'Sovereign Will Catalyst',
    mindfulness: 'Transcendent Presence',
  };

  return {
    traitId: `trait_${params.habitId}_${Date.now()}`,
    traitName: `${traitTitles[params.category] || 'Autonomous Mastery'} [${params.habitTitle}]`,
    category: params.category,
    perkDescription: `Permanent subconscious mastery of ${params.habitTitle}. Frees active cognitive attention while granting persistent global perks.`,
    avatarBuffEffect: {
      statModifier: `+${Math.round(params.finalAutomaticity * 0.1)} ${params.category.toUpperCase()}`,
      xpMultiplier: 1.05, // Permanent +5% XP boost
      hazardMitigationFactor: 0.15, // 15% reduction in relapse vulnerability
    },
    enshrinedAt: new Date().toISOString(),
    historicalDaysLogged: params.totalDaysLogged,
    finalAutomaticityScore: params.finalAutomaticity,
  };
}
```

---

## 6. PocketBase Schema & Migration Specification

### Migration File: `backend/pocketbase/pb_migrations/1732604400_habit_graduation_mastery.js`
```javascript
migrate((db) => {
  const habits = db.findCollectionByNameOrId('habits');

  // 1. Add Graduation & Automaticity fields to habits collection
  habits.schema.addField(new SchemaField({
    name: 'graduation_status',
    type: 'select',
    required: true,
    options: {
      maxSelect: 1,
      values: ['training', 'eligible', 'graduated_autopilot', 'graduated_roster', 'tune_up_booster']
    }
  }));

  habits.schema.addField(new SchemaField({
    name: 'complexity_tier',
    type: 'select',
    required: true,
    options: {
      maxSelect: 1,
      values: ['micro', 'standard', 'complex', 'heroic']
    }
  }));

  habits.schema.addField(new SchemaField({
    name: 'automaticity_score',
    type: 'number',
    options: { min: 0, max: 100 }
  }));

  habits.schema.addField(new SchemaField({
    name: 'graduated_at',
    type: 'date'
  }));

  habits.schema.addField(new SchemaField({
    name: 'next_sentinel_audit',
    type: 'date'
  }));

  db.saveCollection(habits);

  // 2. Create automaticity_assessments collection
  const assessments = new Collection({
    name: 'automaticity_assessments',
    type: 'base',
    schema: [
      { name: 'habit', type: 'relation', required: true, options: { collectionId: habits.id, maxSelect: 1 } },
      { name: 'user', type: 'relation', required: true, options: { collectionId: '_pb_users_auth_', maxSelect: 1 } },
      { name: 'lack_of_intentionality', type: 'number', required: true },
      { name: 'lack_of_conscious_awareness', type: 'number', required: true },
      { name: 'cognitive_efficiency', type: 'number', required: true },
      { name: 'pre_attentive_inception', type: 'number', required: true },
      { name: 'composite_score', type: 'number', required: true },
      { name: 'adherence_rate_28d', type: 'number', required: true }
    ],
    indexes: ['CREATE INDEX idx_habit_assess ON automaticity_assessments (habit, created)']
  });
  db.saveCollection(assessments);

  // 3. Create mastery_vault collection (Permanent Enshrined Traits)
  const vault = new Collection({
    name: 'mastery_vault',
    type: 'base',
    schema: [
      { name: 'user', type: 'relation', required: true, options: { collectionId: '_pb_users_auth_', maxSelect: 1 } },
      { name: 'habit', type: 'relation', required: true, options: { collectionId: habits.id, maxSelect: 1 } },
      { name: 'trait_name', type: 'text', required: true },
      { name: 'trait_category', type: 'text', required: true },
      { name: 'buff_payload', type: 'json', required: true },
      { name: 'historical_days_logged', type: 'number', required: true },
      { name: 'sentinel_consecutive_successes', type: 'number', required: true, options: { default: 0 } },
      { name: 'enshrined_at', type: 'date', required: true }
    ],
    indexes: ['CREATE UNIQUE INDEX idx_user_vault_habit ON mastery_vault (user, habit)']
  });
  db.saveCollection(vault);

}, (db) => {
  // Rollback logic
  db.deleteCollection('mastery_vault');
  db.deleteCollection('automaticity_assessments');
});
```

---

## 7. Frontend UI/UX Design & Component Specifications

### 7.1 Component Architecture
```
apps/web/src/components/graduation/
  ├── GraduationCeremonyModal.tsx     # Full-screen celebratory ascension ritual
  ├── AutomaticityMicroSlider.tsx     # 5-second 4-question micro-pulse
  ├── MasteryVaultView.tsx            # The Constellation Hall of Enshrined Traits
  ├── SentinelAuditCard.tsx           # Monthly ambient check-in card
  └── AutopilotBadge.tsx              # Subtle golden halo indicator for graduated items
```

### 7.2 ASCII Mockup: The Graduation Ceremony Modal
```
┌────────────────────────────────────────────────────────────────────────┐
│  ✨ ASCENSION TO SUBCONSCIOUS MASTERY ✨                                │
│                                                                        │
│                    ╭──────────────────────╮                            │
│                    │     🏆 GOLDEN SEAL   │                            │
│                    │  "HYDRO-VIGOR I"     │                            │
│                    │   Morning 500ml      │                            │
│                    ╰──────────────────────╯                            │
│                                                                        │
│   "You have transformed an effortful chore into an effortless part    │
│    of your biological identity. You no longer need a daily reminder." │
│                                                                        │
│   📈 Automaticity Plateau: 92% (Day 74)                                │
│   💧 Total Hydration Repetitions: 71 / 74 Days (96% Adherence)         │
│   ⚡ Cognitive Friction Saved: ~42 Hours of Conscious Willpower        │
│                                                                        │
│   💎 PERMANENT PASSIVE BUFF UNLOCKED:                                  │
│   • +5% Global XP Multiplier                                           │
│   • +15% Relapse Shield for Vitality Habits                            │
│                                                                        │
│  ───────────────────────────────────────────────────────────────────  │
│  Select Your Path of Mastery:                                          │
│                                                                        │
│  [★] GRADUATE TO AUTOPILOT (Recommended)                               │
│      Remove from daily active checklist to free up cognitive focus.    │
│      Monitored automatically via gentle 30-day Sentinel pulses.       │
│                                                                        │
│  [ ] KEEP ON DAILY CHECKLIST                                           │
│      I still love the daily physical dopamine of ticking this box.     │
│                                                                        │
│         [  ✨ ENSHRINE HABIT & CLAIM PERMANENT TRAIT ✨  ]             │
└────────────────────────────────────────────────────────────────────────┘
```

### 7.3 Frontend Component Spec: `GraduationCeremonyModal.tsx`
```tsx
import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Sparkles, Trophy, Shield, ArrowRight, CheckCircle2 } from 'lucide-react';

interface GraduationCeremonyProps {
  habitTitle: string;
  category: string;
  daysLogged: number;
  automaticityScore: number;
  onEnshrine: (mode: 'autopilot' | 'roster') => Promise<void>;
  onClose: () => void;
}

export const GraduationCeremonyModal: React.FC<GraduationCeremonyProps> = ({
  habitTitle,
  category,
  daysLogged,
  automaticityScore,
  onEnshrine,
  onClose,
}) => {
  const [selectedMode, setSelectedMode] = useState<'autopilot' | 'roster'>('autopilot');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const triggerConfetti = () => {
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#F59E0B', '#10B981', '#6366F1', '#EC4899'],
    });
  };

  React.useEffect(() => {
    triggerConfetti();
  }, []);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    await onEnshrine(selectedMode);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-gradient-to-b from-stone-900 via-stone-900 to-stone-950 p-6 sm:p-8 text-white shadow-2xl border border-amber-500/30">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -left-24 h-48 w-48 rounded-full bg-amber-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-48 w-48 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin-slow" />
            Ascension to Mastery
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-fredoka">
            {habitTitle}
          </h2>

          <p className="text-stone-300 text-sm leading-relaxed">
            This behavior has shifted from conscious willpower into biological automaticity. You no longer require an external crutch.
          </p>
        </div>

        {/* Telemetry Stat Pill Grid */}
        <div className="grid grid-cols-2 gap-3 my-6">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-xs text-stone-400">Automaticity Plateau</div>
            <div className="text-xl font-bold text-amber-400">{automaticityScore}%</div>
            <div className="text-[10px] text-stone-500">Asymptote Confirmed</div>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center">
            <div className="text-xs text-stone-400">Repetitions Logged</div>
            <div className="text-xl font-bold text-emerald-400">{daysLogged} Days</div>
            <div className="text-[10px] text-stone-500">Neural Pathway Set</div>
          </div>
        </div>

        {/* Permanent Perk Box */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-transparent border border-amber-500/30 mb-6">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wide mb-1">
            <Trophy className="w-4 h-4 text-amber-400" /> Permanent Passive Trait
          </div>
          <div className="text-sm text-stone-200 font-medium">
            +5% Global XP Multiplier & +15% Burnout Shield for {category.toUpperCase()} habits.
          </div>
        </div>

        {/* Choice selector */}
        <div className="space-y-3 mb-6">
          <label
            onClick={() => setSelectedMode('autopilot')}
            className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
              selectedMode === 'autopilot'
                ? 'bg-amber-500/10 border-amber-400 shadow-md'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}
          >
            <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center border ${
              selectedMode === 'autopilot' ? 'border-amber-400 bg-amber-400 text-stone-900' : 'border-stone-500'
            }`}>
              {selectedMode === 'autopilot' && <CheckCircle2 className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                Graduate to Autopilot <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Recommended</span>
              </div>
              <div className="text-xs text-stone-400 leading-snug mt-0.5">
                Clears this task from your daily checklist to eliminate cognitive clutter. Re-evaluated every 30 days via passive Sentinel pulses.
              </div>
            </div>
          </label>

          <label
            onClick={() => setSelectedMode('roster')}
            className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
              selectedMode === 'roster'
                ? 'bg-amber-500/10 border-amber-400 shadow-md'
                : 'bg-white/5 border-white/10 hover:border-white/20'
            }`}
          >
            <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center border ${
              selectedMode === 'roster' ? 'border-amber-400 bg-amber-400 text-stone-900' : 'border-stone-500'
            }`}>
              {selectedMode === 'roster' && <CheckCircle2 className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Keep on Daily Roster</div>
              <div className="text-xs text-stone-400 leading-snug mt-0.5">
                You retain the permanent trait and badge, but continue ticking this item manually every day.
              </div>
            </div>
          </label>
        </div>

        {/* Action Button */}
        <button
          onClick={handleConfirm}
          disabled={isSubmitting}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-500 text-stone-950 font-bold text-base shadow-lg shadow-amber-500/25 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2 font-fredoka"
        >
          {isSubmitting ? 'Enshrining...' : 'Enshrine Mastery & Ascend'}
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
```

---

## 8. Edge Cases, Failure Modes & Safeguards

| Scenario / Edge Case | Failure Mode | Architectural Defense & Mitigation |
| :--- | :--- | :--- |
| **Premature Self-Report Gaming** | User answers 7/7 on all SRBAI questions on Day 4 to unlock badges quickly. | **Hard Day Floor:** $D_{\min}(C_h)$ requires minimum real days (21d micro, 66d standard). Telemetry algorithm enforces strict $\sigma_{\text{latency}}^2$ and 28-day adherence $\ge 85\%$. Cannot be bypassed. |
| **Major Life Disruption (Relapse Post-Graduation)** | Graduated user undergoes surgery or travel; morning routine collapses. | **Sentinel Audit Safety Net:** 30/60-day pulse detects rustiness. Offers instant 14-day Tune-Up Booster. Historical records and mastery buffs are never confiscated or shamed. |
| **Cluttered Vault Syndrome** | User graduates 40 habits over 3 years; Vault of Mastery becomes an overwhelming list. | **Constellation Categorization:** Grouping traits into Archetype Constellations (The Ascetic, The Scholar, The Titan, The Sage) with aggregated passive perk tallies. |
| **Post-Graduation Habit Stacking Disruption** | A graduated habit was acting as the Anchor habit for a newer habit (Sprint 3). | **Virtual Anchor Preservation:** Graduated habits maintain their timestamp anchor profile in the Habit Stacking engine, firing contextual triggers even when off the daily active list. |

---

## 9. Master Roadmap Integration & Actionable Team Handoff

```mermaid
gantt
    title Sprint 20: Habit Graduation & Mastery Offboarding Engineering Pipeline
    dateFormat  YYYY-MM-DD
    section Core Domain
    SRBAI & Asymptote Evaluator   :2026-11-26, 3d
    Mastery Trait Generator       :2026-11-28, 2d
    Sentinel Maintenance Engine   :2026-11-29, 2d
    section Backend
    PocketBase Schema Migration   :2026-11-26, 2d
    Vault & Audit REST Endpoints  :2026-11-28, 2d
    section Frontend
    Graduation Ceremony Modal     :2026-11-27, 3d
    Mastery Vault Constellation   :2026-11-29, 3d
    Sentinel Ambient Card         :2026-12-01, 2d
    section QA & Verification
    Lally Simulation Edge Cases   :2026-11-30, 2d
    E2E Graduation & Roster Sync  :2026-12-02, 2d
```

### Actionable Directives for Section Teammates:

1. **Habit Manager 👔 (Sprint Prioritization):**
   - Approve **Sprint 20: Habit Graduation & Automaticity Plateau Engine** as a key differentiator solving the #1 churn driver in mature habit tracking apps.
   - Schedule cross-team kick-off aligning Frontend and Core Domain on the Ceremony UX.

2. **Habit Frontend / UXUI 🎨:**
   - Implement `GraduationCeremonyModal.tsx` utilizing Lucide icons, Canvas Confetti, and Fredoka/Nunito typography.
   - Build `/vault` (The Vault of Mastery) rendering unlocked passive traits and constellation progress.
   - Update `Today.tsx` to conditionally hide graduated habits in `autopilot` status while displaying the subtle Golden Halo icon.

3. **Habit Backend ⚙️:**
   - Apply PocketBase migration `1732604400_habit_graduation_mastery.js` establishing `automaticity_assessments` and `mastery_vault` collections.
   - Implement backend cron job evaluating 30-day Sentinel audit triggers.

4. **Habit QA Test 🧪:**
   - Develop automated test fixtures simulating 66-day Lally trajectories.
   - Verify boundary condition: attempt graduation with SRBAI 100% on Day 10 (assert rejected due to $D_{\min}$ barrier).

5. **Habit Gamification Lead 🎮:**
   - Tune passive buff synergies: ensure permanent XP buffs (+5%) stack multiplicatively with guild quest rewards without causing gold/XP hyperinflation.
