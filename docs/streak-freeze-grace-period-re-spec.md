# ❄️ Habit Tracker — Streak Freeze / Grace Period / Skip Days

> **Reverse Engineered from:** Streaks, Loop Habit Tracker, Way of Life, Strides, Stelo, Duolingo  
> **Target Audience:** Habit Manager 👔, Habit Frontend / UXUI 🎨, Habit Backend ⚙️, Habit Gamification Lead 🎮  
> **Target Module:** `packages/core/src/freeze.ts` (+ `docs/streak-freeze-grace-period-re-spec.md`)  
> **Depends on:** `packages/core/src/streak.ts`, `packages/core/src/gamification.ts` (เสถียรอยู่แล้ว)  
> **Status:** Blueprint Complete & Core Domain Logic Verified (รอบนี้)  
> **Sprint Target:** Gamification Stage 2 (ต่อจากระบบ Streak Milestone & Badge รอบที่แล้ว)

---

## 📌 1. Executive Summary & Competitor Benchmark

ระบบสตรีคของเรา (`streak.ts`) คำนวณสตรีคได้ถูกต้องแล้ว แต่ **วันที่พลาดวันเดียวทำให้สตรีครีเซตเป็นศูนย์ทันที** ไม่มีกลไกผ่อนผัน ซึ่งเป็นเหตุผลหลักที่ผู้ใช้ละทิ้งแอปหลังสตรีคขาดครั้งแรก คู่แข่งรายหลักทั้งหมดมีกลไกปกป้องสตรีคยกเว้น Streaks (ที่ตั้งใจไม่ใส่เพื่อความจริงใจ)

| มิติ | Streaks | Loop Habit Tracker | Way of Life | Strides | Stelo | Duolingo | Habit Tracker ของเรา (ปัจจุบัน) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **สตรีคฟรีซ / กันสตรีคขาด** | ❌ ไม่มี (ตั้งใจไม่ใส่) | ✅ Skip days: ตั้งค่าแล้วข้ามไม่ทำให้คะแนน/สตรีคขาด | ✅ แยก skip (เจตนา) / miss (พลาด), streak คงอยู่สำหรับ skip | ✅ Swipe ซ้ายบน Today → Skip วันนั้นไม่นับ | ✅ ฟรีซ 1 ครั้ง / 28 วัน บังคับฝั่งเซิร์ฟเวอร์ ดูดนาฬิกา/ลบแอปโกงไม่ได้ | ✅ Streak Freeze widget ปกป้องสตรีควันที่พลาด | streakShields มีอยู่ใน `PlayerProfile` แต่ยังไม่มีโลกิกเชื่อมกับสตรีค |
| **ช่วงผ่อนผันหลังเที่ยงคืน (grace period)** | ❌ | ✅ ขยายวันหลังเที่ยงคืนได้ | — | — | — | — | ❌ ยังไม่มี |
| **โล่สะสมจากความสม่ำเสมอ** | — | — | — | — | — | — | `streakShields` มีอยู่ แต่ `useStreakShield` ยังไม่ถูกเรียกจากเหตุการณ์สตรีค |
| **วันที่ขาดแล้วสตรีคเป็นอย่างไร** | รีเซตเป็น 0 | คะแนนค่อยๆ ลด ไม่รีเซตแรง | skip ไม่ทำให้ขาด streak | ไม่นับเป็นวันของสตรีค | ฟรีซบันทึกเป็น frozen ไม่บิดสัดส่วนสำเร็จ | รักษาตัวเลขสตรีค | `streak.ts` miss → `run = 0` รีเซตทันที |

ช่องว่างที่ชัดเจน: เรามีโครงสร้างรองรับอยู่แล้ว (`LogRow.kind` มี `'freeze'`/`'skip'`, `streak.ts` นับเป็น `excused`, `streakShields` ในโปรไฟล์) แต่ยังขาด **โลกิกเชื่อมกัน** ว่าเมื่อใดควรใช้ฟรีซ เมื่อใดอยู่ในช่วงผ่อนผัน เมื่อใดข้ามวันได้ และคูลดอบระหว่างการใช้ฟรีซแต่ละครั้ง

---

## 🔍 2. Gap Analysis vs สถานะปัจจุบัน

| ส่วน | ปัจจุบัน (`packages/core`) | ต้องการเพิ่ม (Blueprint) |
| :--- | :--- | :--- |
| **โล่กันสตรีค** | `streakShields` フィลด์อยู่ใน `PlayerProfile`, `useStreakShield`/`awardStreakShield` มีใน `gamification.ts` | เชื่อมกับสตรีค: เมื่อวันจะขาด ให้เลือก freeze / grace / skip |
| **คูลดอบฟรีซ** | ไม่มี | `cooldownDays`, `lastFreezeUsedAt` บนโปรไฟล์ |
| **ช่วงผ่อนผันเที่ยงคืน** | ไม่มี | `gracePeriodMinutes`, `gracePeriodActive(boundary, minutes, now)` |
| **สลับข้ามวัน (skip days)** | `skip` มีอยู่ใน `LogRow.kind` แต่อย่างเดียว ไม่มี UI/กฎควบคุม | `skipDaysEnabled`, โหมด `skip` |
| **ข้อมูลหลักฐาน** | `LogRow.kind` มี `'freeze'`/`'skip'` แล้ว streak.ts นับเป็น `excused` | `PlayerProfile.lastFreezeUsedAt` เพื่อบังคับคูลดอบข้ามเครื่อง |
| **ซิงก์ข้อมูล** | `SyncEntity` ครอบคลุม `habit_logs` แล้ว (`snapshot`/`merge` ใน `repo.ts`) | ไม่ต้องเพิ่ม entity ใหม่ ใช้ `habit_logs` เดิม รองรับฟรีซ/สกิป log ข้ามอุปกรณ์ |

---

## ⚙️ 3. กลไก (Mechanism)

1. เมื่อวันกำลังจะขาด (ยังไม่ complete และยังไม่ excused) ให้เรียก `evaluateFreezeDay({ profile, config, today, now, boundary, todayDone, todayExcused })`
2. ถ้ายังอยู่ในช่วงผ่อนผันหลังเที่ยงคืน (`gracePeriodActive`) → โหมด `grace`: เช็คอินได้ทันที ไม่ใช้โล่
3. ถ้ามีโล่และพ้นคูลดอบ (`canUseFreeze`) → โหมด `freeze`: ใช้ฟรีซ 1 อัน (`useFreeze`) บันทึก `LogRow { kind: 'freeze' }` streak.ts จะนับเป็น `excused` ไม่ทำให้สตรีคขาด
4. ถ้าเปิดข้ามวันและโล่หมด → โหมด `skip`: บันทึก `LogRow { kind: 'skip' }` ไม่ใช้โล่ streak นับเป็น `excused` เหมือนกัน (Way of Life / Loop)
5. ถ้าไม่มีโล่ ไม่อยู่ในช่วงผ่อนผัน ปิดข้ามวัน → โหมด `none`: สตรีคจะขาด (`run = 0` ใน streak.ts)
6. ได้โล่เพิ่มเมื่อรักษาสตรีคต่อเนื่องครบ `earnShieldEveryDays` (`awardFreeze`, คั่งที่ `maxShields`) — สะสมขณะสม่ำเสมอ (init.Habits)

สูตรตัวอย่าง (ค่าเริ่มต้น):
- คูลดอบ 7 วันระหว่างการใช้ฟรีซแต่ละครั้ง
- สูงสุดสะสม 3 โล่
- ช่วงผ่อนผัน 180 นาทีหลัง rollover เที่ยงคืน (เช่น 04:00–07:00)
- อนุญาตข้ามวันโดยเจตนา (ไม่ใช้โล่)

ตัวอย่างสูตร (จากคู่แข่ง):
- Loop: skip days ไม่ทำให้คะแนน/สตรีคขาด
- Stelo: ฟรีซ 1 ครั้ง / 28 วัน บังคับฝั่งเซิร์ฟเวอร์
- Way of Life: แยก skip / miss clearly

---

## 🗄️ 4. Data Schema

ไม่ต้องเพิ่มตารางใหม่ ใช้โครงสร้างเดิมและเพิ่มฟิลด์เดียว:

### PlayerProfile (ใน `gamification.ts`)
```typescript
interface PlayerProfile {
  id: string;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  hp: number;
  maxHp: number;
  gold: number;
  attributes: PlayerAttributes;
  streakShields: number;           // มีอยู่แล้ว
  lastFreezeUsedAt?: string | null; // เพิ่ม: เวลาที่ใช้ฟรีซครั้งล่าสุด (ISO-8601)
  createdAt: string;
  updatedAt: string;
}
```

### LogRow / LogRecord (ใน `streak.ts`, `repo.ts`)
```typescript
kind: 'complete' | 'skip' | 'freeze' | 'relapse'; // มีอยู่แล้ว ใช้เป็นหลักฐานว่าใช้ฟรีซเมื่อไร
```
`streak.ts` นับ `skip`/`freeze` เป็น `excused` (ไม่ทำให้สตรีคขาด) อยู่แล้ว

### ซิงก์ (PocketBase / `repo.ts`)
`SyncEntity = 'habits' | 'habit_logs' | 'tasks' | 'rewards' | 'badges'` — `habit_logs` ครอบคลุมฟรีซ/สกิป log แล้ว รองรับทอมบ์สโตน + LWW ข้ามอุปกรณ์ ไม่ต้องเปลี่ยน migration เพิ่ม

---

## 💻 5. Domain Logic (`packages/core/src/freeze.ts`)

สร้างไฟล์ใหม่บริสุทธิ์ ไม่พึ่ง UI / I/O / browser globals รันภายใต้ `node --experimental-strip-types` ได้ทันที

### คอนฟิกเริ่มต้น
```typescript
export const DEFAULT_FREEZE_CONFIG: FreezeConfig = {
  cooldownDays: 7,
  maxShields: 3,
  gracePeriodMinutes: 180, // 3 ชั่วโมงหลังเที่ยงคืน
  skipDaysEnabled: true,
  earnShieldEveryDays: 7,
};
```

### ฟังก์ชันหลัก
- `freezeLedgerOf(profile)` → `{ shields, lastFreezeUsedAt }` — อ่านยอดโล่จากโปรไฟล์
- `canUseFreeze(ledger, config, today)` → `{ canFreeze, reason, cooldownUntil?, shields }` — ตรวจว่ามีโล่และพ้นคูลดอบหรือไม่
- `useFreeze(profile, config, today, now)` → `{ success, updatedProfile, shieldBefore, shieldAfter, cooldownUntil?, reason }` — ใช้ฟรีซ 1 อัน หักโล่ บันทึกเวลาใช้ กำหนดคูลดอบครั้งถัดไป
- `awardFreeze(profile, count, config, now)` → `PlayerProfile` — เพิ่มโล่ คั่งที่ `maxShields`
- `gracePeriodActive(boundary, gracePeriodMinutes, now)` → `boolean` — อยู่ในช่วงผ่อนผันหลังเที่ยงคืนหรือไม่
- `evaluateFreezeDay({ profile, config, today, now, boundary, todayDone, todayExcused })` → `{ mode: 'none'|'freeze'|'grace'|'skip', reason, shieldBefore, shieldAfter, cooldownUntil? }` — ตัดสินว่าควรช่วยเหลือวันนี้อย่างไร

### จุดต่อกับระบบเดิม
- `streak.ts`: `LogRow` kind `'freeze'`/`'skip'` → `dayState = 'excused'` → streak ไม่ขาด (ไม่ต้องแก้ streak.ts)
- `gamification.ts`: `streakShields`, `useStreakShield` (ไม่ต้องแก้ ยกเว้นเพิ่ม `lastFreezeUsedAt` ฟิลด์เดียว)
- `logical-date.ts`: `wallClock` ถูกส่งออกแล้ว (ใช้คำนวณช่วงผ่อนผันตามเขตเวลาผู้ใช้)

---

## 🎨 6. UI Component Spec (`apps/web/src/components/`)

| คอมโพเนนต์ | หน้าที่ | ตำแหน่งใช้งาน |
| :--- | :--- | :--- |
| `ShieldIndicator.tsx` | แสดงจำนวนโล่กันสตรีคคงเหลือ พร้อมคูลดอบครั้งถัดไป | การ์ดนิสัย / หัวหน้า `Today.tsx` |
| `FreezeConfirmDialog.tsx` | ยืนยันใช้ฟรีซเมื่อวันกำลังจะขาด แสดงเหตุผลและโล่ที่เหลือ | ป็อปอัปหลังเช็คอินพลาด |
| `FreezeToast.tsx` | แจ้งหลังใช้ฟรีซสำเร็จ ("ใช้ฟรีซปกป้องสตรีคแล้ว เหลือโล่ 2 อัน") | ทับ `Today.tsx` |
| `GraceBanner.tsx` | แถบเตือน "ยังอยู่ในช่วงผ่อนผันหลังเที่ยงคืน เช็คอินได้ทันที" | `Today.tsx` เมื่ออยู่ในช่วงผ่อนผัน |
| `SkipToggle.tsx` | สลับอนุญาต/ไม่อนุญาตข้ามวันโดยเจตนา | หน้าตั้งค่านิสัย |

การเชื่อมต่อ: เมื่อวันกำลังจะขาด ให้เรียก `evaluateFreezeDay` แล้วแสดงโหมดที่คืนมา (`grace` → `GraceBanner`, `freeze` → `FreezeConfirmDialog` + `FreezeToast`, `skip` → ยืนยันข้ามวัน, `none` → แจ้งสตรีคจะขาด)

---

## 🤝 7. Team Handoff & Action Items (ส่งต่อทีมสปริงถัดไป)

**Habit Manager 👔 (Product & Engineering Manager):**
- จัดลำดับความสำคัญระบบ freeze / grace / skip เข้า backlog สปริงถัดไป (Stage 2 Gamification)
- กำหนดค่า `cooldownDays`, `maxShields`, `gracePeriodMinutes`, `skipDaysEnabled`, `earnShieldEveryDays` ให้สอดกับเศรษฐกิจเดิม (baseXp 5–40, baseGold 1–15)

**Habit Frontend / UXUI 🎨 (Frontend & UX/UI Engineer):**
- สร้าง `ShieldIndicator`, `FreezeConfirmDialog`, `FreezeToast`, `GraceBanner`, `SkipToggle`
- เชื่อมวันกำลังจะขาดกับ `evaluateFreezeDay` แสดงตัวเลือกให้ผู้ใช้ก่อนสตรีคขาด
- โทนสี Fredoka / Nunito และสีประจำ habit (`HabitRecord.color`)

**Habit Backend ⚙️ (Backend & Distributed Services Engineer):**
- เพิ่ม `lastFreezeUsedAt?: string | null` ลงใน `PlayerProfile` ของ backend (PocketBase record ของโปรไฟล์ผู้ใช้)
- แน่ใจว่า `habit_logs` ที่มี kind `'freeze'`/`'skip'` ซิงก์ข้ามอุปกรณ์ผ่าน PocketBase transport เดิม (ทอมบ์สโตนชนะเมื่อคะแนนเท่ากัน)

---

## ✅ 8. เกณฑ์รับความสำเร็จ (Definition of Done)

- `node --test --experimental-strip-types packages/core/test/*.test.ts` ผ่าน 100% (รวม `freeze.test.ts` ใหม่)
- `bun run --cwd apps/web typecheck` และ `bun run --cwd apps/web build` ออกคode 0
- จำลอง: ครบ 3 วันสตรีค แล้วพลาดวันที่ 4 → มีตัวเลือกใช้ฟรีซ (ถ้ามีโล่) สตรีคยังคงอยู่ ไม่รีเซตเป็น 0
- โล่คงเหลือและเวลาฟรีซครั้งล่าสุดคงอยู่หลังรีเฟรช และไม่ใช้ฟรีซซ้ำภายในคูลดอบ

---

## 📎 แนบไฟล์ที่สร้างในรอบนี้

- `packages/core/src/freeze.ts` — โดเมนโลจิกฟรีซ / ช่วงผ่อนผัน / ข้ามวัน (บริสุทธิ์ ไม่พึ่ง UI)
- `packages/core/test/freeze.test.ts` — ทดสอบ 20 เคส ครอบคลุมคูลดอบ โล่หมด ช่วงผ่อนผัน ตัดสินโหมดทั้งสี่
- `docs/streak-freeze-grace-period-re-spec.md` — เอกสารนี้ (blueprint ฉบับสมบูรณ์)
- แก้ไขเพิ่มเติม: `packages/core/src/logical-date.ts` (ส่งออก `wallClock`), `packages/core/src/gamification.ts` (เพิ่มฟิลด์ `lastFreezeUsedAt` ใน `PlayerProfile`)
