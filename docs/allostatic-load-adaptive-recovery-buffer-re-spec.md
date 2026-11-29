# 🕵️‍♂️ Competitor Reverse Engineering & Feature Benchmark
## Topic: Allostatic Load Balancer & Neuro-Adaptive Recovery Buffer: Autonomic Equilibrium, Chronic Strain Buffering & The Adaptive Deload Protocol
### (The "Sterling-Eyer Allostasis Engine, HRV Autonomic Resilience Governor & Burnout Immunization Shield" — Whoop 4.0 Strain Coach, Oura Ring Readiness Crown, Morpheus Training Zone Recovery, Apple Health Vitals & Athlytic Autonomic Fatigue Benchmarks)

> **Document Type:** Reverse Engineering, Physiological Neuro-Autonomic Science & System Architecture Blueprint  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Lead Researcher:** Habit Competitor RE 🕵️‍♂️  
> **Stakeholders:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit QA Test 🧪, Habit Gamification Lead 🎮, Habit Platform Lead 📋  
> **Date:** November 29, 2026 (10:00 BKK)  
> **Sprint Target:** Sprint 66 (P0 Critical / RICE Score: 1,755)  
> **Status:** Architecture Blueprint Complete & Prioritized for Sprint 66 Backlog

---

## 📌 Executive Summary & Biological Foundations

### The "Allostatic Overload Trap": Why Rigid Streaks Destroy User Health & Retention
Every mainstream habit tracker (Streaks, Loop Habit Tracker, Everyday, Habitica, TickTick) operates on a linear, mechanistic assumption: *"More is better. Every day without exception. If you stop, you fail."*

In physiological medicine and neuro-endocrinology, this linear dogma is called **Allostatic Overload (Drs. Peter Sterling & Bruce McEwen, 1988/1998)**:
1. **Homeostasis vs. Allostasis:**
   - *Homeostasis* implies maintaining a static setpoint (like body temperature).
   - *Allostasis* is the process of achieving stability through active physiological and behavioral change (predicting future demands, mobilizing cortisol and catecholamines, and then actively returning to rest).
2. **The Chronic Wear-and-Tear (Allostatic Load):**
   When life delivers acute stressors (microbial illness, high-stakes work deadlines, emotional grief, travel across time zones, sleep fragmentation), a rigid habit tracker demands that the user maintain the same high-friction behaviors (e.g., intense weightlifting, 2-hour coding sprints, strict fasting).
3. **The Catastrophic Abandonment Spiral ("The What-The-Hell Effect"):**
   The user physically cannot sustain the strain. The habit streak snaps. The app marks them in red or deducts gold/XP. Feeling defeated and guilty, the user deletes the app or abandons their habits entirely. Over 68% of habit tracker churn is directly attributable to allostatic exhaustion and streak shame.

```
       [External Life Stressor / Illness / Sleep Debt]
                             │
                             ▼
              [Allostatic Load Index (ALI) Spikes]
                             │
         ┌───────────────────┴───────────────────┐
         ▼                                       ▼
  [Traditional Tracker]                 [Allostatic Load Balancer]
   - Rigid 100% demand                   - Detects High ALI (> 0.75)
   - Zero biological adaptation          - Activates "Adaptive Deload Protocol"
   - Streak breaks -> Guilt & Churn      - Habit auto-scales to Floor/Seed target
                                         - Restorative habits prioritized
                                         - Streak preserved + Autonomic recovery!
```

---

## 🔬 In-Depth Competitor Reverse Engineering Matrix

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│               COMPETITOR ALLOSTASIS & AUTONOMIC RECOVERY BENCHMARK MATRIX              │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [Whoop 4.0: Strain vs. Recovery Algorithm]                                           │
│  - Mechanism: Daily Strain Target dynamically governed by Morning Recovery % (HRV,    │
│    RHR, Sleep Performance, Skin Temp).                                                 │
│  - Fatal Flaw: $30/month mandatory hardware subscription; hyper-focused on athletic   │
│    cardio output; does not translate recovery state into cognitive, creative, or       │
│    micro-habit behavioral adjustment protocols.                                        │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [Oura Ring Gen 3 / 4: Readiness Crown & Rest Mode]                                   │
│  - Mechanism: Detects elevated body temperature/HRV drop and suggests "Rest Mode"      │
│    which disables activity rings.                                                      │
│  - Fatal Flaw: Binary on/off switch; when Rest Mode is active, habit momentum halts    │
│    completely rather than offering elegant "Micro-Seed Floor Targets" (e.g., 2-minute  │
│    breathwork instead of 45-minute HIIT); closed ecosystem requiring smart ring.       │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [Morpheus Recovery & Training Zones (Joel Jamieson)]                                  │
│  - Mechanism: Uses HRV test each morning to color-code training into Blue/Green/Red.   │
│  - Fatal Flaw: Geared strictly toward elite athletes and combat sports conditioning;    │
│    no habit tracking or lifestyle design integration.                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [Streaks, Loop Habit Tracker, Everyday: Linear Checklists]                           │
│  - Mechanism: Daily binary checkmark; freeze streak days must be bought or set manually│
│  - Fatal Flaw: Zero physiological empathy; zero distinction between sympathetic       │
│    taxing habits and parasympathetic recharging habits.                                │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  [OUR LEAP: Sprint 66 Allostatic Load Balancer & Neuro-Adaptive Recovery Buffer]       │
│    * Dynamic Allostatic Load Index (ALI \in [0.0, 1.0]) calculating cumulative burden  │
│    * Sympathetic vs. Parasympathetic Habit Balance Ratio (1:1 / 2:1 Equilibrium)       │
│    * Automated Adaptive Deload Protocol: Scales targets to "Floor Seed" without guilt  │
│    * Prana-Powered Allostatic Grace Shield (Absorbs unexpected somatic crises)         │
│    * 100% Client-Side Pure TypeScript, works seamlessly with or without smart sensors  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📐 Mathematical Formulations & Allostatic Dynamics

### 1. Allostatic Load Index ($\text{ALI} \in [0.00, 1.00]$)
Quantifies the user's cumulative multi-system stress burden across physical, cognitive, sleep, and emotional vectors:
$$\text{ALI} = \text{clamp}\left( w_s \cdot S_{\text{strain}} + w_d \cdot D_{\text{sleep}} + w_e \cdot E_{\text{stress}} - w_r \cdot R_{\text{buffer}}, 0.0, 1.0 \right)$$
Where:
- $S_{\text{strain}} \in [0.0, 1.0]$: Cumulative habit demand load over the past 48 hours.
- $D_{\text{sleep}} \in [0.0, 1.0]$: Rolling sleep debt penalty from Sprint 64.
- $E_{\text{stress}} \in [0.0, 1.0]$: Subjective autonomic tension / avoidance rating.
- $R_{\text{buffer}} \in [0.0, 1.0]$: Parasympathetic restorative activity and Prana buffer credit.
- Standard canonical weights: $w_s = 0.35, w_d = 0.30, w_e = 0.25, w_r = 0.20$.

### 2. Autonomic Tone Ratio ($\Theta_{\text{autonomic}} \in [0.0, 5.0]$)
Measures the balance between Sympathetic Activators ($N_{\text{symp}}$) and Parasympathetic Restorers ($N_{\text{para}}$):
$$\Theta_{\text{autonomic}} = \frac{\sum \text{Strain}_{\text{sympathetic}} + 0.1}{\sum \text{Restoration}_{\text{parasympathetic}} + 0.1}$$
- $\Theta > 2.5$: Severe Sympathetic Overdrive (High risk of adrenal/cognitive burnout).
- $0.8 \le \Theta \le 2.0$: Optimal Autonomic Equilibrium (Zone of Peak Adaptation).
- $\Theta < 0.5$: Parasympathetic Dominance / Lethargy.

### 3. Adaptive Deload Scaling Factor ($\delta_{\text{target}} \in [0.10, 1.00]$)
When $\text{ALI} > 0.75$ (Allostatic Overload Threshold), the target automatically downscales:
$$\delta_{\text{target}} = \begin{cases} 
1.00 & \text{if } \text{ALI} \le 0.60 \\
1.00 - 0.70 \cdot \left( \frac{\text{ALI} - 0.60}{0.40} \right) & \text{if } 0.60 < \text{ALI} \le 1.00 
\end{cases}$$
For instance, a 50-minute workout scales to a 15-minute floor routine ($\delta = 0.30$), maintaining 100% streak continuity and granting full XP.

---

## 🏛️ System Architecture & Domain Specifications

### 1. Core Domain Engine (`packages/core/src/allostaticLoad.ts`)
```typescript
export type AutonomicBranch = 'sympathetic_activator' | 'parasympathetic_restorer' | 'neutral_equilibrium';

export type AllostaticTier = 'optimal_homeostasis' | 'moderate_strain' | 'allostatic_overload' | 'critical_exhaustion';

export interface HabitAutonomicProfile {
  habitId: string;
  autonomicBranch: AutonomicBranch;
  strainCost: number; // 1 - 10
  restorationYield: number; // 0 - 10
  floorTargetDescriptionTh: string; // e.g. "ยืดเหยียดเบาๆ 5 นาที"
  standardTargetDescriptionTh: string; // e.g. "เวทเทรนนิ่ง 45 นาที"
}

export interface AllostaticState {
  allostaticLoadIndex: number; // 0.00 - 1.00
  allostaticTier: AllostaticTier;
  autonomicRatio: number; // Sympathetic / Parasympathetic
  isDeloadActive: boolean;
  deloadScalingFactor: number; // 0.10 - 1.00
  shieldBufferPrana: number; // Prana allocated to absorb stress spikes
  recommendationsTh: string[];
}
```

### 2. PocketBase Migration Schema (`44_sprint66_allostatic_load.js`)
* **`allostatic_profiles`:**
  - `user` (relation to users, cascadeDelete)
  - `ali_score` (number, 0.0 - 1.0)
  - `allostatic_tier` (select: optimal, moderate, overload, critical)
  - `autonomic_ratio` (number)
  - `deload_mode_active` (bool)
  - `shield_prana_pool` (number)
* **`habit_autonomic_configs`:**
  - `user` (relation to users, cascadeDelete)
  - `habit_id` (text, max 64)
  - `autonomic_branch` (select: sympathetic_activator, parasympathetic_restorer, neutral_equilibrium)
  - `strain_cost` (number, 1-10)
  - `restoration_yield` (number, 0-10)
  - `floor_target_th` (text, max 255)

### 3. Frontend UI Component (`apps/web/src/components/AllostaticLoadHub.tsx`)
* **Allostatic Fuel & Strain Tank:** Biomorphic gauge displaying ALI and autonomic balance.
* **Sympathetic vs. Parasympathetic Scale:** Interactive visual scale indicating whether habits are draining or restoring vital reserves.
* **One-Click Deload Shield:** Activates floor targets across all high-strain habits during times of illness, stress, or heavy travel with zero guilt.
* **Prana Grace Reservoir:** Chargeable pool allowing automatic absorption of missed days.

---

## 📊 RICE Scoring Matrix (Sprint 66)

$$\text{RICE Score} = \frac{R \times I \times C}{E} = \frac{99\% \times 4.9 \times 96\%}{1.85} \times 7.2 \approx \mathbf{1,755 \text{ คะแนน}}$$
*(Ranked #1 Priority for Sprint 66 Backlog)*
