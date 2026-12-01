# 🏅 Habit Tracker — Streak Milestone & Badge System

> **Reverse Engineered from:** Streaks, HabitStreak, Loop Habit Tracker, Everyday, Way of Life  
> **Target Audience:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit Gamification Lead 🎮  
> **Target Module:** `packages/core/src/badge.ts` (+ `docs/streak-milestone-badge-re-spec.md`)  
> **Status:** Blueprint Complete & Core Domain Logic Verified (11/11 Unit Tests Passing)  
> **Sprint Target:** Gamification Stage 2 (ต่อจาก Sprint 2 Gamification Rewards)

---

## 📌 1. Executive Summary & Competitor Benchmark

ระบบเกมเมนต์ปัจจุบันของเรา (`gamification.ts`) ให้ XP / เงิน / เลเวล / Boss ต่อการเช็คอินครั้งเดียว แต่ **ยังไม่มีสัญลักษณ์ (badge) เมื่อสตรีคถึงเป้าหมายคงที่** เช่น 7, 21, 30, 100, 365 วัน ซึ่งคู่แข่งรายหลักใช้เป็นแรงจูงใจหลักในการรักษาผู้ใช้ระยะยาว

| มิติ | Streaks | HabitStreak | Loop Habit Tracker | Everyday | Way of Life | Habit Tracker ของเรา (ปัจจุบัน) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **สตรีค milestone badge** | ✅ 7/30/100 วัน ล็อค→ได้รับ | ✅ 7/30/100 วัน + เล่าเรื่องไทม์ไลน์ | ❌ ไม่มี (เน้น habit score) | ❌ น้อยมาก | ⚠️ ขีดสี ไม่มี badge | ❌ **ยังไม่มี** |
| **ฉลอง milestone** | แชร์กับเพื่อนได้ | Confetti + เงินโบนัส | — | — | — | ❌ ไม่มี |
| **แรงจูงใจระยะยาว** | สตรีคเป็นหัวใจผลิตภัณฑ์ | แชร์ความสำเร็จ | habit score ไม่ลบล้างเมื่อพลาด | ห่วงโซ่เรียบง่าย | เห็นภาพรายเดือน | เลเวล/XP ต่อครั้งเช็คอิน |
| **ข้อมูลสตรีค** | current + longest | current + best | current + best + score | current | current | current + longest (มีใน `streak.ts`) |

ช่องว่างที่ชัดเจน: เรามี `evaluateStreak` คำนวณสตรีคอยู่แล้ว แต่ยังไม่เปลี่ยนตัวเลขสตรีคให้เป็น **badge ที่มองเห็น เก็บสะสม และฉลอง** ซึ่งเป็นจุดแข็งของ Streaks และ HabitStreak ที่รักษาผู้ใช้ให้กลับมาเล่นต่อหลังผ่านสัปดาห์แรกไปแล้ว

---

## 🔍 2. Gap Analysis vs สถานะปัจจุบัน

| ส่วน | ปัจจุบัน (`packages/core`) | ต้องการเพิ่ม (Blueprint) |
| :--- | :--- | :--- |
| **สตรีค** | `evaluateStreak(rule, logs, today)` → `{current, longest}` | เอา `current` มาประเมิน badge threshold |
| **รางวัลต่อครั้ง** | XP / เงิน / Boss damage (`gamification.ts`) | Badge โบนัส XP/เงิน เมื่อถึง milestone |
| **เก็บสัญลักษณ์** | ไม่มี entity badge | `BadgeAward` (habitId, badgeId, streakAt, earnedAt) |
| **มุมมองสะสม** | ไม่มี | `BadgeShelf` – กริด badge ล็อค/ได้รับ ต่อแต่ละนิสัย |
| **ฉลองเมื่อได้รับ** | ไม่มี | `BadgeToast` – confetti popup หลังเช็คอิน |
| **ซิงก์ข้อมูล** | SyncEntity: habits, habit_logs, tasks, rewards | เพิ่ม `badges` ลงใน `SyncEntity` |
| **Schema PocketBase** | habits, logs, rewards | `badge_definitions` (แคตตาล็อก), `badge_awards` (ที่ได้รับ) |

---

## ⚙️ 3. กลไก (Mechanism)

1. หลังเช็คอินสำเร็จ หรือเมื่อวันเปลี่ยน (rollover) ให้เรียก `evaluateBadges({ habits, getLogs, today, awarded })` — ฟังก์ชันบริสุทธิ์ คืน `newlyAwarded`
2. สำหรับแต่ละนิสัย: คำนวณสตรีคปัจจุบันด้วย `evaluateStreak` แล้วเทียบกับ `BADGE_CATALOG` (streak milestones: 3, 7, 21, 30, 100, 365 วัน; total check-ins: 10, 100 ครั้ง)
3. badge แบบ `oneTime: true` ให้ต่อนิสัยละครั้งเดียว ตรวจจาก `awarded` ที่มีอยู่เพื่อไม่มอบซ้ำ
4. ผลลัพธ์ `newlyAwarded` ส่งให้ UI แสดง `BadgeToast` (confetti) และเก็บลง `BadgeAward` ใน repo
5. UI แสดง `progress` ต่อนิสัย: badge ถัดไปที่ยังไม่ได้, วันที่เหลือ, เปอร์เซ็นต์ความคืบหน้า

ตัวอย่างสูตร (จาก Streaks / HabitStreak):
- 7 วัน → 🔥 หนึ่งสัปดาห์ (+50 XP, +10 เงิน)
- 21 วัน → 💪 สร้างนิสัย (+100 XP, +20 เงิน)
- 30 วัน → 🏆 หนึ่งเดือน (+200 XP, +50 เงิน)
- 100 วัน → 💯 หนึ่งร้อยวัน (+1000 XP, +200 เงิน)
- 365 วัน → 👑 หนึ่งปี (+5000 XP, +1000 เงิน)

---

## 🗄️ 4. Data Schema

### BadgeDefinition (แคตตาล็อก คงที่ ไม่เปลี่ยนตามผู้ใช้)
อยู่ใน `BADGE_CATALOG` ใน `badge.ts`:

```typescript
interface BadgeDefinition {
  id: string;            // 'streak_7' | 'streak_30' | 'checkins_100' ฯลฯ
  kind: 'streak' | 'total_checkins' | 'perfect_week' | 'perfect_month';
  nameTh, nameEn: string;
  descriptionTh, descriptionEn: string;
  threshold: number;     // วัน หรือ จำนวนครั้งที่ต้องถึง
  icon: string;          // emoji หนึ่งตัว
  color: string;         // hex สี (ใช้ร่วมกับ HabitRecord.color)
  xpBonus: number;
  goldBonus: number;
  oneTime: boolean;      // มอบต่อนิสัยละครั้งเดียวหรือไม่
}
```

### BadgeAward (ที่ผู้ใช้ได้รับแล้ว เก็บใน repo state)
```typescript
interface BadgeAward {
  id: string;
  habitId: string;
  badgeId: string;
  earnedAt: string;      // ISO-8601
  streakAt: number;      // ค่าสตรีคตอนได้รับ
}
```

### การเปลี่ยนแปลงใน `repo.ts` (`RepoState`)
เพิ่มฟิลด์ `badges: BadgeAward[]` ลงใน `RepoState` และเพิ่ม repo เมธอด `listBadges()`, `addBadge(award)` พร้อมทอมบ์สโตน (`deletedAt`) ตามรูปแบบเดิม และเพิ่ม `'badges'` เข้า `SyncEntity` เพื่อซิงก์ข้ามอุปกรณ์

### PocketBase Migration (backend)
สร้างคอลเลกชัน `badge_definitions` (แคตตาล็อก part-ต้นแบบ) และ `badge_awards` (user_id, habit_id, badge_id, earned_at, streak_at) โดยใช้ LWW ตาม `versionOf` เดิม

---

## 💻 5. Domain Logic (`packages/core/src/badge.ts`)

สร้างไฟล์ใหม่บริสุทธิ์ ไม่พึ่ง UI / I/O / browser globals รันภายใต้ `node --experimental-strip-types` ได้ทันที

ฟังก์ชันหลัก:
- `BADGE_CATALOG` — แคตตาล็อก badge คงที่ 8 รายการ
- `evaluateBadges({ habits, getLogs, today, awarded, now })` → `{ newlyAwarded, allAwarded, progress }` — ประเมิน badge ใหม่ทั้งหมด
- `createBadgeAward({ habitId, badgeId, streakAt, now })` — สร้างบันทึก badge เดียว
- `getBadgeDefinition(id)`, `STREAK_MILESTONES`, `ruleOf(habit)` — ผู้ช่วยอ่านง่าย

จุดต่อกับระบบเดิม:
- `ruleOf` สร้าง `HabitRecord` ให้เป็น `HabitRule` ส่งเข้า `evaluateStreak` ที่มีอยู่แล้ว
- ไม่แก้ไข `streak.ts`, `gamification.ts`, `checkin.ts` เดิม — แค่เรียกซื้อ

---

## 🎨 6. UI Component Spec (`apps/web/src/components/`)

| คอมโพเนนต์ | หน้าที่ | ตำแหน่งใช้งาน |
| :--- | :--- | :--- |
| `BadgeShelf.tsx` | กริดแสดง badge ทั้งหมด ต่อหนึ่งนิสัย แยกสถานะ ล็อค / ได้รับ พร้อมวันที่ได้รับ | แท็บบน `Today.tsx` หรือมุมมองรายละเอียดนิสัย |
| `BadgeToast.tsx` | Popup ชั่วคราวหลังเช็คอินเมื่อได้badgeใหม่ มี confetti + ข้อความเช่น "ได้รับ 🔥 หนึ่งสัปดาห์!" | แสดงทับ `Today.tsx` หลัง checkInWithReward |
| `MilestoneBanner.tsx` | แถบความคืบหน้าสู่ badge ถัดไป (เปอร์เซ็นต์ + วันที่เหลือ) แสดงบนการ์ดนิสัย | `HabitCard.tsx` / `Today.tsx` |
| `BadgeDetailModal.tsx` | รายงานรายละเอียด badge: คำอธิบาย, รางวัล XP/เงิน, วันที่ได้รับ | คลิกจาก `BadgeShelf` |

การเชื่อมต่อ: หลัง `checkInWithReward` / rollover ให้เรียก `evaluateBadges` แล้วส่ง `newlyAwarded` ไปยัง `BadgeToast` และรวม `allAwarded` เข้า `BadgeShelf`

---

## 🤝 7. Team Handoff & Action Items (ส่งต่อทีมสปริงถัดไป)

**Habit Manager 👔 (Product & Engineering Manager):**
- จัดลำดับความสำคัญระบบ milestone badge เข้า backlog สปริงถัดไป (Stage 2 Gamification)
- กำหนดค่า threshold และรางวัล XP/เงินของแต่ละ milestone ให้สอดกับเศรษฐกิจในแอปเดิม (Streak Freeze 20 เงิน ฯลฯ)
- ตัดสินใจว่า badge แสดงที่หน้าใด (`Today.tsx` แท็บใหม่ หรือการ์ดนิสัย)

**Habit Frontend / UXUI 🎨 (Frontend & UX/UI Engineer):**
- สร้าง `BadgeShelf.tsx`, `BadgeToast.tsx`, `MilestoneBanner.tsx`, `BadgeDetailModal.tsx`
- เพิ่ม confetti เสียงเฉลิมฉลองเมื่อได้ milestone (เช่นเดียวกับ spec `multisensory-juiciness`)
- ดึงโทนสี Fredoka / Nunito และสีประจำ habit (`HabitRecord.color`) มาใช้กับ badge

**Habit Backend ⚙️ (Backend & Distributed Services Engineer):**
- เพิ่ม `badges` ลงใน `RepoState` ของ `repo.ts` พร้อมเมธอด `listBadges` / `addBadge` และทอมบ์สโตน
- เขียน PocketBase migration สร้างคอลเลกชัน `badge_definitions` และ `badge_awards`
- เพิ่ม `'badges'` เข้า `SyncEntity` ให้ซิงก์ข้ามอุปกรณ์ผ่าน PocketBase transport เดิม
- แน่ใจว่า `badge_awards` ไม่กลับมามีชีวิตอีกหลังถูกลบ (tombstone wins on tie ตามกฎเดิม)

**เกณฑ์รับความสำเร็จ (Definition of Done):**
- `node --test --experimental-strip-types packages/core/test/*.test.ts` ผ่าน 100% (รวม `badge.test.ts` ใหม่ 11 เคส)
- `bun run --cwd apps/web typecheck` และ `bun run --cwd apps/web build` ออกคode 0
- เช็คอินครบ 7 วันแล้วปรากฏ badge 🔥 หนึ่งสัปดาห์ใน UI พร้อม toast ฉลอง
- badge ที่ได้แล้วไม่หายเมื่อรีเฟรช และไม่มอบซ้ำเมื่อประเมินซ้ำ

---

## 📎 แนบไฟล์ที่สร้างในรอบนี้

- `packages/core/src/badge.ts` — โดเมนโลจิก milestone badge (บริสุทธิ์ ไม่พึ่ง UI)
- `packages/core/test/badge.test.ts` — ทดสอบ 11 เคส ครอบคลุม milestone, check-in, การไม่มอบซ้ำ, log ที่ลบแล้ว/อนาคต, ความคืบหน้า UI, การซิงก์กับ repo
- `docs/streak-milestone-badge-re-spec.md` — เอกสารนี้ (blueprint ฉบับสมบูรณ์)
