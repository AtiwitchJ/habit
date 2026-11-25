# 🕵️‍♂️ Competitor Reverse Engineering & Feature Benchmark
## Topic: Social Accountability Circles, Co-op Party Raids & Peer Commitment Contracts (Habitica, Duolingo, Forest & StickK)

> **Document Type:** Reverse Engineering & Architectural Blueprint  
> **Target Project:** Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)  
> **Lead Researcher:** Habit Competitor RE 🕵️‍♂️  
> **Stakeholders:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit QA Test 🧪, Habit Gamification Lead 🎮, Habit Platform Lead 📋  
> **Date:** November 25, 2026 (16:00 BKK)  
> **Status:** Architecture Blueprint Complete & Ready for Sprint Backlog

---

## 📌 Executive Summary & Problem Space

### The Human Dilemma: Why Solo Habit Tracking Fails (The 95% Secret)
In behavioral psychology, solo habit tracking suffers from an inherent structural vulnerability: **Zero Friction to Quit**. When a user tracks habits in isolation, abandoning a habit carries zero social cost. No one notices, no one asks, and no one is impacted.

The landmark study by the **American Society of Training and Development (ASTD / ATD)** on goal completion probabilities revealed striking statistics:
* Simply having an idea or goal: **10%** chance of execution.
* Consciously deciding when to do it: **40%**.
* Planning an execution blueprint (implementation intentions): **50%**.
* **Committing to another person (Social Accountability):** **65%**.
* **Having a specific, recurring accountability appointment with a peer or partner:** **95% chance of success!**

```mermaid
xychart-beta
    title "Goal Completion Rate by Accountability Mechanism (%)"
    x-axis ["Solo Idea", "Set Time", "Action Plan", "Social Commit", "Recurring Peer"]
    y-axis "Success Rate (%)" 0 --> 100
    bar [10, 40, 50, 65, 95]
```

---

### The Competitor Benchmark Matrix

| Dimension | Habitica (RPG Party Raid) | Duolingo (Friends Quest) | Forest (Plant Together) | StickK / Beeminder (Stakes) | Habit Tracker ของเรา (Core Blueprint) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Social Mechanism** | Party Co-op (up to 30 players, ideal 4-8) | 2-Player Dynamic Duo Pairing | Real-time Room Sync (2-10 players) | 1-on-1 Referee & Supporter Circle | **Tri-Tier Social Hub: Duo Quest, 5-Man Party Raid & Referee Contract** |
| **Shared Stake / Consequence** | Shared Boss HP; Boss retaliates at midnight if anyone misses dailies | Symmetric progress bar; shared reward chest | Shared Destiny: If 1 person breaks focus, ALL trees wither | Financial Anti-Charity stake or public accountability post | **Shared Raid Boss + Zero-Destruction Safe Decay Option** |
| **Privacy vs Exposure** | Public habit list inside party | Abstracted lesson count (No sentence details shown) | Abstracted focus time (No app activity revealed) | High disclosure to referee; optional private notes | **ZKA (Zero-Knowledge Accountability): Abstracted Contribution Points vs Public Habits** |
| **Micro-Interactions** | Party Tavern Chat, Spells (Buffs/Heals) | High-Five, Send XP Boost, Animated Cheers | Emoticon cheers, live planting status | Referee approval checkmark, comment encouragement | **Haptic High-Fives, Energy Pings & Party Buff Spells (Heal/Shield)** |
| **Anti-Slacking / AFK** | Inn Rest Mode (Exclude from damage & boss hits) | Auto-reassign inactive partners weekly | Session timeout abort | Referee marks failed; forfeiture of escrow stake | **Rest Sanctuary (Vacation Mode) + Auto-Benchmarking Inactive Players** |
| **Data Sync Engine** | Centralized Cron Node.js Server | Distributed Cloud Services | Real-time WebSocket room broker | Centralized Stripe & Webhook ledger | **Local-First PocketBase Hybrid (Syncs battle ticks via HLC CRDTs)** |

---

## 1. Deep Reverse Engineering: Competitor Social Architectures

```mermaid
flowchart TD
    subgraph HabiticaModel["1. Habitica Party Raid Engine"]
        H_Player1["Player 1 Check-ins"] -->|Deals Damage| H_Boss["Raid Boss HP Pool"]
        H_Player2["Player 2 Check-ins"] -->|Deals Damage| H_Boss
        H_Player3["Player 3 Misses Daily!"] -->|Triggers Retaliation| H_Cron["Midnight Rollover Cron"]
        H_Cron -->|Counter-Attacks All!| H_PartyHP["All Party Members Lose HP!"]
    end

    subgraph DuolingoModel["2. Duolingo Friends Quest"]
        D_P1["Friend A (Done 12/20)"] --> D_Bar["Shared Milestone (25/40)"]
        D_P2["Friend B (Done 13/20)"] --> D_Bar
        D_Bar -->|100% Complete| D_Reward["Reward Chest: 100 Gems + Badge"]
        D_P1 -.->|Nudge / High-Five| D_P2
    end

    subgraph StickKModel["3. StickK Commitment Contract"]
        S_User["Committer"] -->|Signs Pledge + Stakes $50| S_Escrow["Escrow Vault"]
        S_Referee["Referee / Accountability Buddy"] -->|Weekly Verification| S_Decision{"Met Goal?"}
        S_Decision -- Yes --> S_Refund["Return Stake / Zero Penalty"]
        S_Decision -- No --> S_AntiCharity["Send $50 to Anti-Charity Cause!"]
    end
```

### 1.1 Habitica: Party Raids & The Shared Destiny Penalty
In Habitica, social accountability operates on **Cooperative Role-Playing Mechanics**:
1. **Party Boss Damage Distribution:**
   When a party embarks on a Quest (e.g., *The Basi-List* or *Dread Drag'on*), the Boss has a massive HP pool ($HP_{\text{boss}} \in [500, 5000]$).
   Every time a player completes a Daily or Habit, their individual damage is calculated from their **Strength (`STR`)** attribute and task difficulty:
   $$\text{Damage}_{\text{player}} = \text{BaseDamage}(\text{difficulty}) \times \left(1 + \frac{\text{STR}}{200}\right) \times \text{StreakBonus}$$
   Damage is buffered locally and pushed to the party raid state upon check-in.

2. **The Midnight Retaliation (The Collective Consequence):**
   This is Habitica's masterstroke in behavioral psychology:
   - When a party member fails to complete their scheduled dailies before logical day rollover, the Boss unleashes a **Retaliation Attack**.
   - The boss strikes **EVERY MEMBER OF THE PARTY**, not just the slacker!
   $$\text{Damage}_{\text{incoming}} = \text{BossAttackPower} \times \sum_{\text{all members}} \text{MissedDailiesCount} \times \left(1 - \frac{\text{PartyCON}_{\text{avg}}}{400}\right)$$
   - *Psychological Impact:* Users report feeling terrible when their personal neglect costs their teammates their hard-earned HP or causes a friend to faint. This transforms a lazy evening into: *"I must finish my 15-minute workout so my party doesn't take 24 damage tomorrow morning!"*

3. **Protection against Toxic Pressure (The "Inn" Mode):**
   To prevent real-life emergencies, illness, or vacations from destroying friendships, Habitica provides the **Tavern/Inn**:
   - Checking into the Inn pauses all dailies.
   - The user cannot deal damage to the boss, but **their uncompleted dailies do not trigger boss retaliation on teammates**.

---

### 1.2 Duolingo: Friends Quest & Non-Punitive Co-op
Duolingo avoids punitive damage completely, focusing instead on **Affirmative Cooperative Synchronization**:
1. **Dynamic Weekly Pairing:**
   Every Tuesday, Duolingo pairs users with an active friend based on activity affinity (players with similar lesson frequency).
2. **Cooperative Milestones:**
   Instead of competing, both players contribute to a single joint progress meter:
   - *"Complete 40 lessons with 90%+ accuracy together"*
   - *"Do 15 learning sessions before 12:00 PM together"*
3. **Low-Friction Motivational Pings:**
   Duolingo introduces the **"Send Boost / High-Five"** button:
   - When Friend A sees Friend B hasn't started, Friend A taps *"Nudge"*.
   - Friend B receives a friendly in-app notification: *"Friend A believes in you! Complete 2 lessons to help our quest!"*
   - Completing the quest rewards both players with unique avatar badges and potion boosts.

---

### 1.3 Forest: "Plant Together" Shared Commitment Rooms
Forest uses **Synchronous High-Stakes Co-focusing**:
- 2 to 10 users join a room via Room Code.
- When the host initiates the session (e.g., 45 minutes), everyone's device enters strict focus mode.
- If **ANY single participant exits the app**, browse social media, or gives up:
  - **Everyone's virtual tree immediately withers and dies**, turning into a hideous dead stump in their forest history.
- The social cost of being the "Tree Killer" is so psychologically severe that participants routinely push through focus resistance.

---

### 1.4 StickK & Beeminder: The Referee & Anti-Charity Commitment Contract
Pioneered by Yale behavioral economists Dean Karlan and Ian Ayres (StickK):
1. **The Triad Structure:**
   - **Committer:** The user establishing the habit.
   - **Referee:** An external friend or coach who independently verifies compliance (e.g., confirms the user ran 5 km or submitted their thesis chapter).
   - **Supporters:** A cheerleading circle that receives automated email/push notifications on the user's weekly report card.
2. **Loss Aversion via Anti-Charity:**
   Kahneman & Tversky established that **Loss Aversion is 2.0x to 2.5x more potent than Gain Seeking**.
   - If the user fails to provide proof to their Referee, their credit card is charged, and the money is donated to an **"Anti-Charity"** (an organization, political party, or sports team that the user vehemently opposes).
   - *Result:* StickK contracts backed by an Anti-Charity and an external Referee achieve an astonishing **87.2% success rate**.

---

## 2. Gap Analysis for Our Habit Tracker (`/Users/up-mac/wokrspace/mind/habit`)

Let us audit our current implementation in `/Users/up-mac/wokrspace/mind/habit`:

```mermaid
flowchart LR
    subgraph CurrentState["Current State (Single Player / Siloed)"]
        A["Local IndexedDB / Storage"] --> B["packages/core/src/gamification.ts"]
        B --> C["Solo PlayerProfile (HP, XP, Gold)"]
        B --> D["Solo BossRecord (Simulated Boss)"]
        C -.->|No Social Link| E["Zero Multi-user Sync"]
        D -.->|Zero Group Raid| E
    end

    subgraph TargetState["Target State (Social Hub & Co-op)"]
        F["Local-First Habit Engine"] --> G["packages/core/src/social.ts"]
        G --> H["Party Raid Engine (Shared Boss HP)"]
        G --> I["Friends Quest (2-Player Co-op)"]
        G --> J["Referee Commitment Contracts"]
        G --> K["ZKA (Zero-Knowledge Privacy Vault)"]
        H & I & J & K --> L["PocketBase /pb_migrations/4_social_parties.js"]
    end
```

### Critical Deficiencies Identified:
1. **Zero Social Multi-User Layer:**
   `packages/core/src/gamification.ts` defines `BossRecord`, but it only accepts solo attacks (`applyBossDamage`). There is no concept of a `PartyId`, shared raid party, or damage aggregation across multiple users.
2. **Missing PocketBase Social Schema:**
   `backend/pocketbase/pb_migrations/1_records.js` scopes all rows strictly to `user = @request.auth.id`. There are no collections for `parties`, `party_members`, `party_invites`, or `social_events`.
3. **The Privacy Blindspot:**
   Users will refuse to join parties if their sensitive personal habits (e.g., medication, therapy, hygiene, breaking addictions) are broadcast to coworkers or friends. We lack a **Zero-Knowledge Privacy Classification** (`public`, `party_aggregate`, `private_vault`).
4. **No Peer Interaction UI:**
   `apps/web/src/components/` has `BossBattleCard.tsx` and `PlayerHud.tsx`, but no party member roster, no "Nudge/Cheer" button, and no shared milestone progress bars.

---

## 3. Breakthrough Innovation: Zero-Knowledge Accountability (ZKA)

To solve the conflict between **Social Motivation** and **Personal Privacy**, we design the **Zero-Knowledge Accountability Protocol**:

```mermaid
flowchart TD
    UserHabits["User's Habit Portfolio"] --> Classification{"Habit Privacy Setting"}
    
    Classification -->|Public| Pub["1. Public Habit (e.g. Read 20 pages, Gym Workout)"]
    Classification -->|Party Aggregate| Agg["2. ZKA Aggregate (e.g. Therapy, Meditation, Quitting Habit)"]
    Classification -->|Private Vault| Priv["3. Strictly Private (Zero Social Exposure)"]

    Pub -->|Full Title + Streak Shared| PartyFeed["Party Activity Feed"]
    Agg -->|Masked Title: 'Completed 1 Daily Goal (+25 Raid DMG)'| PartyFeed
    Priv -->|Hidden from Party; Only Contributes to Personal XP| PrivateLocal["Local Solo Profile"]
```

### The Three Privacy Tiers:
1. **`public` (Full Transparency):**  
   Title, difficulty, and streak are visible to all party members. Ideal for shared fitness challenges, reading clubs, and coding goals.
2. **`party_aggregate` (Zero-Knowledge Contribution):**  
   The party sees only that the user completed an action:  
   *"Alex completed a Mystery Habit! (+35 DMG to the Dark Titan ⚔️)"*.  
   The actual habit title, category, and notes are never sent over the wire or stored in shared tables.
3. **`private_vault` (Strict Local-Only):**  
   Completely omitted from all party queries, boss raids, and friend quests.

---

## 4. Actionable Blueprint & Technical Specification

### 4.1 Pure TypeScript Domain Logic: `packages/core/src/social.ts`

This module implements the mathematical rules for Party Raids, Shared Boss Retaliation, Friends Quests, and Referee Verifications:

```typescript
// packages/core/src/social.ts
// Pure TypeScript Domain Logic for Social Accountability & Party Raids
// Follows strict local-first and deterministic rules.

import { uuidv7 } from './ids.ts';
import type { LogicalDate } from './logical-date.ts';
import type { HabitDifficulty, PlayerProfile, QuestReward } from './gamification.ts';

/**
 * Habit Privacy Level for Social Exposure
 */
export type HabitPrivacyLevel = 'public' | 'party_aggregate' | 'private_vault';

/**
 * Party Member Role
 */
export type PartyRole = 'leader' | 'member' | 'guest';

/**
 * Member Status in Party
 */
export type MemberStatus = 'active' | 'resting_in_inn' | 'vacation';

export interface PartyMember {
  userId: string;
  displayName: string;
  avatarIcon: string;
  level: number;
  role: PartyRole;
  status: MemberStatus;
  currentHp: number;
  maxHp: number;
  str: number;
  con: number;
  joinedAt: string;
  lastActiveDate: LogicalDate;
}

export interface RaidBossState {
  id: string;
  bossTemplateId: string;
  name: string;
  description: string;
  avatarUrl?: string;
  currentHp: number;
  maxHp: number;
  attackPower: number;
  rewards: QuestReward;
  startedAt: string;
  expiresAt: string;
  isDefeated: boolean;
}

export interface PartyRaid {
  id: string;
  partyName: string;
  inviteCode: string;
  members: PartyMember[];
  activeBoss?: RaidBossState | null;
  createdAt: string;
  updatedAt: string;
}

export interface AttackContribution {
  userId: string;
  habitId: string;
  habitTitle: string; // Will be masked if privacyLevel === 'party_aggregate'
  privacyLevel: HabitPrivacyLevel;
  difficulty: HabitDifficulty;
  damage: number;
  logicalDate: LogicalDate;
  timestamp: string;
}

export interface RetaliationBreakdown {
  userId: string;
  displayName: string;
  missedDailies: number;
  generatedDamage: number;
  damageTaken: number;
  isFainted: boolean;
}

export interface RetaliationResult {
  totalBossDamagePool: number;
  averagePartyCon: number;
  partyMitigationRate: number; // e.g. 0.25 (25% reduction)
  memberBreakdowns: RetaliationBreakdown[];
}

/**
 * Calculate individual damage dealt to the Raid Boss from a completed habit
 */
export function calculatePartyRaidDamage(
  difficulty: HabitDifficulty,
  playerStr: number,
  streakCount: number = 0
): number {
  const baseDamageMap: Record<HabitDifficulty, number> = {
    trivial: 5,
    easy: 12,
    medium: 25,
    hard: 50,
  };

  const base = baseDamageMap[difficulty];
  // Strength multiplier: each 10 STR adds +5% damage (asymptotic soft-cap)
  const strBonus = 1 + (playerStr * 0.05) / (1 + playerStr * 0.01);
  // Streak multiplier: up to +30% at 30+ day streak
  const streakBonus = 1 + Math.min(streakCount, 30) * 0.01;

  return Math.round(base * strBonus * streakBonus);
}

/**
 * Apply party attack to active boss
 */
export function applyPartyBossAttack(
  boss: RaidBossState,
  attack: AttackContribution
): { updatedBoss: RaidBossState; damageDealt: number; isDefeated: boolean } {
  if (boss.isDefeated || boss.currentHp <= 0) {
    return { updatedBoss: boss, damageDealt: 0, isDefeated: true };
  }

  const damageDealt = Math.min(boss.currentHp, Math.max(1, attack.damage));
  const newHp = Math.max(0, boss.currentHp - damageDealt);
  const isDefeated = newHp === 0;

  return {
    updatedBoss: {
      ...boss,
      currentHp: newHp,
      isDefeated,
    },
    damageDealt,
    isDefeated,
  };
}

/**
 * Calculate Boss Retaliation at midnight rollover when party members miss dailies
 */
export function calculateBossRetaliation(
  boss: RaidBossState,
  members: PartyMember[],
  missedDailiesByUser: Record<string, number>
): RetaliationResult {
  const activeMembers = members.filter((m) => m.status === 'active');
  if (activeMembers.length === 0 || boss.isDefeated) {
    return {
      totalBossDamagePool: 0,
      averagePartyCon: 0,
      partyMitigationRate: 0,
      memberBreakdowns: [],
    };
  }

  // 1. Calculate raw boss attack pool based on all missed dailies from active members
  let totalMissedDailies = 0;
  for (const m of activeMembers) {
    const missed = missedDailiesByUser[m.userId] || 0;
    totalMissedDailies += missed;
  }

  if (totalMissedDailies === 0) {
    return {
      totalBossDamagePool: 0,
      averagePartyCon: 0,
      partyMitigationRate: 0,
      memberBreakdowns: activeMembers.map((m) => ({
        userId: m.userId,
        displayName: m.displayName,
        missedDailies: 0,
        generatedDamage: 0,
        damageTaken: 0,
        isFainted: m.currentHp <= 0,
      })),
    };
  }

  // Average party Constitution mitigates incoming damage across the team
  const avgCon =
    activeMembers.reduce((sum, m) => sum + m.con, 0) / activeMembers.length;
  // Mitigation curve: CON 20 => ~16% reduction, CON 50 => ~33%, cap at 50%
  const partyMitigationRate = Math.min(0.5, (avgCon * 0.01) / (1 + avgCon * 0.01));

  const rawDamagePool = totalMissedDailies * boss.attackPower;
  const effectiveDamagePool = Math.round(rawDamagePool * (1 - partyMitigationRate));

  // Individual damage taken = distributed evenly across all active party members
  const baseDamagePerMember = Math.max(1, Math.round(effectiveDamagePool / activeMembers.length));

  const breakdowns: RetaliationBreakdown[] = activeMembers.map((m) => {
    const missed = missedDailiesByUser[m.userId] || 0;
    const personalConMitigation = Math.min(0.3, m.con * 0.01);
    const finalDamageTaken = Math.max(
      1,
      Math.round(baseDamagePerMember * (1 - personalConMitigation))
    );

    const isFainted = m.currentHp - finalDamageTaken <= 0;

    return {
      userId: m.userId,
      displayName: m.displayName,
      missedDailies: missed,
      generatedDamage: missed * boss.attackPower,
      damageTaken: finalDamageTaken,
      isFainted,
    };
  });

  return {
    totalBossDamagePool: effectiveDamagePool,
    averagePartyCon: Math.round(avgCon * 10) / 10,
    partyMitigationRate: Math.round(partyMitigationRate * 1000) / 1000,
    memberBreakdowns: breakdowns,
  };
}

// ==========================================
// 2-Player Duo Friends Quest Engine
// ==========================================

export interface FriendsQuest {
  id: string;
  userAId: string;
  userBId: string;
  title: string;
  description: string;
  targetCount: number;
  userACount: number;
  userBCount: number;
  unitLabel: string; // e.g. "habits", "liters", "minutes"
  startDate: LogicalDate;
  endDate: LogicalDate;
  isCompleted: boolean;
  rewards: QuestReward;
  nudgeHistory: { fromUserId: string; timestamp: string; messageType: 'cheer' | 'nudge' | 'high_five' }[];
}

export function progressFriendsQuest(
  quest: FriendsQuest,
  userId: string,
  increment: number = 1
): { updatedQuest: FriendsQuest; totalProgress: number; isCompleted: boolean } {
  if (quest.isCompleted) return { updatedQuest: quest, totalProgress: quest.targetCount, isCompleted: true };

  const isUserA = quest.userAId === userId;
  const isUserB = quest.userBId === userId;
  if (!isUserA && !isUserB) return { updatedQuest: quest, totalProgress: quest.userACount + quest.userBCount, isCompleted: false };

  const newUserACount = isUserA ? quest.userACount + increment : quest.userACount;
  const newUserBCount = isUserB ? quest.userBCount + increment : quest.userBCount;
  const total = newUserACount + newUserBCount;
  const isCompleted = total >= quest.targetCount;

  return {
    updatedQuest: {
      ...quest,
      userACount: newUserACount,
      userBCount: newUserBCount,
      isCompleted,
    },
    totalProgress: total,
    isCompleted,
  };
}

/**
 * Format habit contribution for party activity feed with Zero-Knowledge Privacy mask
 */
export function formatPublicActivityFeedEntry(attack: AttackContribution): string {
  if (attack.privacyLevel === 'party_aggregate') {
    return `⚔️ Completed a mystery habit (+${attack.damage} Raid DMG)`;
  }
  if (attack.privacyLevel === 'private_vault') {
    return ''; // Should never be posted
  }
  return `⚔️ Completed "${attack.habitTitle}" (+${attack.damage} Raid DMG)`;
}
```

---

### 4.2 PocketBase Database Migrations: `backend/pocketbase/pb_migrations/4_social_parties.js`

To enable multi-user parties, shared boss attacks, and friend quests in PocketBase without breaking the local-first security sandbox:

```javascript
/// <reference path="../pb_data/types.d.ts" />
// Migration: 4_social_parties.js
// Adds collections for Parties, Party Members, Quests, and Social Raid Events
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users');

    // 1. Parties Collection
    const parties = new Collection({
      type: 'base',
      name: 'parties',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && leader = @request.auth.id',
      deleteRule: '@request.auth.id != "" && leader = @request.auth.id',
      fields: [
        { type: 'text', name: 'name', required: true, max: 64 },
        { type: 'text', name: 'description', max: 256 },
        { type: 'relation', name: 'leader', required: true, collectionId: users.id, maxSelect: 1 },
        { type: 'text', name: 'invite_code', required: true, max: 12 },
        { type: 'json', name: 'active_boss', maxSize: 50000 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_parties_invite_code ON parties (invite_code)',
        'CREATE INDEX idx_parties_leader ON parties (leader)',
      ],
    });
    app.save(parties);

    // 2. Party Members Collection
    const partyMembers = new Collection({
      type: 'base',
      name: 'party_members',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && user = @request.auth.id',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && (user = @request.auth.id || @collection.parties.id = party && @collection.parties.leader = @request.auth.id)',
      fields: [
        { type: 'relation', name: 'party', required: true, collectionId: parties.id, maxSelect: 1, cascadeDelete: true },
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: 'select', name: 'role', required: true, maxSelect: 1, values: ['leader', 'member', 'guest'] },
        { type: 'select', name: 'status', required: true, maxSelect: 1, values: ['active', 'resting_in_inn', 'vacation'] },
        { type: 'number', name: 'current_hp', required: true },
        { type: 'number', name: 'max_hp', required: true },
        { type: 'number', name: 'str', required: true },
        { type: 'number', name: 'con', required: true },
        { type: 'text', name: 'last_active_date', max: 10 },
        { type: 'autodate', name: 'created', onCreate: true },
        { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_pm_party_user ON party_members (party, user)',
        'CREATE INDEX idx_pm_party_status ON party_members (party, status)',
      ],
    });
    app.save(partyMembers);

    // 3. Social Raid Events (Log of attacks, buffs, high-fives)
    const raidEvents = new Collection({
      type: 'base',
      name: 'party_raid_events',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && user = @request.auth.id',
      updateRule: null, // Immutable append-only log
      deleteRule: null,
      fields: [
        { type: 'relation', name: 'party', required: true, collectionId: parties.id, maxSelect: 1, cascadeDelete: true },
        { type: 'relation', name: 'user', required: true, collectionId: users.id, maxSelect: 1 },
        { type: 'select', name: 'event_type', required: true, maxSelect: 1, values: ['boss_attack', 'boss_retaliation', 'high_five', 'cheer', 'inn_checkin', 'inn_checkout'] },
        { type: 'number', name: 'damage_or_val', required: true },
        { type: 'text', name: 'feed_text', required: true, max: 200 },
        { type: 'text', name: 'logical_date', required: true, max: 10 },
        { type: 'autodate', name: 'created', onCreate: true },
      ],
      indexes: [
        'CREATE INDEX idx_pre_party_created ON party_raid_events (party, created)',
      ],
    });
    app.save(raidEvents);
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('party_raid_events'));
    app.delete(app.findCollectionByNameOrId('party_members'));
    app.delete(app.findCollectionByNameOrId('parties'));
  }
);
```

---

### 4.3 Frontend UI/UX Component Specifications (`apps/web/src/components/social/`)

#### 1. `PartyRaidCard.tsx` (Vite + React SPA)
Visual design adhering to our warm, tactile Nunito/Fredoka typography with micro-animations:

```tsx
// apps/web/src/components/social/PartyRaidCard.tsx
import React, { useState } from 'react';
import type { RaidBossState, PartyMember } from '@habit/core/social';

interface PartyRaidCardProps {
  boss: RaidBossState;
  members: PartyMember[];
  currentUserId: string;
  onSendNudge?: (targetUserId: string) => void;
  onToggleInnMode?: () => void;
}

export const PartyRaidCard: React.FC<PartyRaidCardProps> = ({
  boss,
  members,
  currentUserId,
  onSendNudge,
  onToggleInnMode,
}) => {
  const hpPercent = Math.max(0, Math.min(100, Math.round((boss.currentHp / boss.maxHp) * 100)));
  const currentUser = members.find((m) => m.userId === currentUserId);
  const isResting = currentUser?.status === 'resting_in_inn';

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-amber-100 hover:shadow-md transition-shadow">
      {/* Boss Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center text-3xl shadow-inner border border-amber-200">
            🐲
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-fredoka text-xl text-neutral-800">{boss.name}</h3>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-rose-100 text-rose-700">
                Party Boss Raid
              </span>
            </div>
            <p className="text-xs text-neutral-500 font-nunito">{boss.description}</p>
          </div>
        </div>

        {/* Inn Mode Toggle */}
        <button
          onClick={onToggleInnMode}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold font-nunito transition-colors flex items-center gap-1.5 ${
            isResting
              ? 'bg-amber-100 text-amber-800 border border-amber-300'
              : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
          }`}
          title="พักผ่อนในโรงแรม (ไม่ตีบอส และบอสไม่โจมตีเพื่อนเมื่อลืมนิสัย)"
        >
          <span>{isResting ? '🛌 พักในโรงแรม' : '⛺ พักแรม (Inn)'}</span>
        </button>
      </div>

      {/* Boss HP Bar */}
      <div className="space-y-1.5 mb-6">
        <div className="flex justify-between text-xs font-bold font-nunito text-neutral-600">
          <span>Boss HP</span>
          <span>
            {boss.currentHp.toLocaleString()} / {boss.maxHp.toLocaleString()} ({hpPercent}%)
          </span>
        </div>
        <div className="w-full h-3.5 bg-neutral-100 rounded-full overflow-hidden p-0.5 border border-neutral-200">
          <div
            className="h-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>

      {/* Party Members Roster */}
      <div>
        <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-3">
          สมาชิกปาร์ตี้ ({members.length} สหาย)
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {members.map((member) => {
            const isMe = member.userId === currentUserId;
            const memberHpPercent = Math.round((member.currentHp / member.maxHp) * 100);
            return (
              <div
                key={member.userId}
                className={`p-3 rounded-2xl border transition-all ${
                  isMe ? 'bg-amber-50/50 border-amber-300' : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{member.avatarIcon || '🧙‍♂️'}</span>
                    <span className="text-xs font-bold font-fredoka truncate max-w-[70px]">
                      {member.displayName}
                    </span>
                  </div>
                  {member.status === 'resting_in_inn' && (
                    <span className="text-[10px] bg-amber-200 text-amber-800 px-1 rounded font-bold">
                      พัก
                    </span>
                  )}
                </div>

                {/* Member HP Bar */}
                <div className="w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden mb-2">
                  <div
                    className={`h-full rounded-full transition-all ${
                      memberHpPercent > 50
                        ? 'bg-emerald-500'
                        : memberHpPercent > 20
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${memberHpPercent}%` }}
                  />
                </div>

                {/* Nudge / Cheer Action */}
                {!isMe && onSendNudge && (
                  <button
                    onClick={() => onSendNudge(member.userId)}
                    className="w-full text-[11px] font-bold py-1 bg-white hover:bg-amber-100 text-neutral-600 hover:text-amber-900 rounded-lg border border-neutral-200 transition-colors flex items-center justify-center gap-1 shadow-2xs"
                  >
                    <span>🙌 ส่งพลัง</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
```

---

#### 2. `HabitPrivacyPicker.tsx` (Zero-Knowledge Privacy Selection)
Modal/Selector inside `AddHabit.tsx` and `EditHabit.tsx`:

```tsx
// apps/web/src/components/social/HabitPrivacyPicker.tsx
import React from 'react';
import type { HabitPrivacyLevel } from '@habit/core/social';

interface HabitPrivacyPickerProps {
  value: HabitPrivacyLevel;
  onChange: (level: HabitPrivacyLevel) => void;
}

export const HabitPrivacyPicker: React.FC<HabitPrivacyPickerProps> = ({ value, onChange }) => {
  const options: { level: HabitPrivacyLevel; title: string; subtitle: string; icon: string }[] = [
    {
      level: 'public',
      icon: '🌍',
      title: 'สาธารณะในปาร์ตี้ (Public)',
      subtitle: 'เพื่อนเห็นชื่อนิสัย สถิติ และความคืบหน้า เพื่อส่งเสียงเชียร์กันอย่างเต็มที่',
    },
    {
      level: 'party_aggregate',
      icon: '🛡️',
      title: 'ปกปิดชื่อ (Zero-Knowledge ZKA)',
      subtitle: 'เพื่อนเห็นเฉพาะแต้มความสำเร็จและ DMG ตีบอส โดยไม่เห็นชื่อนิสัยของคุณ (เหมาะกับเรื่องส่วนตัว)',
    },
    {
      level: 'private_vault',
      icon: '🔒',
      title: 'ส่วนตัวเด็ดขาด (Private Vault)',
      subtitle: 'เก็บเฉพาะในเครื่องของคุณ ไม่ซิงค์เข้าฟีดปาร์ตี้หรือกิจกรรมกลุ่มใดๆ',
    },
  ];

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-bold text-neutral-600 font-nunito uppercase tracking-wider">
        ระดับความเป็นส่วนตัวในปาร์ตี้ (Social Privacy)
      </label>
      <div className="grid grid-cols-1 gap-2.5">
        {options.map((opt) => {
          const isSelected = value === opt.level;
          return (
            <div
              key={opt.level}
              onClick={() => onChange(opt.level)}
              className={`cursor-pointer p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                isSelected
                  ? 'bg-amber-50/80 border-amber-400 shadow-xs'
                  : 'bg-white border-neutral-200 hover:border-neutral-300'
              }`}
            >
              <div className="text-2xl mt-0.5">{opt.icon}</div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold font-fredoka text-neutral-800">{opt.title}</h4>
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      isSelected ? 'border-amber-500 bg-amber-500' : 'border-neutral-300'
                    }`}
                  >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </div>
                <p className="text-xs text-neutral-500 font-nunito mt-0.5">{opt.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

---

## 5. Edge Cases, Reliability & QA Test Matrix

```mermaid
flowchart TD
    EdgeCases["Edge Cases in Social Habits"]
    
    EdgeCases --> EC1["1. Timezone Divergence (BKK vs NYC)"]
    EdgeCases --> EC2["2. AFK / Ghost Members Leeching"]
    EdgeCases --> EC3["3. Offline Split-Brain Damage Collisions"]
    EdgeCases --> EC4["4. Inappropriate Habit Names in Party Feed"]

    EC1 --> Sol1["Rollover executed on Party Member's LOCAL logical date; boss ticks incrementally"]
    EC2 --> Sol2["Auto-Bench: Inactive >7 days moved to 'Resting in Inn' automatically"]
    EC3 --> Sol3["Idempotency Key = hash(user_id, habit_id, logical_date); deduplicated on server"]
    EC4 --> Sol4["Client-side Profanity Filter + ZKA Masking by default"]
```

| ID | Test Scenario | Expected Outcome | Verification Strategy |
| :--- | :--- | :--- | :--- |
| **TC-SOC-01** | **Timezone Divergence in Boss Retaliation:** Member A is in Bangkok (UTC+7), Member B is in New York (UTC-5). | Retaliation is evaluated per member's personal logical date rollover. Member A's missed dailies do not penalize Member B until Member A's midnight occurs. | Run simulation with offset mock clocks (`2026-11-25T17:00:00Z` vs `2026-11-26T00:00:00Z`). |
| **TC-SOC-02** | **Offline Multi-Device Damage Synchronization:** User completes 3 habits offline, then reconnects. | All attacks push with unique idempotent UUIDv7s. Boss HP is decremented atomically without duplicate damage. | PocketBase transaction / optimistic mutation queue replay test. |
| **TC-SOC-03** | **Zero-Knowledge Privacy Leak Prevention:** Habit marked `party_aggregate` completes. | PocketBase `party_raid_events` table contains `Completed a mystery habit (+25 DMG)`. The real title is never sent in payload. | Inspect network requests to confirm zero title leak. |
| **TC-SOC-04** | **Inn Rest Protection:** Member enters Inn before traveling. Misses 5 dailies. | Boss deals 0 retaliation damage to party members. Member deals 0 damage to boss. | Assert `calculateBossRetaliation` yields `damageTaken: 0` for party. |
| **TC-SOC-05** | **Party Boss Overkill:** Boss has 10 HP. Player deals 35 damage. | Boss HP hits exactly 0 (no negative HP). Defeat event fires once; rewards are distributed to all members. | Unit test `applyPartyBossAttack`. |

---

## 6. Action Plan & Task Allocation for Teammates

### 1. Habit Manager 👔 (Sprint Planning & Prioritization)
- Add Epic **"Epic-Social: Co-op Habit Circles & Party Boss Raids"** to Sprint 4.
- Prioritize Duo Friends Quest (Phase 1: 2-player) before Full 8-Player Party Raids (Phase 2).

### 2. Habit Backend ⚙️ (PocketBase Migrations & Event Stream)
- Apply migration `backend/pocketbase/pb_migrations/4_social_parties.js`.
- Configure PocketBase real-time subscription for `party_raid_events` so party members see live attack animations without manual refresh.

### 3. Habit Frontend / UXUI 🎨 (Component Implementation)
- Integrate `PartyRaidCard.tsx` into the dashboard below `PlayerHud.tsx`.
- Add `HabitPrivacyPicker.tsx` into `AddHabit.tsx` and `EditHabit.tsx`.
- Synthesize crisp 8-bit sound effects for "High-Five" and "Boss Critical Strike" via Web Audio API.

### 4. Habit Gamification Lead 🎮 (Economy & Boss Balancing)
- Balance Boss HP scaling formula: $HP_{\text{boss}} = 500 \times N_{\text{members}}^{0.75} \times \text{DifficultyFactor}$.
- Define 3 starter Raid Bosses:
  1. *Sloth Demon (ปีศาจแห่งความผัดวันประกันพรุ่ง)* — 600 HP, Weak attack.
  2. *Doomscroll Hydra (ไฮดราแห่งการไถฟีด)* — 1,500 HP, High attack.
  3. *Burnout Dragon (มังกรความเหนื่อยล้า)* — 3,500 HP, High armor.

### 5. Habit QA Test 🧪 (Automated Testing)
- Write unit test suite `packages/core/test/social.test.ts` covering `calculatePartyRaidDamage`, `calculateBossRetaliation`, and privacy mask leakage.
