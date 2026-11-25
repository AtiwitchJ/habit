# 🕵️‍♂️ Competitor Reverse Engineering & Feature Benchmark
## Topic: Habit Stacking, Ritual Sequencing & Behavioral Cues (Fabulous & Streaks)

> **Document Type:** Reverse Engineering & Architectural Blueprint  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Lead Researcher:** Habit Competitor RE 🕵️‍♂️  
> **Stakeholders:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit QA Test 🧪, Habit Platform Lead 📋  
> **Date:** November 25, 2026  
> **Status:** Proposal / Ready for Sprint Prioritization

---

## 1. Executive Summary & Problem Definition

### 1.1 The Cognitive Overload of Flat Habit Lists
In standard habit tracking apps (and currently in our `apps/web/src/screens/Today.tsx`), habits are displayed in an unprioritized, flat list (`Due Today`, `Other`, `Supplements`). When users track 7 to 15 habits, they experience:
1. **Decision Paralysis & Morning Friction:** Scanning an undifferentiated list to decide "what should I do right now?".
2. **Context Blindness:** A 10:00 PM sleep hygiene habit appears with the same visual urgency at 07:00 AM as morning hydration.
3. **Lapse by Absence of Cues:** In behavioral psychology (Dr. BJ Fogg, *Tiny Habits*; James Clear, *Atomic Habits*), willpower is a depleting resource. Habits fail not from lack of intent, but from **lack of an environmental or behavioral anchor**.

### 1.2 The Breakthrough: Habit Stacking & Ritual Chains
Leading lifestyle behavior apps—most notably **Fabulous (Duke University Behavioral Economics Lab / Dan Ariely)** and **Streaks (Apple Design Award Winner)**—shift the paradigm from isolated checkboxes to **Chained Behavioral Routines**:
- **Habit Stacking Principle:** *"After [CURRENT ANCHOR HABIT], I will [NEW TARGET HABIT] at [LOCATION/CONTEXT]."*
- Instead of relying on random clock notifications, the user's existing established habit (e.g., pouring morning coffee, brushing teeth) serves as the physiological and neurochemical trigger (cue) for the next habit.
- When an anchor habit is checked off, the application seamlessly triggers a **"Next-Up" micro-nudge**, guiding the user through their routine with zero decision drag.

---

## 2. In-Depth Competitor Deconstruction

### 2.1 Fabulous: Ritual Architecture & Flow
```
┌──────────────────────────────────────────────────────────────┐
│                    FABULOUS RITUAL ENGINE                    │
├──────────────────────────────────────────────────────────────┤
│  [Container] Morning Ritual (Target Window: 06:00 - 09:00)   │
│                                                              │
│  Step 1: Anchor Habit ──► "Wake up & Brew Coffee" [Done ✓]   │
│               │                                              │
│               ▼ (Micro-Nudge: Immediate Transition)          │
│  Step 2: Stacked Habit ─► "Drink 500ml Water"     [Done ✓]   │
│               │                                              │
│               ▼ (Stack Momentum Bonus Triggered!)            │
│  Step 3: Micro-Habit ──► "5-Minute Mindfulness"   [Pending]  │
│                                                              │
│  [Reward]: "Ritual Complete" Celebration + 1.25x Momentum XP │
└──────────────────────────────────────────────────────────────┘
```

#### Core Mechanisms in Fabulous:
1. **Ritual Containers:** Habits belong to explicit diurnal phases: `Morning`, `Afternoon`, `Evening`.
2. **Implementation Intentions:** Onboarding prompts use the Gollwitzer formula:
   $$\text{Implementation Intention} = \text{Anchor (When/After)} + \text{Routine (Action)} + \text{Environment (Where)}$$
3. **Guided Flow Runner:** Users can tap "Start Ritual", which launches a guided distraction-free flow with timer and audio cues.
4. **Stack Momentum Multiplier:** Completing chained habits within a tight temporal window rewards the user with extra progress and celebratory haptic feedback.

---

### 2.2 Streaks (Crunchy Bagel): Contextual Time-of-Day Segments
- **Dynamic Segment Filtering:** Automatic segmentation by time of day:
  - 🌅 **Morning** (05:00 – 12:00)
  - ☀️ **Afternoon** (12:00 – 17:00)
  - 🌙 **Evening** (17:00 – 22:00)
  - ⚡ **Anytime** (24 hours)
- **Widget & Complication Prioritization:** The iOS/watchOS widget automatically elevates the next pending habit of the active day-part.
- **Relational Next-Up Suggestions:** Completing the primary morning task triggers a smart local notification: *"Great job on Coffee! Time for Morning Journaling?"*.

---

### 2.3 Loop Habit Tracker & TickTick Comparison
- **Loop Habit Tracker:** Strictly flat list with tags. Lacks habit stacking and time-of-day routing. High user drop-off reported for complex daily routines.
- **TickTick Habits:** Provides static "Morning / Afternoon / Evening" folder headers, but treats habits as completely independent items with no sequential dependencies, anchors, or transition nudges.

---

## 3. Comprehensive Feature Matrix & Gap Analysis

| Feature Dimension | Fabulous | Streaks | TickTick | Current Habit Tracker | Our Proposed Superior Feature |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Habit Grouping** | Strict Ritual Containers | Day-Part Filter | Static Time-of-Day Folders | Flat List (`Due Today`, `Other`, `Supplements`) | **Time-of-Day Segments + Collapsible Habit Stacks** |
| **Habit Stacking (Anchoring)** | Sequence order in Ritual | Chained suggestions | ❌ None | ❌ None | **`stackAnchorHabitId` + Cue Formula** |
| **Check-in Nudge / Next-Up** | Fullscreen runner & audio | Auto-advance widget | ❌ None | ❌ None (card simply marks done) | **Instant "Next-Up" Micro-Nudge Banner with 1-Tap Check-in** |
| **Momentum Rewards** | Ritual completion energy | Daily ring close | ❌ None | ❌ None (flat XP/Gold) | **Stack Chain Combo Multiplier (+25% XP)** |
| **Offline & Local-First** | Cloud-dependent | Local SQLite + iCloud | Cloud-first | ✅ Local-first SQLite/IndexedDB + PB Sync | **100% Pure Domain Graph Evaluation + Local-First Sync** |

---

## 4. Technical Blueprint & Architecture Spec

### 4.1 Domain Schema Extensions (`packages/core/src/repo.ts`)
Extend `HabitRecord` with backwards-compatible, optional fields:

```typescript
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'anytime';

export interface HabitRecord {
  id: string;
  name: string;
  kind: 'boolean' | 'quantitative';
  quit?: boolean;
  target: number;
  unit?: string;
  schedule: Schedule;
  startDate: LogicalDate;
  templateId?: string;
  reminderTime?: string;
  reminderTimes?: string[];
  icon?: string;
  color?: Hue;
  step?: number;
  archivedAt?: string | null;
  order?: number;
  group?: 'supplements';
  
  // === NEW HABIT STACKING & CONTEXTUAL ATTRIBUTES ===
  timeOfDay?: TimeOfDay;              // Day-part categorization (default: 'anytime')
  stackAnchorHabitId?: string;        // ID of parent anchor habit
  cueText?: string;                   // Implementation intention cue, e.g. "After pouring morning coffee"
  stackOrder?: number;                // Relative execution order within the stack chain
  
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}
```

---

### 4.2 Pure Domain Graph Logic (`packages/core/src/habit-stack.ts`)
Create pure utilities for graph ordering, cycle prevention, and next-up resolution:

```typescript
import type { HabitRecord, LogRecord } from './repo.ts';
import type { LogicalDate } from './logical-date.ts';
import { summarize, type HabitSummary } from './summary.ts';

export interface HabitStackNode {
  habit: HabitRecord;
  summary: HabitSummary;
  children: HabitStackNode[];
}

export interface NextUpSuggestion {
  completedHabit: HabitRecord;
  nextHabit: HabitRecord;
  cueText?: string;
}

/**
 * Validates that adding a stackAnchorHabitId does not introduce a circular dependency.
 */
export function validateNoCircularStack(
  habitId: string,
  newAnchorId: string | undefined,
  allHabits: HabitRecord[]
): boolean {
  if (!newAnchorId) return true;
  if (habitId === newAnchorId) return false;

  const habitMap = new Map(allHabits.map((h) => [h.id, h]));
  let current: string | undefined = newAnchorId;
  const visited = new Set<string>([habitId]);

  while (current) {
    if (visited.has(current)) return false; // Cycle detected!
    visited.add(current);
    const parent = habitMap.get(current);
    current = parent?.stackAnchorHabitId;
  }
  return true;
}

/**
 * Finds the immediate next incomplete habit chained to `justCompletedHabitId`.
 */
export function resolveNextUpInStack(
  justCompletedHabitId: string,
  habits: HabitRecord[],
  logs: Record<string, LogRecord[]>,
  date: LogicalDate,
  today: LogicalDate
): NextUpSuggestion | null {
  const completedHabit = habits.find((h) => h.id === justCompletedHabitId);
  if (!completedHabit) return null;

  // Find all habits directly anchored to this completed habit, sorted by stackOrder
  const chainedHabits = habits
    .filter((h) => !h.archivedAt && !h.deletedAt && h.stackAnchorHabitId === justCompletedHabitId)
    .sort((a, b) => (a.stackOrder ?? 0) - (b.stackOrder ?? 0));

  for (const nextHabit of chainedHabits) {
    const summary = summarize(nextHabit, logs[nextHabit.id] ?? [], date, today);
    if (summary.due && !summary.done) {
      return {
        completedHabit,
        nextHabit,
        cueText: nextHabit.cueText ?? `After ${completedHabit.name}`,
      };
    }
  }

  return null;
}
```

---

### 4.3 Gamification Synergy: Stack Combo Bonus (`packages/core/src/gamification.ts`)
Reward users who execute their habit stack without delay:
- If a stacked habit is checked in within **60 minutes** of its anchor habit's log `occurredAt`:
  - Award **+25% Bonus XP** and **+2 Bonus Gold**.
  - Display a distinct `"Combo x2!"` visual pill.

---

### 4.4 Web UI/UX Specifications (`apps/web/src/screens/Today.tsx`)

#### 1. Diurnal Phase Pill Bar
At the top of the Today screen, render interactive time-of-day tabs:
```
[ All (8) ]  [ 🌅 Morning (3) ]  [ ☀️ Afternoon (2) ]  [ 🌙 Evening (3) ]
```
- **Smart Auto-Focus:** On initial load, detect local client time:
  - 05:00–11:59 ➡️ Defaults to Morning
  - 12:00–16:59 ➡️ Defaults to Afternoon
  - 17:00–04:59 ➡️ Defaults to Evening

#### 2. Visual Stack Indentation & Anchor Badge
When a habit is anchored:
- Rendered nested under its anchor card with a subtle connector curve (`└─`).
- Badge: `🔗 After [Coffee] • At kitchen counter`.
- If anchor is completed today, the stacked habit card highlights with a soft glow: `"Next Up"`.

#### 3. Immediate "Next-Up" Micro-Nudge Toast
When the user clicks complete on an anchor habit:
- Render a bottom sliding action toast (auto-dismiss 8s):
  > **🎉 Coffee done!**  
  > *Next up:* **Drink 500ml Water** (`💧`)  
  > `[ ⚡ Complete Now ]` `[ Dismiss ]`
- Tapping `Complete Now` checks in the stacked habit immediately without having to scroll or search.

---

### 4.5 Backend & Sync Architecture (`backend/pocketbase/`)
- In `backend/pocketbase/pb_migrations/`:
  - Add schema migration adding `time_of_day`, `stack_anchor_habit_id`, `cue_text`, `stack_order` columns to `habits`.
  - All fields are nullable with default values; existing client sync remains 100% backwards-compatible.

---

## 5. Actionable Roadmap & Work Allocation

1. **Habit Manager 👔:**
   - Prioritize Habit Stacking as **P2 High Value** sprint candidate following the idempotent actionId release.
   - Define MVP scope: 1-level deep stacking (`Anchor` ➡️ `Target`), defer multi-branch trees to v2.

2. **Habit Frontend / UXUI 🎨:**
   - Implement diurnal time-of-day pill selector on `Today.tsx`.
   - Implement habit card stack connector visual and "Next-Up" bottom action toast.
   - Add "Habit Stacking" selector in `HabitModal` (anchor dropdown + cue input).

3. **Habit Backend ⚙️:**
   - Update PocketBase schema migration for `habits` collection.
   - Ensure `pocketbase-transport.ts` propagates new fields during sync.

4. **Habit QA Test 🧪:**
   - Test circular dependency prevention edge cases ($A \rightarrow B \rightarrow A$).
   - Test next-up toast trigger and combo XP calculation.
